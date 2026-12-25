import { RULES } from './rules_data.mjs'

export const TTOC_LIST = RULES.ttoc_codes
export const NONQUALIFYING_TTOC = RULES.nonqualifying_ttoc
export const TTOC_BY_CODE = Object.fromEntries(TTOC_LIST.map(t => [t.code, t]))
export const ALL_TTOC_CODES = { ...TTOC_BY_CODE, [NONQUALIFYING_TTOC.code]: NONQUALIFYING_TTOC }
export const VALID_BOX_12_CODES = new Set(RULES.valid_box_12_codes_2026)
export const W3_BOX_12A_CODES = new Set(RULES.w3_box_12a_deferred_comp_codes)

// Exact BigInt scaled decimal math (SCALE = 10^6) for zero IEEE-754 drift
const SCALE = 1000000n
const CENT_DIV = 10000n

export function toScaled(raw, fallback = 0n) {
  if (raw === null || raw === undefined) return fallback
  const s = String(raw).trim().replace(/[$,]/g, '')
  if (!s) return fallback
  if (!/^-?\d+(?:\.\d+)?$/.test(s)) throw Error(`Invalid numeric value: ${raw}`)
  const neg = s.startsWith('-')
  const body = neg ? s.slice(1) : s
  const [whole, frac = ''] = body.split('.')
  const fracPadded = (frac + '000000').slice(0, 6)
  const val = BigInt(whole) * SCALE + BigInt(fracPadded)
  return neg ? -val : val
}

export function toCents(raw, fallback = 0n) {
  return roundToCents(toScaled(raw, fallback))
}

export function roundToCents(scaled) {
  const neg = scaled < 0n
  const abs = neg ? -scaled : scaled
  const q = abs / CENT_DIV
  const r = abs % CENT_DIV
  const rounded = r >= CENT_DIV / 2n ? q + 1n : q
  return neg ? -rounded : rounded
}

export function divRoundHalfUp(num, den) {
  if (den === 0n) return 0n
  const neg = (num < 0n) !== (den < 0n)
  const a = num < 0n ? -num : num
  const b = den < 0n ? -den : den
  const q = a / b
  const r = a % b
  const rounded = r * 2n >= b ? q + 1n : q
  return neg ? -rounded : rounded
}

export function centsToString(cents) {
  const neg = cents < 0n
  const abs = neg ? -cents : cents
  const whole = abs / 100n
  const frac = String(abs % 100n).padStart(2, '0')
  return `${neg ? '-' : ''}${whole}.${frac}`
}

