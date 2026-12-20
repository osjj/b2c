// OpenAI-compatible API 封装 - 通过代理服务调用
import { z } from 'zod'
import {
  DEFAULT_IMAGE_MODEL,
  GPT_IMAGE_MODELS,
  type GenerateImageRequest,
  type GenerateImageResponse,
} from '@/types/ai-generation'

const OPENAI_API_ENDPOINT = process.env.OPENAI_API_ENDPOINT || 'http://127.0.0.1:8317'
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || ''

// 默认模型配置
const DEFAULT_TEXT_MODEL = 'gpt-5.4'

/**
 * 调用 OpenAI API 进行文本生成（支持图片输入）
 */
export async function generateText(
  prompt: string,
  images?: string[], // Base64 encoded images (with or without data:image prefix)
  options?: {
    temperature?: number
    maxTokens?: number
    model?: string
  }
): Promise<{ success: boolean; text?: string; error?: string }> {
  try {
    type ContentPart =
      | { type: 'text'; text: string }
      | { type: 'image_url'; image_url: { url: string } }

    const content: ContentPart[] = []

    // 添加图片
    if (images && images.length > 0) {
      for (const imageData of images) {
        const url = imageData.startsWith('data:')
          ? imageData
          : `data:image/jpeg;base64,${imageData}`
        content.push({ type: 'image_url', image_url: { url } })
      }
    }

    // 添加文本提示
    content.push({ type: 'text', text: prompt })

    const requestBody = {
      model: options?.model || DEFAULT_TEXT_MODEL,
      messages: [{ role: 'user', content }],
      temperature: options?.temperature ?? 0.7,
      max_tokens: options?.maxTokens ?? 8192,
      reasoning_effort: 'high',
    }

    const response = await fetch(`${OPENAI_API_ENDPOINT}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify(requestBody),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('OpenAI API error:', errorText)
      return { success: false, error: `API request failed: ${response.status}` }
    }

    const data = await response.json()

    if (data.error) {
      return { success: false, error: data.error.message }
    }

    const text = data.choices?.[0]?.message?.content
    if (!text) {
      return { success: false, error: 'No response generated' }
    }

    return { success: true, text }
  } catch (error) {
    console.error('OpenAI API error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

const imageRequestSchema = z.object({
  prompt: z.string().trim().min(1, 'Prompt is required'),
  model: z.enum(GPT_IMAGE_MODELS.map(({ id }) => id)).default(DEFAULT_IMAGE_MODEL),
  count: z.number().int().min(1).max(4).default(4),
  aspectRatio: z.string().default('1:1'),
  referenceImages: z.array(z.string().min(1)).max(10).default([]),
}) satisfies z.ZodType<GenerateImageRequest>

async function readReferenceImage(source: string, index: number): Promise<File | null> {
  const base64 = source.replace(/^data:image\/[\w+.-]+;base64,/i, '')
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) return null
  const bytes = Buffer.from(base64, 'base64')
  const { default: sharp } = await import('sharp')
  const info = await sharp(bytes, { limitInputPixels: 40_000_000 }).metadata().catch(() => null)
  const format = info?.format
  if (format !== 'webp' && format !== 'png' && format !== 'jpeg') return null
  return new File([bytes], `reference-${index + 1}.${format}`, { type: `image/${format}` })
}

export async function generateImages(
  input: unknown
): Promise<GenerateImageResponse & { invalidInput?: boolean }> {
  const parsed = imageRequestSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false, invalidInput: true, error: parsed.error.issues[0].message }
  }
  const { model, prompt, count, aspectRatio, referenceImages } = parsed.data
  const selected = GPT_IMAGE_MODELS.find((option) => option.id === model)
  const size = selected?.sizes.find(({ ratio }) => ratio === aspectRatio)?.size
  if (!size) {
    return { success: false, invalidInput: true, error: 'Unsupported aspect ratio for this model' }
  }
  const headers = new Headers({ Authorization: `Bearer ${OPENAI_API_KEY}` })
  const editing = referenceImages.length > 0

  try {
    let body: FormData | string
    if (editing) {
      const form = new FormData()
      form.set('model', model)
      form.set('prompt', prompt)
      form.set('n', String(count))
      form.set('size', size)
      for (const [index, source] of referenceImages.entries()) {
        const file = await readReferenceImage(source, index)
        if (!file) {
          return {
            success: false, invalidInput: true,
            error: `Reference image ${index + 1} must be a valid PNG, JPEG or WebP image.`,
          }
        }
        form.append('image[]', file)
      }
      body = form
    } else {
      headers.set('Content-Type', 'application/json')
      body = JSON.stringify({ model, prompt, n: count, size })
    }

    const baseUrl = OPENAI_API_ENDPOINT.replace(/\/+$/, '').replace(/\/v1$/, '')
    const response = await fetch(`${baseUrl}/v1/images/${editing ? 'edits' : 'generations'}`, {
      method: 'POST',
      headers,
      body,
      signal: AbortSignal.timeout(240_000),
    })

    if (!response.ok) {
      return { success: false, error: `Image API request failed: ${response.status}` }
    }

    const data = await response.json()

    if (data.error) {
      return { success: false, error: 'Image API returned an error' }
    }

    const generatedImages: string[] = []
    for (const item of data.data || []) {
      if (item.b64_json) {
        generatedImages.push(`data:image/png;base64,${item.b64_json}`)
      } else if (item.url) {
        generatedImages.push(item.url)
      }
    }

    if (generatedImages.length === 0) {
      return { success: false, error: 'Image API returned no images' }
    }

    return { success: true, images: generatedImages }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error && error.name === 'TimeoutError'
        ? 'Image API request timed out'
        : 'Image API request failed',
    }
  }
}

/**
 * 解析 AI 返回的 JSON 数据
 */
export function parseJSONResponse<T>(text: string): T | null {
  try {
    return JSON.parse(text)
  } catch {
    // 尝试从 markdown 代码块中提取
    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/)
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[1].trim())
      } catch {
        console.error('Failed to parse JSON from code block')
      }
    }

    // 尝试找到 JSON 数组
    const arrayMatch = text.match(/\[[\s\S]*\]/)
    if (arrayMatch) {
      try {
        return JSON.parse(arrayMatch[0])
      } catch {
        console.error('Failed to parse JSON array')
      }
    }

    // 尝试找到 JSON 对象
    const objectMatch = text.match(/\{[\s\S]*\}/)
    if (objectMatch) {
      try {
        return JSON.parse(objectMatch[0])
      } catch {
        console.error('Failed to parse JSON object')
      }
    }

    return null
  }
}
