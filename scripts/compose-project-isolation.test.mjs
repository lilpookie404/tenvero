import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import test from 'node:test'

const repositoryRoot = new URL('..', import.meta.url)

function renderedNetworkName(projectName) {
  const output = execFileSync(
    'docker',
    ['compose', '-p', projectName, 'config', '--format', 'json'],
    {
      cwd: repositoryRoot,
      encoding: 'utf8',
    },
  )
  const configuration = JSON.parse(output)

  return configuration.networks['tenvero-local'].name
}

test('isolates the Compose network by explicit project name', () => {
  const firstProject = renderedNetworkName('tenvero-isolation-a')
  const secondProject = renderedNetworkName('tenvero-isolation-b')

  assert.match(firstProject, /tenvero-isolation-a/u)
  assert.match(secondProject, /tenvero-isolation-b/u)
  assert.notEqual(firstProject, secondProject)
})
