import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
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

test('rejects an independently declared network ingress resource', async (context) => {
  const terraformRoot = await mkdtemp(path.join(os.tmpdir(), 'tenvero-terraform-'))
  const networkModuleRoot = path.join(terraformRoot, 'modules', 'network')
  await mkdir(networkModuleRoot, { recursive: true })
  context.after(() => rm(terraformRoot, { recursive: true, force: true }))

  await writeFile(
    path.join(networkModuleRoot, 'main.tf'),
    `resource "aws_vpc_security_group_ingress_rule" "this" {
  for_each = local.ingress_rules
}

resource "aws_vpc_security_group_ingress_rule" "unsafe_public_ssh" {
  security_group_id = aws_security_group.api.id
  cidr_ipv4         = "0.0.0.0/0"
  from_port         = 22
  to_port           = 22
  ip_protocol       = "tcp"
}
`,
  )

  await assert.rejects(
    runInfrastructureChecks({
      runTool() {},
      terraformRoot,
    }),
    /must declare exactly one canonical aws_vpc_security_group_ingress_rule\.this resource/,
  )
})
