import { access } from 'node:fs/promises'
import { constants } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const terraformRoot = path.join(repositoryRoot, 'infra', 'terraform')

try {
  await access(terraformRoot, constants.R_OK)
} catch (error) {
  if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') {
    console.log('Terraform checks skipped: infra/terraform will be added in Task 9.')
    process.exit(0)
  }

  throw error
}

console.error(
  'Terraform checks are not implemented yet. Complete Task 9 before committing infrastructure.',
)
process.exit(1)
