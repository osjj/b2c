import type messages from '@/messages/en'

export type CopyTranslator<N extends keyof typeof messages> = (key: keyof (typeof messages)[N] & string) => string
