import { spawnSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'

const tests = ['src', 'tests'].flatMap(root =>
  readdirSync(root, { recursive: true })
    .filter(file => /\.(test|spec)\.[cm]?[jt]sx?$/.test(file))
    .map(file => join(root, file))
).sort()

if (!tests.length) throw new Error('No unit tests found in src or tests')
const result = spawnSync(process.execPath, [
  '--import', 'tsx', '--test', '--test-concurrency=4', ...tests,
], { stdio: 'inherit' })
if (result.error) throw result.error
process.exitCode = result.status ?? 1
