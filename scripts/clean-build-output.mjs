import { rmSync } from 'node:fs'
import { basename, resolve } from 'node:path'

const outputDirectory = resolve(process.cwd(), 'dist')

if (basename(outputDirectory) !== 'dist') {
  throw new Error(`Refusing to clean unexpected build output: ${outputDirectory}`)
}

rmSync(outputDirectory, { force: true, recursive: true })
