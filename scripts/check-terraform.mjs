import { spawnSync } from 'node:child_process'
import { readdir, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const scriptPath = fileURLToPath(import.meta.url)
const repositoryRoot = path.resolve(path.dirname(scriptPath), '..')
const defaultTerraformRoot = path.join(repositoryRoot, 'infra', 'terraform')

const tools = {
  terraform: {
    executable: process.env.TERRAFORM_BIN ?? 'terraform',
    image: 'hashicorp/terraform:1.15.8',
  },
  tflint: {
    executable: process.env.TFLINT_BIN ?? 'tflint',
    image: 'ghcr.io/terraform-linters/tflint:v0.64.0',
  },
  trivy: {
    executable: process.env.TRIVY_BIN ?? 'trivy',
    image: 'aquasec/trivy:0.72.0',
  },
}

function executableExists(executable) {
  const result = spawnSync(executable, ['--version'], { stdio: 'ignore' })
  return !result.error
}

function run(executable, args, cwd) {
  console.log(`\n> ${executable} ${args.join(' ')}`)

  const result = spawnSync(executable, args, {
    cwd,
    env: {
      ...process.env,
      TF_IN_AUTOMATION: 'true',
      TF_INPUT: '0',
    },
    stdio: 'inherit',
  })

  if (result.error) {
    throw result.error
  }

  if (result.status !== 0) {
    throw new Error(`${executable} exited with status ${result.status}`)
  }
}

function createToolRunner() {
  const dockerAvailable = executableExists('docker')

  return function runTool(toolName, args, cwd) {
    const tool = tools[toolName]

    if (executableExists(tool.executable)) {
      run(tool.executable, args, cwd)
      return
    }

    if (!dockerAvailable) {
      throw new Error(`${tool.executable} is not installed and Docker is unavailable.`)
    }

    const relativeWorkingDirectory = path.relative(repositoryRoot, cwd).split(path.sep).join('/')
    const containerWorkingDirectory = path.posix.join('/workspace', relativeWorkingDirectory)

    run(
      'docker',
      [
        'run',
        '--rm',
        '-e',
        'TF_IN_AUTOMATION=true',
        '-e',
        'TF_INPUT=0',
        '-v',
        `${repositoryRoot}:/workspace`,
        '-w',
        containerWorkingDirectory,
        tool.image,
        ...args,
      ],
      repositoryRoot,
    )
  }
}

function tokenizeHcl(source) {
  const tokens = []
  let index = 0

  while (index < source.length) {
    const character = source[index]

    if (/\s/.test(character)) {
      index += 1
      continue
    }

    if (character === '#' || (character === '/' && source[index + 1] === '/')) {
      index = source.indexOf('\n', index)
      if (index === -1) break
      continue
    }

    if (character === '/' && source[index + 1] === '*') {
      const commentEnd = source.indexOf('*/', index + 2)
      index = commentEnd === -1 ? source.length : commentEnd + 2
      continue
    }

    if (character === '<' && source[index + 1] === '<') {
      const declarationEnd = source.indexOf('\n', index + 2)
      if (declarationEnd === -1) break
      const declaration = source.slice(index + 2, declarationEnd).trim()
      const delimiter = declaration.startsWith('-') ? declaration.slice(1).trim() : declaration
      const heredocPattern = new RegExp(
        `^\\s*${delimiter.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')}\\s*$`,
        'm',
      )
      const remainingSource = source.slice(declarationEnd + 1)
      const heredocEnd = heredocPattern.exec(remainingSource)
      index = heredocEnd
        ? declarationEnd + 1 + heredocEnd.index + heredocEnd[0].length
        : source.length
      continue
    }

    if (character === '"') {
      let value = ''
      index += 1
      while (index < source.length) {
        if (source[index] === '\\') {
          value += source[index + 1] ?? ''
          index += 2
          continue
        }
        if (source[index] === '"') {
          index += 1
          break
        }
        value += source[index]
        index += 1
      }
      tokens.push({ type: 'string', value })
      continue
    }

    if (/[A-Za-z0-9_-]/.test(character)) {
      const start = index
      while (index < source.length && /[A-Za-z0-9_-]/.test(source[index])) index += 1
      tokens.push({ type: 'identifier', value: source.slice(start, index) })
      continue
    }

    tokens.push({ type: 'symbol', value: character })
    index += 1
  }

  return tokens
}

function findIngressResourceNames(source) {
  const tokens = tokenizeHcl(source)
  const names = []

  for (let index = 0; index < tokens.length - 2; index += 1) {
    if (
      tokens[index].type === 'identifier' &&
      tokens[index].value === 'resource' &&
      tokens[index + 1].type === 'string' &&
      tokens[index + 1].value === 'aws_vpc_security_group_ingress_rule' &&
      tokens[index + 2].type === 'string'
    ) {
      names.push(tokens[index + 2].value)
    }
  }

  return names
}

async function assertCanonicalNetworkIngressResources(terraformRoot) {
  const networkModuleRoot = path.join(terraformRoot, 'modules', 'network')
  const entries = await readdir(networkModuleRoot, { withFileTypes: true })
  const terraformFiles = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.tf'))
    .map((entry) => entry.name)
    .sort()
  const resourceNames = []

  for (const fileName of terraformFiles) {
    const source = await readFile(path.join(networkModuleRoot, fileName), 'utf8')
    resourceNames.push(...findIngressResourceNames(source))
  }

  if (resourceNames.length !== 1 || resourceNames[0] !== 'this') {
    throw new Error(
      'The network module must declare exactly one canonical aws_vpc_security_group_ingress_rule.this resource; define every ingress rule in its tested for_each map.',
    )
  }
}

export async function runInfrastructureChecks({
  runTool = createToolRunner(),
  terraformRoot = defaultTerraformRoot,
} = {}) {
  const stagingRoot = path.join(terraformRoot, 'environments', 'staging')

  runTool('terraform', ['fmt', '-check', '-recursive', 'infra/terraform'], repositoryRoot)
  await assertCanonicalNetworkIngressResources(terraformRoot)
  runTool('terraform', ['init', '-backend=false', '-input=false', '-no-color'], stagingRoot)
  runTool('terraform', ['validate', '-no-color'], stagingRoot)
  runTool('terraform', ['test', '-no-color'], stagingRoot)
  runTool('tflint', ['--init'], terraformRoot)
  runTool('tflint', ['--recursive'], terraformRoot)
  runTool(
    'trivy',
    ['config', '--exit-code', '1', '--severity', 'HIGH,CRITICAL', '--quiet', 'infra/terraform'],
    repositoryRoot,
  )
}

if (process.argv[1] && path.resolve(process.argv[1]) === scriptPath) {
  try {
    await runInfrastructureChecks()
    console.log('\nInfrastructure checks passed without contacting AWS.')
  } catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  }
}
