'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { getCurrentUser } from '../../lib/auth/current-user'
import { createAuthService } from '../../lib/auth/service'
import { createApplicationDatabase } from '../../lib/database'
import { parseAppEnv } from '../../lib/env'
import { sendMagicLink } from '../../lib/mail/auth-mail'
import { ProfileCompleteSchema } from '../../lib/schemas/auth'
import { InvitationCreateSchema, PropertyCreateSchema } from '../../lib/schemas/workspace'
import { createWorkspaceService } from '../../lib/workspace/service'

async function requireUser(requireProfile = true) {
  const user = await getCurrentUser()
  if (!user) redirect('/auth/sign-in')
  if (requireProfile && !user.displayName) redirect('/auth/profile')
  return user
}

function readString(formData: FormData, name: string) {
  const value = formData.get(name)
  return typeof value === 'string' ? value : ''
}

export async function completeProfile(formData: FormData) {
  const user = await requireUser(false)
  const input = ProfileCompleteSchema.safeParse({ displayName: readString(formData, 'displayName') })
  if (!input.success) throw new Error('Invalid profile')

  const database = createApplicationDatabase()
  try {
    await createAuthService({
      database,
      rateLimitSecret: parseAppEnv(process.env).AUTH_RATE_LIMIT_SECRET,
      sendMagicLink,
    }).completeProfile(user.accountId, input.data.displayName)
  } finally {
    await database.$disconnect()
  }
  redirect('/workspace')
}

export async function createPropertyAndTenancy(formData: FormData) {
  const user = await requireUser()
  const input = PropertyCreateSchema.safeParse({ address: readString(formData, 'address') })
  if (!input.success) throw new Error('Invalid property')

  const database = createApplicationDatabase()
  try {
    const workspace = createWorkspaceService({ database })
    const property = await workspace.createProperty(user, input.data.address)
    await workspace.createTenancy(user, property.id)
  } finally {
    await database.$disconnect()
  }
  revalidatePath('/workspace')
  redirect('/workspace')
}

export async function inviteTenant(tenancyId: string, formData: FormData) {
  const user = await requireUser()
  const input = InvitationCreateSchema.safeParse({ recipientEmail: readString(formData, 'recipientEmail') })
  if (!input.success) throw new Error('Invalid invitation')

  const database = createApplicationDatabase()
  try {
    await createWorkspaceService({ database }).inviteTenant(user, tenancyId, input.data.recipientEmail)
  } finally {
    await database.$disconnect()
  }
  revalidatePath('/workspace')
}

export async function acceptInvitation(invitationId: string, _formData: FormData) {
  void _formData
  if (!z.uuid().safeParse(invitationId).success) throw new Error('Invalid invitation')
  const user = await requireUser()
  const database = createApplicationDatabase()
  try {
    await createWorkspaceService({ database }).acceptInvitation(user, invitationId)
  } finally {
    await database.$disconnect()
  }
  revalidatePath('/workspace')
  redirect('/workspace')
}
