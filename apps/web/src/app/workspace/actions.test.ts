import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  currentUser: vi.fn(),
  completeProfile: vi.fn(),
  createProperty: vi.fn(),
  createTenancy: vi.fn(),
  inviteTenant: vi.fn(),
  acceptInvitation: vi.fn(),
  disconnect: vi.fn(),
  redirect: vi.fn((path: string): never => {
    throw new Error(`redirect:${path}`)
  }),
  revalidatePath: vi.fn(),
}))

vi.mock('../../lib/auth/current-user', () => ({ getCurrentUser: mocks.currentUser }))
vi.mock('../../lib/database', () => ({
  createApplicationDatabase: vi.fn(() => ({ $disconnect: mocks.disconnect })),
}))
vi.mock('../../lib/auth/service', () => ({
  createAuthService: vi.fn(() => ({ completeProfile: mocks.completeProfile })),
}))
vi.mock('../../lib/env', () => ({
  parseAppEnv: vi.fn(() => ({ AUTH_RATE_LIMIT_SECRET: 'rate-limit-secret-for-tests-only-123456' })),
}))
vi.mock('../../lib/mail/auth-mail', () => ({ sendMagicLink: vi.fn() }))
vi.mock('../../lib/workspace/service', () => ({
  createWorkspaceService: vi.fn(() => ({
    createProperty: mocks.createProperty,
    createTenancy: mocks.createTenancy,
    inviteTenant: mocks.inviteTenant,
    acceptInvitation: mocks.acceptInvitation,
  })),
}))
vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidatePath }))
vi.mock('next/navigation', () => ({ redirect: mocks.redirect }))

import { acceptInvitation, createPropertyAndTenancy } from './actions'

const owner = { accountId: 'account-1', email: 'owner@example.com', displayName: 'Owner' }

describe('workspace actions', () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset()
    mocks.redirect.mockImplementation((path: string): never => {
      throw new Error(`redirect:${path}`)
    })
    mocks.createProperty.mockResolvedValue({ id: 'property-1' })
  })

  it('redirects an unauthenticated mutation to sign-in', async () => {
    mocks.currentUser.mockResolvedValue(null)

    await expect(createPropertyAndTenancy(new FormData())).rejects.toThrow('redirect:/auth/sign-in')
    expect(mocks.createProperty).not.toHaveBeenCalled()
  })

  it('creates the property and its active tenancy from the authenticated owner', async () => {
    mocks.currentUser.mockResolvedValue(owner)
    const form = new FormData()
    form.set('address', '  1 Privacy Lane  ')

    await expect(createPropertyAndTenancy(form)).rejects.toThrow('redirect:/workspace')

    expect(mocks.createProperty).toHaveBeenCalledWith(owner, '1 Privacy Lane')
    expect(mocks.createTenancy).toHaveBeenCalledWith(owner, 'property-1')
  })

  it('accepts an invitation using the session actor instead of browser identity', async () => {
    mocks.currentUser.mockResolvedValue({ ...owner, email: 'tenant@example.com' })

    await expect(acceptInvitation('00000000-0000-4000-8000-000000000010', new FormData())).rejects.toThrow(
      'redirect:/workspace',
    )

    expect(mocks.acceptInvitation).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'tenant@example.com' }),
      '00000000-0000-4000-8000-000000000010',
    )
  })

  it('rejects a malformed invitation ID before it reaches the service', async () => {
    mocks.currentUser.mockResolvedValue({ ...owner, email: 'tenant@example.com' })

    await expect(acceptInvitation('not-an-invitation-id', new FormData())).rejects.toThrow(
      'Invalid invitation',
    )
    expect(mocks.acceptInvitation).not.toHaveBeenCalled()
  })
})
