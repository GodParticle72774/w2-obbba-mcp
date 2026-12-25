import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ALL_TTOC_CODES,
  TTOC_LIST,
  auditBatch,
  calculateOvertime,
  evaluateTipsAndTtoc,
  exportExceptionCsv,
  lookupTtoc,
  parseCsv,
  sampleBatchCsv,
  validateSingleW2
} from '../extension/engine.mjs'
import { POLAR_BENEFIT_ID, POLAR_ORGANIZATION_ID, validate } from '../extension/polar.mjs'

test('exact BigInt decimal overtime matches Python Decimal to the cent', () => {
  const bonus = calculateOvertime({
    total_hours: '50',
    base_hourly_rate: '20.00',
    nondiscretionary_bonus: '100.00'
  })
  assert.equal(bonus.recalculatedRegularRate, '22.0000')
  assert.equal(bonus.qualifiedCodeTt, '110.00')
  assert.equal(bonus.bonusUpliftCents, 1000n)

  const repeating = calculateOvertime({
    total_hours: '47',
    base_hourly_rate: '23.33',
    nondiscretionary_bonus: '125.00'
  })
  assert.equal(repeating.qualifiedCodeTt, '90.96')

  const stripped = calculateOvertime({
    total_hours: '38',
    base_hourly_rate: '30.00',
    state_only_daily_ot_hours: '12',
    union_only_ot_hours: '4'
  })
  assert.equal(stripped.qualifiedCodeTt, '0.00')
  assert.equal(stripped.strippedNonFlsaCents, 24000n)
})

test('all 71 TD 10044 TTOCs plus 000 and mandatory service charge rejection', () => {
  assert.equal(TTOC_LIST.length, 71)
  assert.equal(Object.keys(ALL_TTOC_CODES).length, 72)
  assert.equal(ALL_TTOC_CODES['509'].title, 'Visual Artists')
  assert.equal(ALL_TTOC_CODES['510'].title, 'Floral Designers')
  assert.equal(ALL_TTOC_CODES['810'].title, 'Gas Pump Attendant')
  assert.ok(lookupTtoc('barista').some(x => x.code === '107'))

  const res = evaluateTipsAndTtoc({
    cash_tips: '1500.00',
    charged_tips: '5000.00',
    tip_pool_received: '1500.00',
    mandatory_service_charges: '500.00',
    reported_code_tp: '8500.00',
    box_14b_codes: '101, 102',
    has_nonqualifying_occupation_tips: true
  })
  const ids = new Set(res.findings.map(f => f.rule_id))
  assert.ok(ids.has('W2-TP-001'))
  assert.ok(ids.has('W2-14B-006'))
})

test('paper 4-item Box 12 limit vs electronic and $2,000 threshold', () => {
  const paper = validateSingleW2({
    employee_id: 'E1',
    box_1_wages: '80000',
    box_2_fed_withheld: '8000',
    box_12_tt: '4000',
    box_12_ta: '2000',
    trump_account_contrib_date: '2026-08-01',
    box_12_other: 'D:5000;DD:9000;W:1500'
  }, 'paper', 2)
  assert.ok(paper.some(f => f.rule_id === 'W2-B12-001' && f.severity === 'error'))

  const elec = validateSingleW2({
    employee_id: 'E1',
    box_1_wages: '80000',
    box_2_fed_withheld: '8000',
    box_12_tt: '4000',
    box_12_ta: '2000',
    trump_account_contrib_date: '2026-08-01',
    box_12_other: 'D:5000;DD:9000;W:1500'
  }, 'electronic', 2)
  assert.ok(elec.some(f => f.rule_id === 'W2-B12-002' && f.severity === 'note'))

  const thr = validateSingleW2({ employee_id: 'E2', box_1_wages: '1450.00' }, 'paper', 3)
  assert.ok(thr.some(f => f.rule_id === 'W2-THR-001'))
})

test('batch CSV audit and exception CSV export', () => {
  const recs = parseCsv(sampleBatchCsv())
  assert.equal(recs.length, 5)
  const audit = auditBatch(recs, 'paper')
  assert.ok(audit.errors >= 7)
  const csv = exportExceptionCsv(audit)
  assert.ok(csv.startsWith('Row,Employee ID,Severity,Rule ID,Box,Message\n'))
  assert.ok(csv.includes('W2-B12-001'))
  assert.ok(csv.includes('W2-14B-006'))
})

test('Polar license validator verifies benefit and organization cleanly', async () => {
  const ok = await validate('SYNTHETIC-TEST-KEY', async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      status: 'granted',
      benefit_id: POLAR_BENEFIT_ID,
      organization_id: POLAR_ORGANIZATION_ID
    })
  }))
  assert.equal(ok.benefit, POLAR_BENEFIT_ID)

  await assert.rejects(
    () => validate('BAD', async () => ({ ok: false, status: 404 })),
    /Validation failed/
  )
})

test('local grants expire and grace is limited to provider outages', async () => {
  const { current, POLAR_BENEFIT_ID } = await import('../extension/polar.mjs')
  const grant = {benefit: POLAR_BENEFIT_ID, verified: new Date(0).toISOString()}
  assert.equal(current(grant, 1), true)
  assert.equal(current(grant, 86400000), false)
  assert.equal(current(grant, 86400000, true), true)
  assert.equal(current(grant, 8*86400000, true), false)
  assert.equal(current({...grant, benefit:'other'}, 1), false)
})
