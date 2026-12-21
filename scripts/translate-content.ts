import { loadEnvConfig } from '@next/env'
import { isNonDefaultLocale, type NonDefaultLocale } from '../src/i18n/routing'
import {
  localizedEntityKinds,
  findLocaleReleaseTargets,
  isLocaleExcluded,
  type LocalizedEntity,
  type ReleaseBatch,
} from '../src/lib/i18n/french-release'

type Options = {
  locale: NonDefaultLocale
  batch?: ReleaseBatch
  entity?: LocalizedEntity
  slug?: string
  dryRun: boolean
  publish: boolean
}

function parseArgs(args: string[]) {
  const options: Options = { locale: 'es', dryRun: false, publish: false }
  for (const arg of args) {
    if (arg === '--dry-run') options.dryRun = true
    else if (arg === '--publish') options.publish = true
    else if (arg.startsWith('--locale=') && isNonDefaultLocale(arg.slice(9))) options.locale = arg.slice(9) as NonDefaultLocale
    else if (/^--batch=[123]$/.test(arg)) options.batch = Number(arg.slice(8)) as ReleaseBatch
    else if (arg.startsWith('--entity=') && localizedEntityKinds.some(kind => kind === arg.slice(9))) options.entity = arg.slice(9) as LocalizedEntity
    else if (/^--slug=[a-z0-9][a-z0-9-]*$/.test(arg)) options.slug = arg.slice(7)
    else throw new Error('Unknown option: ' + arg)
  }
  if (!options.batch && !options.entity && !options.slug) throw new Error('Select a --batch, --entity or --slug')
  return options
}

function revalidationTransport(locale: NonDefaultLocale) {
  const secret = process.env.I18N_REVALIDATION_SECRET || process.env.FR_REVALIDATION_SECRET
  const address = process.env.I18N_REVALIDATION_URL || process.env.FR_REVALIDATION_URL
  if (!address || !secret) throw new Error('Publishing requires I18N_REVALIDATION_URL/FR_REVALIDATION_URL and I18N_REVALIDATION_SECRET/FR_REVALIDATION_SECRET')
  const url = new URL(address)
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (url.username || url.password || url.search || url.hash || url.pathname !== '/api/i18n/revalidate' ||
    !(url.protocol === 'https:' || (local && url.protocol === 'http:'))) throw new Error('Invalid revalidation URL')
  return async (paths: string[], kind: LocalizedEntity) => {
    const payload = JSON.stringify({ locale, kind, paths })
    try {
      const response = await fetch(url, {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(30000),
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + secret }, body: payload,
      })
      if (!response.ok) throw new Error('HTTP ' + response.status)
    } catch (error) {
      throw new Error('Database publication committed. Retry authenticated POST to the configured URL with payload ' + payload, { cause: error })
    }
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2))
  loadEnvConfig(process.cwd())
  const { prisma } = await import('../src/lib/prisma')
  try {
    if (options.entity && options.slug && isLocaleExcluded(options.entity, options.slug, options.locale)) {
      console.log(`Permanently excluded (${options.locale}): ${options.entity} ${options.slug}`)
      return
    }
    const targets = await findLocaleReleaseTargets(prisma, options, options.locale)
    const mode = options.dryRun ? 'dry-run' : options.publish ? 'publish' : 'draft'
    console.log(`${options.locale} · ${mode} · ${targets.length} eligible entities`)
    if (options.dryRun) {
      for (const row of targets) console.log('batch' + row.batch, row.kind, row.slug)
      return
    }
    const invalidate = options.publish && targets.length ? revalidationTransport(options.locale) : undefined
    const { generateLocaleDraft, setLocaleTreeStatus } = await import('../src/lib/i18n/french-authoring')
    const { captureLocalePublication, finishLocalePublication } = await import('../src/lib/french-publication')
    for (const { kind, id, slug } of targets) {
      const { created, existing } = await generateLocaleDraft(kind, id, options.locale)
      if (invalidate) {
        const before = kind === 'collection' ? undefined : await captureLocalePublication(kind, [id], options.locale)
        await prisma.$transaction(tx => setLocaleTreeStatus(tx, kind, id, 'PUBLISHED', options.locale), {
          isolationLevel: 'Serializable', timeout: 30000,
        })
        if (before) await finishLocalePublication(before, { invalidate, notify: () => {} })
        else await invalidate(['/'], 'collection')
      }
      console.log(options.locale, mode, kind, slug, 'created=' + created, 'existing=' + existing)
    }
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((error: Error) => {
  console.error(error.message)
  process.exitCode = 1
})
