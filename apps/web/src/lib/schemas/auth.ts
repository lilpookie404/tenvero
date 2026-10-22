import { z } from 'zod'

export const MagicLinkRequestSchema = z
  .object({
    email: z.string().trim().toLowerCase().email(),
  })
  .strict()

export const ProfileCompleteSchema = z
  .object({
    displayName: z.string().trim().min(1).max(80),
  })
  .strict()

export type MagicLinkRequest = z.infer<typeof MagicLinkRequestSchema>
export type ProfileComplete = z.infer<typeof ProfileCompleteSchema>
