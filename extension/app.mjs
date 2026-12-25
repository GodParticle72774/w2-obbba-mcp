import {
  ALL_TTOC_CODES,
  NONQUALIFYING_TTOC,
  TTOC_LIST,
  auditBatch,
  calculateOvertime,
  centsToString,
  evaluateTipsAndTtoc,
  exportExceptionCsv,
  fmtUsd,
  lookupTtoc,
  parseBox14bCodes,
  parseCsv,
  sampleBatchCsv,
  toCents,
  validateSingleW2
} from './engine.mjs'
import { current, POLAR_CHECKOUT_URL, validate } from './polar.mjs'

const $ = id => document.getElementById(id)
const make = (tag, text = '', cls = '') => {
  const el = document.createElement(tag)
  el.textContent = text
  if (cls) el.className = cls
  return el
}
const template = id => $(id).content.cloneNode(true)

const form = $('inputs')
const params = new URLSearchParams(location.search)
const isPopup = !params.has('workspace')
document.body.classList.toggle('popup', isPopup)

const storage = chrome.storage.local
const stored = await storage.get(['license'])
let pro = current(stored.license)
let usingGrace = false
setInterval(() => {
  if (pro && !current(stored.license, Date.now(), usingGrace)) {
    pro = false
    syncTier()
    renderBatch()
  }
}, 60000)
let activeCsvText = sampleBatchCsv()
let activeBatchName = 'sample_payroll_exceptions.csv'
let lastAudit = null

function msg(text) {
  const m = $('message')
  if (m) m.textContent = text
}

function showDialog(title, content) {
  $('title').textContent = title
  const message = make('p')
  message.id = 'message'
  message.setAttribute('role', 'alert')
  $('body').replaceChildren(content, message)
  $('dialog').showModal()
}

$('close').onclick = () => $('dialog').close()
// A delayed close event from activation can arrive after reopening the workpaper.
$('dialog').onclose = () => {
  if (!$('dialog').open) $('body').replaceChildren()
}
$('help').onclick = () => showDialog('Statutory notes & privacy', template('guide'))

function readForm() {
  const obj = Object.fromEntries(new FormData(form))
  for (const el of form.elements) {
    if (el.type === 'checkbox') obj[el.name] = el.checked
  }
  return obj
}

function fillForm(values = {}) {
  for (const el of form.elements) {
    if (!el.name) continue
    if (el.type === 'checkbox') el.checked = Boolean(values[el.name])
    else el.value = values[el.name] ?? ''
  }
}

function renderSingle() {
  const f = readForm()
  const list = $('singleFindings')
  list.replaceChildren()
  try {
    const ot = calculateOvertime(f)
    const tips = evaluateTipsAndTtoc({
      cash_tips: f.cash_tips,
      charged_tips: f.charged_tips,
      tip_pool_received: f.tip_pool_received,
      mandatory_service_charges: f.mandatory_service_charges,
      box_14b_codes: f.box_14b,
      has_nonqualifying_occupation_tips: f.has_nonqualifying_occupation_tips
    })

    const combinedRecord = {
      employee_id: 'SINGLE-WORKER',
      box_1_wages: f.box_1_wages || '0',
      box_2_fed_withheld: f.box_2_fed_withheld || '0',
      box_12_tt: ot.qualifiedCodeTt,
      box_12_tp: tips.qualifiedCodeTp,
      box_12_ta: f.box_12_ta || '0',
      box_12_other: f.box_12_other || '',
      box_14a: f.box_14a || '',
      box_14b: f.box_14b || '',
      cash_tips: f.cash_tips || '0',
      charged_tips: f.charged_tips || '0',
      tip_pool_received: f.tip_pool_received || '0',
      mandatory_service_charges: f.mandatory_service_charges || '0',
      has_nonqualifying_occupation_tips: f.has_nonqualifying_occupation_tips,
      trump_account_contrib_date: f.trump_account_contrib_date || '',
      is_flsa_exempt: f.is_flsa_exempt
    }

    const preflight = validateSingleW2(combinedRecord, f.filing_method || 'paper', 1)
    const merged = []
    const seen = new Set()
    for (const n of [...ot.notes, ...preflight]) {
      const k = `${n.rule_id}|${n.message}`
      if (!seen.has(k)) {
        seen.add(k)
        merged.push(n)
      }
    }

    $('outTt').textContent = fmtUsd(ot.qualifiedCodeTtCents)
    $('outTp').textContent = fmtUsd(tips.qualifiedCodeTpCents)
    $('outTa').textContent = fmtUsd(toCents(f.box_12_ta, 0n))
    const b14 = tips.box14bCodes.length ? tips.box14bCodes.join(', ') : '—'
    $('rateLine').textContent = `Regular rate: $${ot.recalculatedRegularRate}/hr · FLSA OT hrs: ${ot.flsaOvertimeHours} · Box 14b: ${b14}`
    $('stripLine').textContent = `Stripped non-FLSA OT: ${fmtUsd(ot.strippedNonFlsaCents)} · Rejected service charges: ${fmtUsd(tips.rejectedServiceChargesCents)}`

    const errs = merged.filter(x => x.severity === 'error').length
    const warns = merged.filter(x => x.severity === 'warning').length
    const badge = $('statusBadge')
    badge.className = 'chip ' + (errs ? 'err' : warns ? 'warn' : '')
    badge.textContent = errs ? `${errs} error${errs === 1 ? '' : 's'}` : warns ? `${warns} warning${warns === 1 ? '' : 's'}` : 'Pre-flight clean'
    $('findingCounts').textContent = `${merged.length} note${merged.length === 1 ? '' : 's'}`
    $('findingCounts').className = 'chip ' + (errs ? 'err' : warns ? 'warn' : '')

    if (!merged.length) {
      list.append(make('p', 'No 2026 W-2 OBBBA exceptions detected for the entered values.'))
    } else {
      for (const item of merged) {
        const div = make('div', '', 'finding')
        const pill = make('span', item.severity.toUpperCase(), `chip ${item.severity === 'error' ? 'err' : item.severity === 'warning' ? 'warn' : 'note'}`)
        div.append(pill, ' ', make('b', item.rule_id), item.message)
        list.append(div)
      }
    }
  } catch (err) {
    $('statusBadge').className = 'chip err'
    $('statusBadge').textContent = 'Input error'
    list.append(make('p', err.message))
  }
}

