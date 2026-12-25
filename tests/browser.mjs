import { createHash } from 'node:crypto'
import { spawn } from 'node:child_process'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { once } from 'node:events'
import { setTimeout as wait } from 'node:timers/promises'
import assert from 'node:assert/strict'
import { POLAR_BENEFIT_ID, POLAR_ORGANIZATION_ID, POLAR_CHECKOUT_URL } from '../extension/polar.mjs'

const root = process.cwd()
const ext = path.join(root, 'extension')
const binary = process.env.CHROMIUM || path.join(process.env.LOCALAPPDATA, 'ms-playwright', 'chromium-1208', 'chrome-win64', 'chrome.exe')
const profile = await fs.mkdtemp(path.join(root, '.test-profile-'))
const isEdge = binary.toLowerCase().endsWith('msedge.exe')

const browser = spawn(
  binary,
  [
    '--edge-skip-compat-layer-relaunch',
    '--headless=new',
    '--hide-scrollbars',
    '--disable-gpu',
    '--disable-background-networking',
    '--disable-sync',
    '--disable-component-update',
    '--disable-default-apps',
    '--no-first-run',
    '--no-default-browser-check',
    '--remote-debugging-port=0',
    '--user-data-dir=' + profile,
    '--disable-extensions-except=' + ext,
    '--load-extension=' + ext,
    'about:blank'
  ],
  { windowsHide: true, env: { ...process.env, TEMP: profile, TMP: profile } }
)

const errors = []
let logs = ''
browser.stderr.on('data', d => { logs += d })
browser.on('error', e => errors.push(e.message))

const pending = new Map()
let seq = 0, ws, sessionId

async function until(fn, ms = 12000) {
  const stop = Date.now() + ms
  while (Date.now() < stop) {
    const r = await fn()
    if (r) return r
    await wait(70)
  }
  throw Error('Timeout ' + errors.join(' ') + ' ' + logs.slice(-500))
}

function send(method, params = {}, sid = sessionId) {
  return new Promise((resolve, reject) => {
    const id = ++seq
    pending.set(id, { resolve, reject })
    ws.send(JSON.stringify({ id, method, params, sessionId: sid }))
  })
}

async function run(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true })
  if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text)
  return r.result.value
}

async function size(width, height, deviceScaleFactor = 1) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: false })
}

async function capture(label) {
  if (isEdge) return
  await fs.mkdir(path.join(root, 'dist', 'assets'), { recursive: true })
  for (const scale of [1, 0.5]) {
    await size(1280, 800, scale)
    await send('Emulation.setScrollbarsHidden', { hidden: true })
    await wait(140)
    assert.ok(await run('document.documentElement.scrollWidth<=1280'))
    const { data } = await send('Page.captureScreenshot', { format: 'png', fromSurface: true })
    await fs.writeFile(
      path.join(root, 'dist', 'assets', `${label}-${1280 * scale}x${800 * scale}.png`),
      Buffer.from(data, 'base64')
    )
  }
  await size(1280, 800)
}

const ready = () => until(() => run('document.body?.dataset.ready==="true"'))
const click = id => run(`document.getElementById("${id}").click()`)

