import nodemailer from 'nodemailer'
import { parseAppEnv } from '../env'

export async function sendMagicLink({ email, token }: { email: string; token: string }) {
  const environment = parseAppEnv(process.env)
  const url = `${environment.APP_ORIGIN}/auth/consume#token=${token}`
  const transport = nodemailer.createTransport({
    host: environment.SMTP_HOST,
    port: environment.SMTP_PORT,
  })

  await transport.sendMail({
    from: environment.MAIL_FROM,
    to: email,
    subject: 'Sign in to Tenvero',
    text: `Use this link to sign in: ${url}`,
  })
}
