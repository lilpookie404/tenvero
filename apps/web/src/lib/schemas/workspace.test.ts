import { describe, expect, it } from 'vitest'
import { InvitationCreateSchema, PropertyCreateSchema, TenancyCreateSchema } from './workspace'

describe('workspace inputs', () => {
  it('normalizes property addresses and validates tenancy identifiers', () => {
    expect(PropertyCreateSchema.parse({ address: '  12 Park Street, Pune  ' })).toEqual({
      address: '12 Park Street, Pune',
    })
    expect(TenancyCreateSchema.safeParse({ propertyId: 'not-a-uuid' }).success).toBe(false)
  })

  it('normalizes invitation recipient email', () => {
    expect(InvitationCreateSchema.parse({ recipientEmail: ' TENANT@EXAMPLE.COM ' })).toEqual({
      recipientEmail: 'tenant@example.com',
    })
  })
})
