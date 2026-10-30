import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  currentUser: vi.fn(),
  getWorkspace: vi.fn(),
  redirect: vi.fn((path: string): never => {
    throw new Error(`redirect:${path}`)
  }),
}))

vi.mock('../../lib/auth/current-user', () => ({
  getCurrentUser: mocks.currentUser,
}))
vi.mock('../../lib/database', () => ({
  createApplicationDatabase: vi.fn(() => ({ $disconnect: vi.fn() })),
}))
vi.mock('../../lib/workspace/service', () => ({
  createWorkspaceService: vi.fn(() => ({ getWorkspace: mocks.getWorkspace })),
}))
vi.mock('next/navigation', () => ({ redirect: mocks.redirect }))

import WorkspacePage from './page'

describe('workspace page', () => {
  beforeEach(() => {
    mocks.currentUser.mockReset()
    mocks.getWorkspace.mockReset()
    mocks.redirect.mockClear()
  })

  it('redirects an unauthenticated visitor to sign-in', async () => {
    mocks.currentUser.mockResolvedValue(null)

    await expect(WorkspacePage()).rejects.toThrow('redirect:/auth/sign-in')
  })

  it('redirects an account without a completed profile', async () => {
    mocks.currentUser.mockResolvedValue({
      accountId: 'account-1',
      email: 'owner@example.com',
      displayName: null,
    })

    await expect(WorkspacePage()).rejects.toThrow('redirect:/auth/profile')
  })

  it('does not render private owner data for a tenant', async () => {
    mocks.currentUser.mockResolvedValue({
      accountId: 'tenant-1',
      email: 'tenant@example.com',
      displayName: 'Tenant',
    })
    mocks.getWorkspace.mockResolvedValue([
      {
        role: 'TENANT',
        property: { id: 'property-1', address: '1 Privacy Lane' },
        tenancy: { id: 'tenancy-1', status: 'ACTIVE' },
        owner: { accountId: 'owner-1', displayName: 'Owner' },
        tenants: [{ accountId: 'tenant-1', displayName: 'Tenant' }],
      },
    ])

    const page = await WorkspacePage()
    const markup = renderToStaticMarkup(page)

    expect(markup).toContain('1 Privacy Lane')
    expect(markup).toContain('Owner')
    expect(markup).not.toContain('tenant@example.com')
    expect(markup).not.toContain('Invitation')
    expect(markup).not.toContain('audit')
  })
})
