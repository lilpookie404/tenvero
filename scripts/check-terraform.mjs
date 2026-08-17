import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const scriptPath = fileURLToPath(import.meta.url)
const repositoryRoot = path.resolve(path.dirname(scriptPath), '..')
const terraformRoot = path.join(repositoryRoot, 'infra', 'terraform')
const stagingRoot = path.join(terraformRoot, 'environments', 'staging')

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

export async function runInfrastructureChecks({ runTool = createToolRunner() } = {}) {
  runTool('terraform', ['fmt', '-check', '-recursive', 'infra/terraform'], repositoryRoot)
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
