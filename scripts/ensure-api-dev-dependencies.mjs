import { access } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const requiredArtifacts = [
  'packages/config/dist/index.js',
  'packages/contracts/dist/index.js',
  'packages/database/dist/src/index.js',
]

const missingArtifacts = []
for (const artifact of requiredArtifacts) {
  try {
    await access(resolve(repositoryRoot, artifact))
  } catch {
    missingArtifacts.push(artifact)
  }
}

if (missingArtifacts.length > 0) {
  process.stdout.write('Building missing API workspace dependencies.\n')
  const pnpmCommand = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm'
  const result = spawnSync(pnpmCommand, ['--filter', '@tenvero/api^...', '--if-present', 'build'], {
    cwd: repositoryRoot,
    stdio: 'inherit',
  })

  if (result.error) {
    throw result.error
  }

  if (result.status !== 0) {
    process.exit(result.status ?? 1)
  }
}