export function fmtUsd(cents) {
  const neg = cents < 0n
  const abs = neg ? -cents : cents
  const whole = (abs / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const frac = String(abs % 100n).padStart(2, '0')
  return `${neg ? '-' : ''}$${whole}.${frac}`
}

export function fmtRate4(scaled) {
  const neg = scaled < 0n
  const abs = neg ? -scaled : scaled
  const rounded4 = divRoundHalfUp(abs, 100n)
  const whole = rounded4 / 10000n
  const frac = String(rounded4 % 10000n).padStart(4, '0')
  return `${neg ? '-' : ''}${whole}.${frac}`
}

const THRESHOLD_2000 = 200000n
const THRESHOLD_600 = 60000n
const SS_WAGE_BASE = 18450000n
const MONTHLY_TIPS = 2000n
const OT_SINGLE_CAP = 1250000n
const OT_MFJ_CAP = 2500000n
const TIPS_CAP = 2500000n
const TRUMP_EMP_CAP = 250000n
const TRUMP_COMB_CAP = 500000n
const TRUMP_START = '2026-07-04'

export function lookupTtoc(query = '', includeNonqualifying = true) {
  const pool = includeNonqualifying ? [...TTOC_LIST, NONQUALIFYING_TTOC] : [...TTOC_LIST]
  const needle = String(query || '').trim().toLowerCase()
  if (!needle) return pool
  if (Object.hasOwn(ALL_TTOC_CODES, needle)) return [ALL_TTOC_CODES[needle]]
  const tokens = needle.split(/\s+/).filter(Boolean)
  return pool.filter(entry => {
    const hay = `${entry.code} ${entry.category} ${entry.title} ${entry.description} ${entry.examples} ${entry.soc_codes}`.toLowerCase()
    return tokens.every(tok => hay.includes(tok))
  })
}

export function parseBox14bCodes(raw) {
  if (!raw) return []
  if (Array.isArray(raw)) return raw.map(x => String(x).trim()).filter(Boolean)
  return String(raw)
    .replace(/[;|\s]+/g, ',')
    .split(',')
    .map(x => x.trim())
    .filter(Boolean)
}

export function calculateOvertime(input = {}) {
  const hours = toScaled(input.total_hours, 0n)
  const threshold = toScaled(input.flsa_threshold_hours || '40', 40n * SCALE)
  const ndBonusCents = toCents(input.nondiscretionary_bonus, 0n)
  const discBonusCents = toCents(input.discretionary_bonus, 0n)
  const stateOtHours = toScaled(input.state_only_daily_ot_hours, 0n)
  const unionOtHours = toScaled(input.union_only_ot_hours, 0n)
  const dtHours = toScaled(input.double_time_hours, 0n)
  const priorYtdCents = toCents(input.ytd_prior_code_tt, 0n)
  const exempt = Boolean(input.is_flsa_exempt)

  if (hours < 0n || threshold <= 0n || ndBonusCents < 0n || discBonusCents < 0n) {
    throw Error('Hours and bonuses cannot be negative.')
  }

  let straightCents = 0n
  let baseRateScaled = 0n
  if (input.straight_time_wages !== undefined && String(input.straight_time_wages).trim() !== '') {
    straightCents = toCents(input.straight_time_wages, 0n)
    baseRateScaled = hours > 0n ? divRoundHalfUp(straightCents * CENT_DIV * SCALE, hours) : 0n
  } else {
    baseRateScaled = toScaled(input.base_hourly_rate, 0n)
    straightCents = divRoundHalfUp(baseRateScaled * hours, SCALE * CENT_DIV)
  }

  const hasGross = input.gross_overtime_paid !== undefined && String(input.gross_overtime_paid).trim() !== ''
  const grossOtCents = hasGross ? toCents(input.gross_overtime_paid, 0n) : null
  const flsaOtHours = hours > threshold ? hours - threshold : 0n
  const totalStraightPlusBonusCents = straightCents + ndBonusCents
  const recalcRateScaled = hours > 0n ? divRoundHalfUp(totalStraightPlusBonusCents * CENT_DIV * SCALE, hours) : 0n

  const notes = []
  let qualifiedCents = 0n
  let upliftCents = 0n
  let strippedCents = 0n

  if (exempt) {
    qualifiedCents = 0n
    strippedCents = grossOtCents !== null ? grossOtCents : 0n
    notes.push({
      rule_id: 'W2-TT-003',
      severity: grossOtCents && grossOtCents > 0n ? 'error' : 'note',
      message: 'FLSA-exempt worker is ineligible for Box 12 Code TT qualified overtime ($0.00).'
    })
  } else {
    // Exact rational: (straight + ndBonus) / hours * 0.5 * flsaOtHours
    const baseCents = hours > 0n
      ? divRoundHalfUp(baseRateScaled * flsaOtHours, 2n * SCALE * CENT_DIV)
      : 0n
    qualifiedCents = hours > 0n
      ? divRoundHalfUp(totalStraightPlusBonusCents * flsaOtHours, 2n * hours)
      : 0n
    upliftCents = qualifiedCents - baseCents

    if (ndBonusCents > 0n && flsaOtHours > 0n) {
      notes.push({
        rule_id: 'W2-TT-005',
        severity: 'note',
        message: `Non-discretionary bonus (${fmtUsd(ndBonusCents)}) shifted FLSA regular rate from $${fmtRate4(baseRateScaled)}/hr to $${fmtRate4(recalcRateScaled)}/hr (+${fmtUsd(upliftCents)} Code TT).`
      })
    }
    if (discBonusCents > 0n) {
      notes.push({
        rule_id: 'W2-TT-006',
        severity: 'note',
        message: `Discretionary bonus (${fmtUsd(discBonusCents)}) excluded from FLSA regular rate under 29 U.S.C. 207(e)(3).`
      })
    }
    if (grossOtCents !== null) {
      strippedCents = grossOtCents > qualifiedCents ? grossOtCents - qualifiedCents : 0n
    } else {
      const nonFlsaHours = stateOtHours + unionOtHours + dtHours
      strippedCents = hours > 0n
        ? divRoundHalfUp(totalStraightPlusBonusCents * nonFlsaHours, 2n * hours)
        : 0n
    }
    if (strippedCents > 0n) {
      notes.push({
        rule_id: 'W2-TT-004',
        severity: 'warning',
        message: `Stripped ${fmtUsd(strippedCents)} of non-FLSA overtime (state-only daily OT, union OT, double-time excess, or base pay) from Code TT.`
      })
    }
  }

  const ytdCents = priorYtdCents + qualifiedCents
  const exceedsSingle = ytdCents > OT_SINGLE_CAP
  const exceedsMfj = ytdCents > OT_MFJ_CAP
  if (exceedsMfj) {
    notes.push({
      rule_id: 'W2-TT-002',
      severity: 'warning',
      message: `YTD Code TT (${fmtUsd(ytdCents)}) exceeds $12,500 Single and $25,000 MFJ Schedule 1-A caps. Report full FLSA premium on Form W-2.`
    })
  } else if (exceedsSingle) {
    notes.push({
      rule_id: 'W2-TT-001',
      severity: 'warning',
      message: `YTD Code TT (${fmtUsd(ytdCents)}) exceeds the $12,500 Single Schedule 1-A worker cap (MFJ cap $25,000). Report full FLSA premium on Form W-2.`
    })
  }

  return {
    flsaOvertimeHours: Number(flsaOtHours) / 1e6,
    baseRegularRate: fmtRate4(baseRateScaled),
    recalculatedRegularRate: fmtRate4(recalcRateScaled),
    qualifiedCodeTtCents: qualifiedCents,
    qualifiedCodeTt: centsToString(qualifiedCents),
    bonusUpliftCents: upliftCents,
    strippedNonFlsaCents: strippedCents,
    ytdCodeTtCents: ytdCents,
    exceedsSingleCap: exceedsSingle,
    exceedsMfjCap: exceedsMfj,
    isFlsaExempt: exempt,
    notes
  }
}

export function evaluateTipsAndTtoc(input = {}) {
  const cash = toCents(input.cash_tips, 0n)
  const charged = toCents(input.charged_tips, 0n)
  const pool = toCents(input.tip_pool_received, 0n)
  const service = toCents(input.mandatory_service_charges, 0n)
  const nonqualAmt = toCents(input.nonqualifying_tips, 0n)
  if (cash < 0n || charged < 0n || pool < 0n || service < 0n || nonqualAmt < 0n) {
    throw Error('Tip and service charge amounts cannot be negative.')
  }
  const qualifiedTp = cash + charged + pool
  const hasReported = input.reported_code_tp !== undefined && input.reported_code_tp !== null && String(input.reported_code_tp).trim() !== ''
  const reportedTp = hasReported ? toCents(input.reported_code_tp, 0n) : qualifiedTp
  const codes = parseBox14bCodes(input.box_14b_codes ?? input.box_14b)
  const findings = []

  if (service > 0n) {
    if (reportedTp === qualifiedTp + service && reportedTp > qualifiedTp) {
      findings.push({
        rule_id: 'W2-TP-001',
        severity: 'error',
        box: 'Box 12 (TP)',
        message: `Reported Code TP (${fmtUsd(reportedTp)}) improperly includes ${fmtUsd(service)} of mandatory service charges. Exclude service charges from Code TP.`
      })
    } else {
      findings.push({
        rule_id: 'W2-TP-001',
        severity: 'warning',
        box: 'Box 12 (TP)',
        message: `Rejected ${fmtUsd(service)} in mandatory service charges from Code TP (report as regular Box 1/3/5 wages).`
      })
    }
  }

  if (hasReported && reportedTp !== qualifiedTp && (qualifiedTp > 0n || service > 0n) && !findings.some(f => f.rule_id === 'W2-TP-001' && f.severity === 'error')) {
    findings.push({
      rule_id: 'W2-TP-002',
      severity: 'error',
      box: 'Box 12 (TP)',
      message: `Reported Code TP (${fmtUsd(reportedTp)}) does not equal voluntary cash + charged + tip-pool total (${fmtUsd(qualifiedTp)}).`
    })
  }

  const effectiveTp = hasReported ? reportedTp : qualifiedTp
  if (effectiveTp > TIPS_CAP) {
    findings.push({
      rule_id: 'W2-TP-003',
      severity: 'warning',
      box: 'Box 12 (TP)',
      message: `Code TP (${fmtUsd(effectiveTp)}) exceeds the $25,000 Schedule 1-A tip deduction cap. Report full cash tips in Code TP.`
    })
  }

  if (effectiveTp > 0n && codes.length === 0) {
    findings.push({
      rule_id: 'W2-14B-001',
      severity: 'error',
      box: 'Box 14b',
      message: 'Box 12 Code TP > $0.00 requires 1 or 2 Treasury Tipped Occupation Codes in Box 14b.'
    })
  } else if (effectiveTp === 0n && codes.length > 0) {
    findings.push({
      rule_id: 'W2-14B-002',
      severity: 'warning',
      box: 'Box 14b',
      message: `Box 14b contains code(s) ${codes.join(', ')} while Code TP is $0.00.`
    })
  }

  if (codes.length > 2) {
    findings.push({
      rule_id: 'W2-14B-003',
      severity: 'error',
      box: 'Box 14b',
      message: `Box 14b has ${codes.length} codes (${codes.join(', ')}), exceeding the IRS 2-code maximum.`
    })
  }

  const seen = new Set()
  const resolved = []
  for (const code of codes) {
    if (seen.has(code)) {
      findings.push({ rule_id: 'W2-14B-005', severity: 'error', box: 'Box 14b', message: `Duplicate Box 14b code '${code}'.` })
      continue
    }
    seen.add(code)
    if (Object.hasOwn(ALL_TTOC_CODES, code)) {
      resolved.push(ALL_TTOC_CODES[code])
    } else {
      findings.push({
        rule_id: 'W2-14B-004',
        severity: 'error',
        box: 'Box 14b',
        message: `Invalid Box 14b code '${code}'. Must be one of the 71 official TD 10044 codes or '000'.`
      })
    }
  }

  const nonqualFlag = Boolean(input.has_nonqualifying_occupation_tips) || nonqualAmt > 0n
  if (nonqualFlag && !seen.has('000')) {
    findings.push({
      rule_id: 'W2-14B-006',
      severity: 'error',
      box: 'Box 14b',
      message: "Tips were received in a nonqualifying occupation; Box 14b MUST include '000' as one of the at-most-two codes."
    })
  }

  return {
    qualifiedCodeTpCents: qualifiedTp,
    qualifiedCodeTp: centsToString(qualifiedTp),
    reportedCodeTpCents: effectiveTp,
    rejectedServiceChargesCents: service,
    box14bCodes: codes,
    resolvedOccupations: resolved,
    exceedsCap: effectiveTp > TIPS_CAP,
    findings
  }
}

function parseExtraBox12(raw) {
  const map = new Map()
  if (!raw) return map
  for (const chunk of String(raw).replace(/,/g, ';').split(';')) {
    const trimmed = chunk.trim()
    if (!trimmed) continue
    const sep = trimmed.includes(':') ? ':' : trimmed.includes('=') ? '=' : ' '
    const idx = trimmed.indexOf(sep)
    if (idx === -1) {
      map.set(trimmed.toUpperCase(), 0n)
    } else {
      const code = trimmed.slice(0, idx).trim().toUpperCase()
      const amt = toCents(trimmed.slice(idx + 1).trim(), 0n)
      if (code) map.set(code, amt)
    }
  }
  return map
}

function collectBox12(rec) {
  const map = parseExtraBox12(rec.box_12_other || rec.box_12_items)
  for (const [field, code] of [
    ['box_12_tt', 'TT'],
    ['code_tt', 'TT'],
    ['box_12_tp', 'TP'],
    ['code_tp', 'TP'],
    ['box_12_ta', 'TA'],
    ['code_ta', 'TA'],
    ['box_12_d', 'D'],
    ['box_12_dd', 'DD'],
    ['box_12_w', 'W'],
    ['box_12_c', 'C'],
    ['box_12_aa', 'AA']
  ]) {
    if (rec[field] !== undefined && rec[field] !== null && String(rec[field]).trim() !== '') {
      const c = toCents(rec[field], 0n)
      if (c !== 0n) map.set(code, c)
    }
  }
  return map
}

function toBool(v) {
  if (typeof v === 'boolean') return v
  return ['1', 'true', 'yes', 'y', 'on'].includes(String(v || '').trim().toLowerCase())
}

export function validateSingleW2(rec, filingMethod = 'paper', rowNumber = 2) {
  const empId = String(rec.employee_id || rec.emp_id || `ROW-${rowNumber}`).trim()
  const findings = []
  const add = (rule_id, severity, box, message) => findings.push({ row_number: rowNumber, employee_id: empId, rule_id, severity, box, message })

  const box1 = toCents(rec.box_1_wages, 0n)
  const box2 = toCents(rec.box_2_fed_withheld, 0n)
  const box3 = toCents(rec.box_3_ss_wages, 0n)
  const box4 = toCents(rec.box_4_ss_tax, 0n)
  const box5 = toCents(rec.box_5_medicare_wages, 0n)
  const box6 = toCents(rec.box_6_medicare_tax, 0n)
  const box7 = toCents(rec.box_7_ss_tips, 0n)
  const box12 = collectBox12(rec)

  for (const [code, amt] of box12.entries()) {
    if (!VALID_BOX_12_CODES.has(code)) add('W2-B12-003', 'error', 'Box 12', `Unknown 2026 Box 12 code '${code}'.`)
    if (amt < 0n) add('W2-B12-004', 'error', `Box 12 (${code})`, `Box 12 code '${code}' cannot be negative.`)
  }

  if (box12.size > 4) {
    const list = [...box12.keys()].sort().join(', ')
    if (filingMethod === 'electronic') {
      add('W2-B12-002', 'note', 'Box 12', `${box12.size} Box 12 items (${list}). Electronic filing allows >4 items; ensure substitute Copy B/C/2 or second form.`)
    } else {
      add('W2-B12-001', 'error', 'Box 12', `Paper/online Copy A has ${box12.size} Box 12 items (${list}), exceeding the 4-item limit. Split onto a second W-2 or file electronically.`)
    }
  }

  const exempt = toBool(rec.is_flsa_exempt)
  const repTt = box12.get('TT') || 0n
  if (exempt && repTt > 0n) {
    add('W2-TT-003', 'error', 'Box 12 (TT)', `FLSA-exempt worker cannot report Box 12 Code TT (${fmtUsd(repTt)}).`)
  }
  if (repTt > OT_MFJ_CAP) {
    add('W2-TT-002', 'warning', 'Box 12 (TT)', `Code TT (${fmtUsd(repTt)}) exceeds $12,500 Single and $25,000 MFJ Schedule 1-A caps.`)
  } else if (repTt > OT_SINGLE_CAP) {
    add('W2-TT-001', 'warning', 'Box 12 (TT)', `Code TT (${fmtUsd(repTt)}) exceeds $12,500 Single Schedule 1-A cap (MFJ cap $25,000).`)
  }

  const hasTipData = ['cash_tips', 'charged_tips', 'tip_pool_received', 'mandatory_service_charges', 'box_14b', 'box_14b_codes', 'has_nonqualifying_occupation_tips']
    .some(k => rec[k] !== undefined && String(rec[k]).trim() !== '') || box12.has('TP')
  if (hasTipData) {
    const tipRes = evaluateTipsAndTtoc({
      cash_tips: rec.cash_tips,
      charged_tips: rec.charged_tips,
      tip_pool_received: rec.tip_pool_received,
      mandatory_service_charges: rec.mandatory_service_charges,
      box_14b_codes: rec.box_14b_codes ?? rec.box_14b,
      has_nonqualifying_occupation_tips: toBool(rec.has_nonqualifying_occupation_tips),
      reported_code_tp: box12.has('TP') ? centsToString(box12.get('TP')) : undefined
    })
    for (const f of tipRes.findings) add(f.rule_id, f.severity, f.box, f.message)
    if (tipRes.reportedCodeTpCents >= MONTHLY_TIPS && box7 === 0n && box3 < SS_WAGE_BASE) {
      add('W2-SS-002', 'warning', 'Box 7 / Box 12 (TP)', `Code TP is ${fmtUsd(tipRes.reportedCodeTpCents)} while Box 7 SS tips is $0.00.`)
    }
  }

  const codeTa = box12.get('TA') || 0n
  if (codeTa > 0n) {
    const taDate = String(rec.trump_account_contrib_date || '').trim()
    if (taDate) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(taDate)) {
        add('W2-TA-004', 'error', 'Box 12 (TA)', `Invalid trump_account_contrib_date '${taDate}' (use YYYY-MM-DD).`)
      } else if (taDate < TRUMP_START) {
        add('W2-TA-001', 'error', 'Box 12 (TA)', `Section 128 contribution date ${taDate} precedes July 4, 2026 start date.`)
      }
    }
    if (codeTa > TRUMP_EMP_CAP) {
      add('W2-TA-002', 'error', 'Box 12 (TA)', `Code TA (${fmtUsd(codeTa)}) exceeds the $2,500.00 annual Section 128 employer cap.`)
    }
    const empTa = toCents(rec.trump_account_employee_contrib, 0n)
    if (empTa > 0n && codeTa + empTa > TRUMP_COMB_CAP) {
      add('W2-TA-003', 'error', 'Box 12 (TA)', `Combined Trump account contributions (${fmtUsd(codeTa + empTa)}) exceed $5,000.00.`)
    }
  }

  if (String(rec.box_14 || '').trim()) {
    add('W2-14A-001', 'error', 'Box 14a / 14b', "Legacy unsplit 'box_14' is populated. Split into 'box_14a' (Other) and 'box_14b' (TTOC).")
  }
  const box14a = String(rec.box_14a || '').trim()
  if (box14a) {
    const m = box14a.match(/\b(?:TTOC|TIPPED\s*OCC|OCC\s*CODE)[:\s#-]*(\d{3})\b/i) || box14a.match(/^(\d{3})$/)
    if (m && Object.hasOwn(ALL_TTOC_CODES, m[1])) {
      add('W2-14A-002', 'warning', 'Box 14a', `Box 14a ('${box14a}') appears to hold TTOC '${m[1]}'. Move occupation codes to Box 14b.`)
    }
  }

  if (box2 === 0n && box4 === 0n && box6 === 0n && box1 > 0n && box1 < THRESHOLD_2000 && box7 === 0n && box12.size === 0) {
    const legacy = box1 >= THRESHOLD_600 ? ' (previously required under $600 rule)' : ''
    add('W2-THR-001', 'warning', 'Box 1', `Box 1 wages (${fmtUsd(box1)}) with $0 withholding fall below the raised 2026 $2,000.00 threshold${legacy}.`)
  }

  if (box3 + box7 > SS_WAGE_BASE) {
    add('W2-SS-001', 'error', 'Box 3 + Box 7', `Box 3 + Box 7 (${fmtUsd(box3 + box7)}) exceeds 2026 Social Security wage base ($184,500.00).`)
  }

  return findings
}

export function parseCsv(text) {
  const rows = []
  let row = [], cell = '', inQuotes = false
  const clean = String(text || '').replace(/^\uFEFF/, '')
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i]
    if (inQuotes) {
      if (ch === '"' && clean[i + 1] === '"') { cell += '"'; i++ }
      else if (ch === '"') inQuotes = false
      else cell += ch
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      row.push(cell); cell = ''
    } else if (ch === '\n') {
      row.push(cell); rows.push(row); row = []; cell = ''
    } else if (ch !== '\r') {
      cell += ch
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell); rows.push(row)
  }
  const nonEmpty = rows.filter(r => r.some(c => c.trim() !== ''))
  if (nonEmpty.length < 2) return []
  const headers = nonEmpty[0].map(h => h.trim())
  return nonEmpty.slice(1).map(cols => {
    const obj = {}
    headers.forEach((h, idx) => { obj[h] = (cols[idx] ?? '').trim() })
    return obj
  })
}

