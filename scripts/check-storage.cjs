// Run against an isolated test bucket. Expects short-lived URLs on stdin.
const { chromium } = require('../frontend/node_modules/@playwright/test')
const assert = require('node:assert/strict')
async function check() {
  const [put, get, expired] = JSON.parse(require('fs').readFileSync(0, 'utf8'))
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    const raw = get.split('?')[0]
    await page.goto(raw)
    const result = await page.evaluate(async ([put, get, expired, raw]) => {
      const response = await fetch(put, {method:'PUT', body:'storage-check'})
      const download = await fetch(get)
      await new Promise(resolve => setTimeout(resolve, 2500))
      return [response.ok, await download.text(), (await fetch(raw)).status, (await fetch(expired)).status]
    }, [put, get, expired, raw])
    assert.deepEqual(result, [true, 'storage-check', 403, 403])
    console.log('Browser storage checks passed')
  } finally { await browser.close() }
}
check().catch(error => { console.error(error); process.exitCode = 1 })
