import type { Metadata, Viewport } from 'next'
import { Bricolage_Grotesque, IBM_Plex_Mono, Instrument_Sans } from 'next/font/google'
import type { ReactNode } from 'react'
import './globals.css'

const displayFont = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-bricolage',
  display: 'swap',
})
const interfaceFont = Instrument_Sans({
  subsets: ['latin'],
  variable: '--font-instrument',
  display: 'swap',
})
const utilityFont = IBM_Plex_Mono({
  subsets: ['latin'],
  variable: '--font-plex-mono',
  display: 'swap',
  weight: ['400', '500'],
})

export const metadata: Metadata = {
  title: { default: 'Tenvero Foundation', template: '%s · Tenvero' },
  description: 'One tenancy. Two sides. One trusted record.',
  applicationName: 'Tenvero',
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#F3F5F1',
}

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html
      className={`${displayFont.variable} ${interfaceFont.variable} ${utilityFont.variable}`}
      lang="en-IN"
    >
      <body>{children}</body>
    </html>
  )
}