export function auditBatch(records, filingMethod = 'paper', w3Expected = null) {
  const findings = []
  const totals = {
    box_c_w2_count: records.length,
    box_1_wages: 0n,
    box_2_fed_withheld: 0n,
    box_3_ss_wages: 0n,
    box_4_ss_tax: 0n,
    box_5_medicare_wages: 0n,
    box_6_medicare_tax: 0n,
    box_7_ss_tips: 0n,
    box_12a_deferred_comp: 0n,
    box_12_tt_total: 0n,
    box_12_tp_total: 0n,
    box_12_ta_total: 0n
  }

  records.forEach((rec, i) => {
    findings.push(...validateSingleW2(rec, filingMethod, i + 2))
    for (const k of ['box_1_wages', 'box_2_fed_withheld', 'box_3_ss_wages', 'box_4_ss_tax', 'box_5_medicare_wages', 'box_6_medicare_tax', 'box_7_ss_tips']) {
      totals[k] += toCents(rec[k], 0n)
    }
    const b12 = collectBox12(rec)
    for (const [code, amt] of b12.entries()) {
      if (W3_BOX_12A_CODES.has(code)) totals.box_12a_deferred_comp += amt
    }
    totals.box_12_tt_total += b12.get('TT') || 0n
    totals.box_12_tp_total += b12.get('TP') || 0n
    totals.box_12_ta_total += b12.get('TA') || 0n
  })

  if (w3Expected && w3Expected.box_1_wages !== undefined && String(w3Expected.box_1_wages).trim() !== '') {
    const exp1 = toCents(w3Expected.box_1_wages, 0n)
    if (exp1 !== totals.box_1_wages) {
      findings.push({
        row_number: 0,
        employee_id: 'FORM-W3',
        rule_id: 'W3-REC-002',
        severity: 'error',
        box: 'W-3 Box 1',
        message: `Form W-3 Box 1 (${fmtUsd(exp1)}) does not tie to summed W-2 wages (${fmtUsd(totals.box_1_wages)}).`
      })
    }
  }

  const errors = findings.filter(f => f.severity === 'error').length
  const warnings = findings.filter(f => f.severity === 'warning').length
  const notes = findings.filter(f => f.severity === 'note').length
  return { recordsCount: records.length, filingMethod, errors, warnings, notes, totals, findings }
}

