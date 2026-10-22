import { expect, test, vi } from 'vitest'

const sendMail = vi
  .fn<(message: { to: string; from: string; text: string }) => Promise<void>>()
  .mockResolvedValue(undefined)
vi.mock('nodemailer', () => ({ default: { createTransport: vi.fn(() => ({ sendMail })) } }))
vi.mock('../env', () => ({
  parseAppEnv: vi.fn(() => ({
    APP_ORIGIN: 'http://localhost:3000',
    MAIL_FROM: 'noreply@tenvero.local',
    SMTP_HOST: 'localhost',
    SMTP_PORT: 1025,
  })),
}))

import { sendMagicLink } from './auth-mail'

test('sends the token only in the URL fragment', async () => {
  await sendMagicLink({ email: 'owner@example.com', token: 'raw-token' })

  const message = sendMail.mock.calls[0]![0]
  expect(message.to).toBe('owner@example.com')
  expect(message.from).toBe('noreply@tenvero.local')
  expect(message.text).toContain('/auth/consume#token=raw-token')
})