form.oninput = renderSingle
form.onsubmit = e => e.preventDefault()

$('clear').onclick = () => {
  fillForm({ filing_method: 'paper' })
  renderSingle()
}

$('example').onclick = () => {
  fillForm({
    total_hours: '50',
    base_hourly_rate: '20.00',
    nondiscretionary_bonus: '100.00',
    discretionary_bonus: '250.00',
    state_only_daily_ot_hours: '2',
    ytd_prior_code_tt: '0.00',
    cash_tips: '1500.00',
    charged_tips: '5000.00',
    tip_pool_received: '1500.00',
    mandatory_service_charges: '500.00',
    box_14b: '101, 102',
    box_14a: 'CA SDI 520.00',
    box_12_ta: '2000.00',
    trump_account_contrib_date: '2026-08-15',
    box_1_wages: '58000.00',
    box_2_fed_withheld: '6100.00',
    box_12_other: 'D:3500.00',
    filing_method: 'paper',
    is_flsa_exempt: false,
    has_nonqualifying_occupation_tips: false
  })
  renderSingle()
}

$('expand').onclick = async () => {
  const draftId = crypto.randomUUID()
  await storage.set({ [draftId]: readForm() })
  window.open(`index.html?workspace&draft=${draftId}`, '_blank', 'noopener')
}

// TTOC Lookup table
const categories = [...new Set([...TTOC_LIST.map(t => t.category), NONQUALIFYING_TTOC.category])]
for (const c of categories) $('ttocCategory').add(new Option(c, c))

function renderTtoc() {
  const q = $('ttocSearch').value
  const cat = $('ttocCategory').value
  const rows = lookupTtoc(q, true).filter(item => !cat || item.category === cat)
  $('ttocCount').textContent = `${rows.length} of ${Object.keys(ALL_TTOC_CODES).length} codes`
  const tbody = $('ttocRows')
  tbody.replaceChildren()
  for (const item of rows) {
    const tr = make('tr')
    const tdCode = make('td')
    tdCode.append(make('span', item.code, `code-pill${item.code === '000' ? ' zero' : ''}`))
    const tdBtn = make('td')
    const btn = make('button', '+ Box 14b', 'mini-btn')
    btn.type = 'button'
    btn.onclick = () => {
      const existing = parseBox14bCodes(form.elements.box_14b.value)
      if (!existing.includes(item.code) && existing.length < 2) existing.push(item.code)
      form.elements.box_14b.value = existing.join(', ')
      renderSingle()
      switchPage('calc')
    }
    tdBtn.append(btn)
    tr.append(tdCode, make('td', item.title), make('td', item.category), make('td', item.examples || item.description), make('td', item.soc_codes || '—'), tdBtn)
    tbody.append(tr)
  }
}
$('ttocSearch').oninput = $('ttocCategory').onchange = renderTtoc

