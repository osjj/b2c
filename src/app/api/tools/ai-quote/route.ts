import { isAppLocale, isNonDefaultLocale, type Locale } from '@/i18n/routing'
import { getDefaultCurrency, isCurrency } from '@/lib/currency/config'
import { NextRequest, NextResponse } from 'next/server'
import { buildQuoteItemsFromSelections } from '@/lib/ai-quote'
import { buildProductEmbeddingText, generateEmbedding } from '@/lib/embeddings'
import { generateText, parseJSONResponse } from '@/lib/openai'
import { searchProductsByEmbedding } from '@/lib/vector-search'
import type { AiQuoteResponse, AiQuoteSelection } from '@/types/ai-quote'

const localeLanguageNames: Record<Locale, string> = {
  en: 'English',
  fr: 'French',
  es: 'Spanish',
}

const messages = {
  invalidDescription: {
    en: "Please enter at least 5 characters describing your requirements.",
    fr: "Décrivez vos besoins en au moins cinq caractères.",
    es: "Describe tus necesidades con al menos 5 caracteres.",
  },
  searchFailed: {
    en: "Failed to parse your requirements. Please try again.",
    fr: "Impossible d’analyser vos besoins. Veuillez réessayer.",
    es: "No se pudieron analizar tus requisitos. Inténtalo de nuevo.",
  },
  noCandidates: {
    en: "No matching products found. Try rephrasing your description.",
    fr: "Aucun produit correspondant. Essayez de reformuler vos besoins.",
    es: "No se encontraron productos coincidentes. Intenta reformular tu descripción.",
  },
  selectionFailed: {
    en: "AI product selection failed. Please try again.",
    fr: "La sélection de produits a échoué. Veuillez réessayer.",
    es: "Error en la selección de productos por IA. Inténtalo de nuevo.",
  },
  invalidResponse: {
    en: "Unexpected AI response format. Please try again.",
    fr: "La réponse reçue est illisible. Veuillez réessayer.",
    es: "Formato de respuesta inesperado. Inténtalo de nuevo.",
  },
  noMatches: {
    en: "Not enough matching products. Try rephrasing your description.",
    fr: "Aucun produit adapté. Essayez de préciser votre demande.",
    es: "No hay suficientes productos compatibles. Intenta precisar tu solicitud.",
  },
  serverError: {
    en: "Server error. Please try again later.",
    fr: "Une erreur est survenue. Veuillez réessayer plus tard.",
    es: "Error del servidor. Inténtalo más tarde.",
  },
  invalidOptions: {
    en: "Please select a supported language and currency.",
    fr: "Sélectionnez une langue et une devise prises en charge.",
    es: "Selecciona un idioma y una moneda compatibles.",
  },
} as const

function failure(code: keyof typeof messages, locale: Locale, status: number) {
  return NextResponse.json<AiQuoteResponse>({ success: false, errorCode: code, error: messages[code][locale] }, { status })
}

export async function POST(request: NextRequest) {
  let locale: Locale = 'en'
  try {
    const payload = await request.json().catch(() => null)
    if (isAppLocale(payload?.locale)) locale = payload.locale
    const { description, currency = getDefaultCurrency(locale) } = payload ?? {}
    if ((payload?.locale !== undefined && !isAppLocale(payload.locale)) || !isCurrency(currency)) {
      return failure('invalidOptions', locale, 400)
    }
    const model = process.env.AI_QUOTE_MODEL || 'gpt-6.2-sol'

    if (typeof description !== 'string' || description.trim().length < 5) {
      return failure('invalidDescription', locale, 400)
    }

    const query = description.trim()
    let searchText = query
    if (isNonDefaultLocale(locale)) {
      const rewrite = await generateText(
        `Convert this ${localeLanguageNames[locale]} procurement request into concise English PPE search terms. Preserve tasks, hazards, quantities and standards. Return only the search terms. Request: ` + JSON.stringify(query),
        undefined, { temperature: 0, maxTokens: 500, model },
      )
      if (!rewrite.success || !rewrite.text?.trim()) return failure('searchFailed', locale, 502)
      searchText = rewrite.text.trim()
    }
    const embedding = await generateEmbedding(searchText)

    if (!embedding) {
      return failure('searchFailed', locale, 502)
    }

    const candidates = await searchProductsByEmbedding(embedding, 20, locale)

    if (candidates.length === 0) {
      return failure('noCandidates', locale, 404)
    }

    const candidateList = candidates
      .map((candidate, index) => {
        const context = buildProductEmbeddingText({
          name: candidate.name,
          description: candidate.description,
          categoryName: candidate.categoryName,
          usageScenes: candidate.usageScenes,
        }).replace(/\n/g, ' | ')

        return `${index + 1}. ID:${candidate.id} | Price:${candidate.price} | SKU:${candidate.sku ?? '-'} | ${context}`
      })
      .join('\n')

    const prompt = `You are an industrial PPE procurement advisor. Select the most relevant products from the candidates below to fulfill the user's requirements and return a quote.

User requirements:
${query}

Candidate products:
${candidateList}

Return a strict JSON array. Each item must follow this format:
[
  {
    "productId": "<candidate product ID>",
    "quantity": 10,
    "reason": "One concise ${localeLanguageNames[locale]} sentence explaining why this product fits the requirement."
  }
]

Rules:
1. Only select from the candidate list — do not invent products.
2. Only include genuinely relevant products. Return at most 8 items.
3. quantity must be a positive integer. If the user did not specify a headcount, default to 10.
4. The "reason" field must be written in ${localeLanguageNames[locale]}.
5. Do not output markdown, explanations, or extra fields.`

    const result = await generateText(prompt, undefined, {
      temperature: 0.3,
      maxTokens: 2048,
      model,
    })

    if (!result.success || !result.text) {
      return failure('selectionFailed', locale, 502)
    }

    const selections = parseJSONResponse<AiQuoteSelection[]>(result.text)

    if (!Array.isArray(selections)) {
      return failure('invalidResponse', locale, 502)
    }

    const items = buildQuoteItemsFromSelections(selections, candidates, locale)

    if (items.length === 0) {
      return failure('noMatches', locale, 404)
    }

    return NextResponse.json<AiQuoteResponse>({ success: true, items, currency, baseCurrency: 'USD' })
  } catch (error) {
    console.error('AI quote error:', error)

    return failure('serverError', locale, 500)
  }
}
