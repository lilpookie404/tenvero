import { parseWebEnv } from '@tenvero/config/web'
import { StatusShell } from '../components/status-shell'
import { loadFoundationStatus } from '../lib/foundation-status'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

function webEnvironment() {
  const developmentDefaults =
    process.env.NODE_ENV === 'production'
      ? {}
      : {
          API_INTERNAL_URL: 'http://localhost:4000',
          APP_ORIGIN: 'http://localhost:3000',
          NEXT_PUBLIC_APP_ENV: 'local',
        }

  return parseWebEnv({ ...developmentDefaults, ...process.env })
}

export default async function HomePage() {
  const environment = webEnvironment()
  const status = await loadFoundationStatus({ baseUrl: environment.API_INTERNAL_URL })
  return <StatusShell status={status} />
}