// Batch CSV Audit & CPA Workpaper
function renderBatch() {
  const method = $('batchMethod').value
  const w3Box1 = $('w3Box1').value
  const records = parseCsv(activeCsvText).slice(0, pro ? Infinity : 3)
  lastAudit = auditBatch(records, method, w3Box1 ? { box_1_wages: w3Box1 } : null)

  const sum = $('batchSummary')
  sum.replaceChildren()
  for (const [lbl, val] of [
    ['Employees Audited', String(lastAudit.recordsCount)],
    ['Errors / Warnings', `${lastAudit.errors} err · ${lastAudit.warnings} warn`],
    ['Box 12 TT / TP / TA', `${fmtUsd(lastAudit.totals.box_12_tt_total)} / ${fmtUsd(lastAudit.totals.box_12_tp_total)} / ${fmtUsd(lastAudit.totals.box_12_ta_total)}`]
  ]) {
    const k = make('div', '', 'kpi kpi-dark')
    k.append(make('span', lbl), make('strong', val))
    sum.append(k)
  }

  const w3Table = make('table')
  w3Table.innerHTML = '<thead><tr><th>W-3 Box c (W-2s)</th><th>W-3 Box 1 Wages</th><th>W-3 Box 2 Fed Tax</th><th>W-3 Box 7 SS Tips</th><th>W-3 Box 12a Def. Comp</th><th>OBBBA Code TT</th><th>OBBBA Code TP</th><th>OBBBA Code TA</th></tr></thead>'
  const w3Body = make('tbody')
  const trW3 = make('tr')
  for (const cell of [
    String(lastAudit.totals.box_c_w2_count),
    fmtUsd(lastAudit.totals.box_1_wages),
    fmtUsd(lastAudit.totals.box_2_fed_withheld),
    fmtUsd(lastAudit.totals.box_7_ss_tips),
    fmtUsd(lastAudit.totals.box_12a_deferred_comp),
    fmtUsd(lastAudit.totals.box_12_tt_total),
    fmtUsd(lastAudit.totals.box_12_tp_total),
    fmtUsd(lastAudit.totals.box_12_ta_total)
  ]) trW3.append(make('td', cell))
  w3Body.append(trW3)
  w3Table.append(w3Body)
  $('w3TableWrap').replaceChildren(w3Table)

  const exTable = make('table')
  exTable.innerHTML = '<thead><tr><th>Row</th><th>Employee</th><th>Severity</th><th>Rule</th><th>Box</th><th>Finding</th></tr></thead>'
  const exBody = make('tbody')
  if (!lastAudit.findings.length) {
    const tr = make('tr')
    const td = make('td', 'All employee records passed 2026 OBBBA pre-flight validation.')
    td.colSpan = 6
    tr.append(td)
    exBody.append(tr)
  } else {
    for (const f of lastAudit.findings) {
      const tr = make('tr')
      const sevTd = make('td')
      sevTd.append(make('span', f.severity.toUpperCase(), `chip ${f.severity === 'error' ? 'err' : f.severity === 'warning' ? 'warn' : 'note'}`))
      tr.append(make('td', String(f.row_number)), make('td', f.employee_id), sevTd, make('td', f.rule_id), make('td', f.box), make('td', f.message))
      exBody.append(tr)
    }
  }
  exTable.append(exBody)
  $('batchExceptions').replaceChildren(exTable)
}

function openWorkpaper() {
  if (!pro) return unlock()
  if (!lastAudit) renderBatch()
  const box = make('div')
  const sheet = make('div', '', 'sheet')
  for (const [k, v] of [
    ['Workpaper Title', '2026 Form W-2 / W-3 OBBBA Internal Pre-Flight Workpaper (Unattested Summary; P.L. 119-21 / TD 10044)'],
    ['Source Batch', `${activeBatchName} (${lastAudit.recordsCount} Forms W-2 · ${lastAudit.filingMethod.toUpperCase()})`],
    ['Audit Timestamp', new Date().toISOString().slice(0, 19).replace('T', ' ') + ' UTC'],
    ['Form W-3 Box 1 / Box 2', `${fmtUsd(lastAudit.totals.box_1_wages)} wages · ${fmtUsd(lastAudit.totals.box_2_fed_withheld)} federal tax`],
    ['OBBBA Box 12 Totals', `Code TT: ${fmtUsd(lastAudit.totals.box_12_tt_total)} · Code TP: ${fmtUsd(lastAudit.totals.box_12_tp_total)} · Code TA: ${fmtUsd(lastAudit.totals.box_12_ta_total)}`],
    ['Exception Summary', `${lastAudit.errors} error(s) · ${lastAudit.warnings} warning(s) · ${lastAudit.notes} note(s)`],
    ['Non-Attestation Notice', 'Unattested calculation summary for human reviewer inspection only. Not legal, tax, accounting, or CPA audit/attestation advice (Tex. Gov\'t Code § 81.101(c)).'],
    ['CPA / Payroll Sign-Off', 'Reviewer: _________________________   Date: ____________']
  ]) {
    sheet.append(make('b', k), make('div', v))
  }
  const exClone = $('batchExceptions').cloneNode(true)
  const printBtn = make('button', 'Print / Save PDF', 'solid')
  printBtn.type = 'button'
  printBtn.onclick = () => window.print()
  box.append(sheet, exClone, printBtn)
  showDialog('Internal Pre-Flight Workpaper (2026 W-2 OBBBA)', box)
}