export function exportExceptionCsv(audit) {
  const esc = v => {
    const s = String(v ?? '')
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const lines = [['Row', 'Employee ID', 'Severity', 'Rule ID', 'Box', 'Message'].map(esc).join(',')]
  for (const f of audit.findings) {
    lines.push([f.row_number, f.employee_id, f.severity.toUpperCase(), f.rule_id, f.box, f.message].map(esc).join(','))
  }
  return lines.join('\n') + '\n'
}

export function sampleBatchCsv() {
  return [
    'employee_id,box_1_wages,box_2_fed_withheld,box_3_ss_wages,box_4_ss_tax,box_5_medicare_wages,box_6_medicare_tax,box_7_ss_tips,box_12_tt,box_12_tp,box_12_ta,box_12_other,box_14a,box_14b,trump_account_contrib_date,cash_tips,charged_tips,tip_pool_received,mandatory_service_charges,has_nonqualifying_occupation_tips,is_flsa_exempt',
    'EMP-2001,72000.00,8400.00,72000.00,4464.00,72000.00,1044.00,0.00,14200.00,0.00,2800.00,D:4000.00;DD:8200.00;W:1500.00,SDI 610.00,,2026-06-15,0.00,0.00,0.00,0.00,false,false',
    'EMP-2002,34000.00,2200.00,26000.00,1612.00,34000.00,493.00,8000.00,0.00,8500.00,0.00,,TTOC 101,"101,102",,1500.00,5000.00,1500.00,500.00,true,false',
    'EMP-2003,1450.00,0.00,1450.00,0.00,1450.00,0.00,0.00,0.00,0.00,0.00,,,000,,0.00,0.00,0.00,0.00,false,false',
    'EMP-2004,95000.00,14000.00,95000.00,5890.00,95000.00,1377.50,0.00,3200.00,0.00,0.00,D:12000.00,,,,0.00,0.00,0.00,0.00,false,true',
    'EMP-2005,42000.00,4100.00,36000.00,2232.00,42000.00,609.00,6000.00,0.00,6000.00,0.00,,,"101,102,104",,2000.00,4000.00,0.00,0.00,false,false'
  ].join('\n') + '\n'
}
