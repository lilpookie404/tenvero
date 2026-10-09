import { mkdir, writeFile } from 'node:fs/promises'
import { URL } from 'node:url'
import openapiTS, { astToString } from 'openapi-typescript'

const documentUrl = new URL('../openapi/openapi.json', import.meta.url)
const outputUrl = new URL('../src/generated/schema.ts', import.meta.url)
const source = astToString(await openapiTS(documentUrl))

await mkdir(new URL('../src/generated/', import.meta.url), { recursive: true })
await writeFile(outputUrl, source, 'utf8')
