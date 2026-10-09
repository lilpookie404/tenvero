import { z } from 'zod'

export const CursorPositionSchema = z
  .object({
    createdAt: z.iso.datetime({ offset: true }),
    id: z.uuid(),
  })
  .strict()

export type CursorPosition = z.infer<typeof CursorPositionSchema>

function toBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value)
  let binary = ''

  for (const byte of bytes) {
    binary += String.fromCharCode(byte)
  }

  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/u, '')
}

function fromBase64Url(value: string): string {
  const normalized = value.replaceAll('-', '+').replaceAll('_', '/')
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
  const binary = atob(padded)
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0))

  return new TextDecoder().decode(bytes)
}

export function encodeCursor(position: CursorPosition): string {
  return toBase64Url(JSON.stringify(CursorPositionSchema.parse(position)))
}

export function decodeCursor(cursor: string): CursorPosition {
  try {
    return CursorPositionSchema.parse(JSON.parse(fromBase64Url(cursor)))
  } catch {
    throw new Error('Invalid pagination cursor')
  }
}

export function createCursorPageSchema<TItem extends z.ZodType>(itemSchema: TItem) {
  return z
    .object({
      items: z.array(itemSchema),
      nextCursor: z.string().min(1).nullable(),
      hasMore: z.boolean(),
    })
    .strict()
}

export type CursorPage<T> = {
  items: T[]
  nextCursor: string | null
  hasMore: boolean
}
