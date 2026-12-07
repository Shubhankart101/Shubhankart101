// Fails the build when a bundle grows past its gzip budget. Run after `npm run build`.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

const assets = join(process.cwd(), 'dist', 'assets')
const KB = 1024
// Budgets are gzip bytes with headroom over today's sizes; raise deliberately, not by accident.
const budgets = [
  { label: 'entry JS (loaded on every visit)', match: /^index-.*\.js$/, max: 150 * KB },
  { label: 'entry CSS', match: /^index-.*\.css$/, max: 25 * KB },
  { label: '3D desk chunk (lazy, WebGL only)', match: /^DeskStage-.*\.js$/, max: 360 * KB },
]

const files = readdirSync(assets)
let failed = false
for (const { label, match, max } of budgets) {
  const file = files.find((name) => match.test(name))
  if (!file) {
    console.error(`MISSING  ${label}: no asset matching ${match}`)
    failed = true
    continue
  }
  const size = gzipSync(readFileSync(join(assets, file))).length
  const ok = size <= max
  console.log(`${ok ? 'OK     ' : 'TOO BIG'}  ${label}: ${(size / KB).toFixed(1)} KB gz (budget ${(max / KB).toFixed(0)} KB) [${file}]`)
  if (!ok) failed = true
}
process.exit(failed ? 1 : 0)