$('csvFile').onchange = async ev => {
  const file = ev.target.files?.[0]
  if (!file) return
  activeBatchName = pro ? file.name : 'Preview · first 3 rows'
  activeCsvText = await file.text()
  renderBatch()
}
$('batchMethod').onchange = $('w3Box1').oninput = renderBatch
$('loadSampleBatch').onclick = () => {
  activeBatchName = 'sample_payroll_exceptions.csv'
  activeCsvText = sampleBatchCsv()
  renderBatch()
}
$('printWorkpaper').onclick = openWorkpaper
$('exportCsv').onclick = () => {
  if (!pro) return unlock()
  if (!lastAudit) renderBatch()
  const a = make('a')
  a.href = URL.createObjectURL(new Blob([exportExceptionCsv(lastAudit)], { type: 'text/csv;charset=utf-8' }))
  a.download = 'W2-OBBBA-2026-Exceptions.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}

function syncTier() {
  $('license').textContent = pro ? 'Pro active' : 'Unlock Pro ↗'
  $('pitch').hidden = pro
  $('batchTag').textContent = pro ? 'PRO LOCAL BATCH AUDITOR · ZERO EGRESS' : 'LOCAL PREVIEW / FIRST THREE ROWS'
  $('exportCsv').textContent = pro ? 'Export Exception CSV' : 'Unlock CSV Export ↗'
  $('printWorkpaper').textContent = pro ? 'Print / Save Pre-Flight PDF' : 'Unlock Pre-Flight PDF ↗'
}

function unlock() {
  if (pro) {
    return showDialog('W-2 OBBBA 2026 Pro', make('p', 'Pro license validated on this device. Your raw key is not stored.'))
  }
  showDialog('Unlock W-2 OBBBA 2026 Pro', template('pro'))
  $('checkout').href = POLAR_CHECKOUT_URL
  const btn = $('activate')
  btn.onclick = async () => {
    btn.disabled = true
    msg('Validating with Polar…')
    try {
      const license = await validate($('key').value)
      usingGrace = false
      stored.license = license
      await storage.set({ license })
      pro = true
      syncTier()
      renderBatch()
      if (btn.isConnected) $('dialog').close()
    } catch (err) {
      if (/Cannot reach|unavailable|Too many/.test(err.message) && current(stored.license, Date.now(), true)) {
        usingGrace = true
        pro = true
        syncTier()
        renderBatch()
        msg('Offline grace active. Retry validation within seven days.')
      } else {
        if (/does not grant/.test(err.message)) {
          await storage.remove('license')
          stored.license = null
        }
        if (btn.isConnected) msg(err.message)
      }
    } finally {
      btn.disabled = false
    }
  }
}
$('license').onclick = $('buy').onclick = unlock

function switchPage(id) {
  for (const b of document.querySelectorAll('nav button')) {
    b.classList.toggle('active', b.dataset.page === id)
    $(b.dataset.page).hidden = b.dataset.page !== id
  }
  if (id === 'ttoc') renderTtoc()
  if (id === 'batch') renderBatch()
  window.scrollTo(0, 0)
}
for (const b of document.querySelectorAll('nav button')) b.onclick = () => switchPage(b.dataset.page)
$('goBatch').onclick = () => switchPage('batch')

syncTier()
renderTtoc()
const draftId = params.get('draft')
if (draftId && /^[a-f0-9-]{36}$/.test(draftId)) {
  const entry = (await storage.get(draftId))[draftId]
  await storage.remove(draftId)
  history.replaceState(null, '', 'index.html?workspace')
  fillForm(entry || { filing_method: 'paper' })
} else {
  fillForm({ filing_method: 'paper' })
}
renderSingle()
document.body.dataset.ready = 'true'
