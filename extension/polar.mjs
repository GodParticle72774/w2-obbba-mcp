export const POLAR_ORGANIZATION_ID = 'f4121c09-d927-4b20-a0cb-bf35d3f4c895'
export const POLAR_BENEFIT_ID = 'f0197909-2ef4-4f86-8dfd-541748dd88f2'
export const POLAR_CHECKOUT_URL = 'https://buy.polar.sh/polar_cl_OKqtpKZTQT5T0zOWenEMhztfdBYkpKKdfVqDt41tbuN'

// Populate only after the product-specific annual benefits are provisioned.
const TEAM_BENEFIT_ID = null
const ORG_BENEFIT_ID = null
const BENEFITS = new Set([POLAR_BENEFIT_ID, TEAM_BENEFIT_ID, ORG_BENEFIT_ID].filter(Boolean))
export function current(license, now = Date.now(), outage = false) {
  const age = now - Date.parse(license?.verified)
  return BENEFITS.has(license?.benefit) && age >= 0 && age < (outage ? 8 : 1) * 86400000 &&
    (!license.expires || now < Date.parse(license.expires))
}

export async function validate(input, send = fetch) {
  const key = String(input || '').trim()
  if (!key) throw Error('Enter your Polar license key.')
  for (const benefit of BENEFITS) {
    try { return await validateBenefit(key, benefit, send) }
    catch (error) { if (!error.mismatch) throw error }
  }
  throw Error("Validation failed. This key does not grant W-2 OBBBA 2026 Pro.")
}

async function validateBenefit(key, benefit, send) {
  let response
  try {
    response = await send('https://api.polar.sh/v1/customer-portal/license-keys/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        key,
        organization_id: POLAR_ORGANIZATION_ID,
        benefit_id: benefit
      }),
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(12000)
    })
  } catch {
    throw Error('Cannot reach Polar. Check your connection and try again.')
  }
  if (response.status === 429) throw Error('Too many attempts. Wait before trying again.')
  if (response.status >= 500) throw Error('Polar is unavailable. Try again later.')
  if (response.status === 404 || response.status === 422) throw Object.assign(Error("Benefit mismatch"), {mismatch:true})
  if (!response.ok) throw Error('Validation failed. Check the key and try again.')
  let data
  try {
    data = await response.json()
  } catch {
    throw Error('Unexpected Polar response. Try again.')
  }
  if (
    data?.status !== 'granted' ||
    !BENEFITS.has(data.benefit_id) || (data.expires_at && !(Date.parse(data.expires_at) > Date.now())) ||
    (data.organization_id != null && data.organization_id !== POLAR_ORGANIZATION_ID)
  ) {
    throw Object.assign(Error('Benefit mismatch'), {mismatch:true})
  }
  return { benefit: data.benefit_id, ...(data.expires_at ? {expires:data.expires_at} : {}), verified: new Date().toISOString() }
}
