import { describe, expect, it } from 'vitest'
import { InvitationCreateSchema, PropertyCreateSchema, TenancyCreateSchema } from './workspace.js'

describe('workspace contracts', () => {
  it('rejects an invalid invitation recipient email', () => {
    expect(InvitationCreateSchema.safeParse({ recipientEmail: 'tenant' }).success).toBe(false)
  })

  it('rejects a malformed property identifier when creating a tenancy', () => {
    expect(TenancyCreateSchema.safeParse({ propertyId: 'not-a-uuid' }).success).toBe(false)
  })

  it('accepts a non-blank property address', () => {
    expect(PropertyCreateSchema.parse({ address: '  12 Park Street, Pune  ' })).toEqual({
      address: '12 Park Street, Pune',
    })
  })
})
