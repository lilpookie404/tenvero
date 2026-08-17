import assert from 'node:assert/strict'
import test from 'node:test'

import { runInfrastructureChecks } from './check-terraform.mjs'

test('runs every read-only Terraform, lint, and configuration scan gate', async () => {
  const calls = []

  await runInfrastructureChecks({
    runTool(tool, args, cwd) {
      calls.push({ tool, args, cwd })
    },
  })

  assert.deepEqual(
    calls.map(({ tool, args }) => [tool, ...args]),
    [
      ['terraform', 'fmt', '-check', '-recursive', 'infra/terraform'],
      ['terraform', 'init', '-backend=false', '-input=false', '-no-color'],
      ['terraform', 'validate', '-no-color'],
      ['terraform', 'test', '-no-color'],
      ['tflint', '--init'],
      ['tflint', '--recursive'],
      [
        'trivy',
        'config',
        '--exit-code',
        '1',
        '--severity',
        'HIGH,CRITICAL',
        '--quiet',
        'infra/terraform',
      ],
    ],
  )
  assert.equal(
    calls.some(({ args }) => args.includes('apply')),
    false,
  )
})
