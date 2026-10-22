import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

const root = new URL('../', import.meta.url)
const retiredPaths = [
  'apps/api',
  'packages/api-client',
  'packages/contracts',
  'packages/config',
  'packages/ui',
  'infra',
]

function readJson(path) {
  return JSON.parse(readFileSync(new URL(path, root), 'utf8'))
}

test('the repository contains only the lean application workspaces', () => {
  const workspaceManifest = readFileSync(new URL('pnpm-workspace.yaml', root), 'utf8')
  const packageNames = [
    'apps/web',
    'packages/database',
    'packages/eslint-config',
    'packages/typescript-config',
  ]
    .map((path) => readJson(`${path}/package.json`).name)
    .sort()

  assert.deepEqual(packageNames, [
    '@tenvero/database',
    '@tenvero/eslint-config',
    '@tenvero/typescript-config',
    '@tenvero/web',
  ])
  assert.match(
    workspaceManifest,
    /^packages:\n  - apps\/web\n  - packages\/database\n  - packages\/eslint-config\n  - packages\/typescript-config$/m,
  )
  assert.deepEqual(
    Object.keys(readJson('package.json').scripts).filter((name) => /openapi|infra/u.test(name)),
    [],
  )
  for (const path of retiredPaths) assert.equal(existsSync(new URL(path, root)), false, path)
})

test('current operating documentation does not describe retired architecture', () => {
  const retiredTerms =
    /NestJS|OpenAPI|Redis|LocalStack|ClamAV|Terraform|apps\/api|packages\/api-client/u
  const currentDocumentation = [
    'README.md',
    'docs/architecture.md',
    'docs/context/DECISIONS.md',
    'docs/context/PROJECT.md',
    'docs/context/STATE.md',
    'docs/runbooks/local-development.md',
  ]

  for (const path of currentDocumentation) {
    assert.doesNotMatch(readFileSync(new URL(path, root), 'utf8'), retiredTerms, path)
  }
})
