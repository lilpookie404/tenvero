import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, test } from 'vitest'
import { loadDatabaseEnvironment } from '../load-environment.js'

const originalDatabaseUrl = process.env.DATABASE_URL
const directories: string[] = []

afterEach(() => {
  if (originalDatabaseUrl === undefined) delete process.env.DATABASE_URL
  else process.env.DATABASE_URL = originalDatabaseUrl
  for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true })
})

function environmentFile() {
  const directory = mkdtempSync(join(tmpdir(), 'tenvero-env-'))
  directories.push(directory)
  const path = join(directory, '.env')
  writeFileSync(path, 'DATABASE_URL=postgresql://from-file@localhost:5432/tenvero\n')
  return path
}

test('loads DATABASE_URL from an environment file when it is absent', () => {
  delete process.env.DATABASE_URL

  loadDatabaseEnvironment(environmentFile())

  expect(process.env.DATABASE_URL).toBe('postgresql://from-file@localhost:5432/tenvero')
})

test('preserves an explicit DATABASE_URL', () => {
  process.env.DATABASE_URL = 'postgresql://from-shell@localhost:5432/tenvero'

  loadDatabaseEnvironment(environmentFile())

  expect(process.env.DATABASE_URL).toBe('postgresql://from-shell@localhost:5432/tenvero')
})