try {
  const url = await until(async () => {
    const info = await fs.readFile(path.join(profile, 'DevToolsActivePort'), 'utf8').catch(() => '')
    const [port, wsPath] = info.trim().split(/\r?\n/)
    return wsPath && `ws://127.0.0.1:${port}${wsPath}`
  })
  ws = new WebSocket(url)
  ws.onmessage = ({ data }) => {
    const { id, result, error, method, params } = JSON.parse(data)
    if (method === 'Runtime.exceptionThrown') errors.push(params.exceptionDetails.exception?.description)
    if (method === 'Log.entryAdded' && params.entry.level === 'error') errors.push(params.entry.text)
    if (!pending.has(id)) return
    const p = pending.get(id)
    pending.delete(id)
    if (error) p.reject(Error(error.message))
    else p.resolve(result)
  }
  await once(ws, 'open')

  const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
  ;({ sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }))
  await send('Runtime.enable')

  const extId = createHash('sha256')
    .update(ext, 'utf16le')
    .digest('hex')
    .slice(0, 32)
    .replace(/./g, c => String.fromCharCode(97 + parseInt(c, 16)))
  const base = `chrome-extension://${extId}/index.html`

  await send('Log.enable')
  await send('Page.enable')
  await size(410, 590)
  await send('Page.navigate', { url: base })
  await ready()

  assert.equal(await run('chrome.runtime.getManifest().manifest_version'), 3)
  assert.ok(await run('document.body.classList.contains("popup") && document.body.scrollWidth<=410'))
  await click('example')
  assert.equal(await run('document.getElementById("outTt").innerText'), '$110.00')
  assert.equal(await run('document.getElementById("outTp").innerText'), '$8,000.00')
  console.log(`PASS ${isEdge ? 'Edge' : 'Chromium'} MV3 install & popup calculator`)

  await click('expand')
  const target = await until(async () =>
    (await send('Target.getTargets')).targetInfos.find(t => t.url.startsWith(base + '?workspace'))
  )
  ;({ sessionId } = await send('Target.attachToTarget', { targetId: target.targetId, flatten: true }))
  await send('Runtime.enable')
  await send('Log.enable')
  await send('Page.enable')
  await size(1280, 800)
  await ready()
  assert.equal(await run('document.getElementById("outTt").innerText'), '$110.00')
  assert.ok(await run('chrome.storage.local.get(null).then(d=>Object.keys(d).length===0)'))
  await capture('calculator')
  console.log('PASS workspace handoff & draft cleanup')

  await run(`document.querySelector('[data-page="ttoc"]').click()`)
  await wait(80)
  assert.ok(await run('document.getElementById("ttocCount").innerText.includes("72")'))
  await capture('ttoc')

  await run(`document.querySelector('[data-page="batch"]').click()`)
  await wait(80)
  assert.ok(await run('document.getElementById("batchExceptions").innerText.includes("W2-B12-001")'))
  await capture('batch')

  // Paywall & synthetic Polar license validation (verifies raw key is never persisted)
  await click('exportCsv')
  assert.ok(await run('document.querySelector("dialog").open'))
  assert.equal(await run('document.querySelector("#checkout").href'), POLAR_CHECKOUT_URL)
  await run(`window.fetch=async()=>({ok:true,status:200,json:async()=>({status:'granted',benefit_id:'${POLAR_BENEFIT_ID}',organization_id:'${POLAR_ORGANIZATION_ID}'})});
    document.querySelector('#key').value='synthetic-nonpersisted-key'; document.querySelector('#activate').click()`)
  await until(() => run('!document.querySelector("dialog").open'))
  assert.ok(await run('chrome.storage.local.get(null).then(d=>!!d.license && !JSON.stringify(d).includes("synthetic-nonpersisted-key"))'))
  console.log('PASS Pro license validation without storing raw key')

  // CPA Workpaper PDF print check + Exception CSV download
  await click('printWorkpaper')
  assert.ok(await run('document.querySelector("dialog").open && document.querySelector(".sheet").innerText.includes("CPA / Payroll Sign-Off")'))
  await send('Emulation.setEmulatedMedia', { media: 'print' })
  assert.ok(await run('document.querySelector(".sheet").getBoundingClientRect().height>80 && !document.querySelector("main").getBoundingClientRect().height'))
  await send('Emulation.setEmulatedMedia', { media: 'screen' })
  const pdf = await send('Page.printToPDF', { printBackground: true })
  assert.ok(Buffer.from(pdf.data, 'base64').length > 5000)
  await click('close')

  await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: profile })
  await click('exportCsv')
  const dlFile = path.join(profile, 'W2-OBBBA-2026-Exceptions.csv')
  await until(() => fs.readFile(dlFile, 'utf8').then(s => s.includes('W2-14B-006') && s.includes('EMP-2002')).catch(() => false))
  console.log('PASS CPA workpaper PDF print & Exception CSV download')

  // Store small promotional tile (440x280)
  if (!isEdge) {
    await size(440, 280)
    await run(`document.body.className='';document.body.replaceChildren();
      const div=document.createElement('div');
      div.className='hero promo-tile';
      div.innerHTML='<strong class="brand"><img src="icons/48.png">W-2 OBBBA 2026</strong><h1>Code TT, TP, TA<br>&amp; 71 TTOC Audit</h1><div class="promo-sub">P.L. 119-21 &nbsp;/&nbsp; TD 10044 &nbsp;/&nbsp; Zero-Egress Local</div>';
      document.body.append(div); div.querySelector('img').decode()`)
    const promo = await send('Page.captureScreenshot', { format: 'png' })
    await fs.writeFile(path.join(root, 'dist', 'assets', 'promo-440x280.png'), Buffer.from(promo.data, 'base64'))
  }

  assert.deepEqual(errors, [])
} finally {
  if (ws?.readyState === 1) {
    ws.send(JSON.stringify({ id: ++seq, method: 'Browser.close' }))
    await Promise.race([once(browser, 'exit'), wait(1500)])
    ws.close()
  }
  if (browser.exitCode === null) browser.kill()
  if (path.dirname(profile) === root && path.basename(profile).startsWith('.test-profile-')) {
    await fs.rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 })
  }
}
