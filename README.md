# 2026 W-2 OBBBA Audit Suite (`A1-1`)

Zero-egress compliance suite for **2026 IRS Forms W-2 and W-3** under **Public Law 119-21 (OBBBA)** and **TD 10044 (91 FR 19026)**, ahead of the **February 1, 2027** SSA filing and employee furnishing deadline.

## What Is Included

1. **Chrome & Microsoft Edge MV3 Browser Extension (`extension/`):**
   - **Free tier (no account required):** Single-worker Code TT / TP / TA calculator, searchable 71-code + `000` TD 10044 TTOC lookup table, and instant W-2 pre-flight error checker.
   - **Pro tier (Polar.sh one-time license):** Multi-employee payroll CSV batch auditor, Box 12 / Box 14b exception report, Form W-3 tie-out reconciliation, and client-side printable internal pre-flight workpaper PDF (unattested calculation summary for human/CPA reviewer inspection; not a GAAP/GAAS audit or CPA attestation) + exception CSV export.
2. **Permissive MIT Python Validator & CLI (`python/`):**
   - Exact `Decimal` statutory engine (`w2-obbba-2026`) with zero runtime dependencies, `--sarif-out` (SARIF 2.1.0), JSON audit reports, and internal pre-flight exception CSV exports.
3. **GitHub Action (`action.yml`):**
   - Drop-in CI/CD payroll pre-flight gate with SARIF 2.1.0 output.
4. **Release Packaging & Pre-Flight Validation (`build.py`, `validate_preflight.py`, `dist/`):**
   - Reproducible Chrome & Edge MV3 ZIPs, MIT starter ZIP, Commercial Polar Pack ZIP, `PRIVACY.html`, `SUBMISSION_KIT.md`, and `SHA256SUMS.txt`.

## Agent adapter

<!-- mcp-name: io.github.GodParticle72774/w2-obbba-mcp -->

Install the separate root adapter alongside the chassis and offline core. Run `w2-obbba-mcp --list` or pipe `{"total_hours":50,"base_hourly_rate":"20.00"}` to `w2-obbba-mcp --call w2_calc_flsa_overtime_tt`. Use de-identified inputs only. The adapter starts offline and requires explicit `--online` for payment validation. The original MIT CLI stays independent.

## Verify Locally

```powershell
python -m pytest tests
node --test tests/core.test.mjs
python build.py
python validate_preflight.py
```

## Legal & Compliance Disclaimers

> **Not Legal, Tax, Accounting, or Medical Advice.** This software is a deterministic technical validation, formatting, and public-reference lookup utility provided strictly "as is" for informational and internal engineering workflows. It is **not** a substitute for the advice of a licensed attorney, Certified Public Accountant (CPA), Enrolled Agent (EA), or licensed healthcare professional (Tex. Gov't Code § 81.101(c)). It does **not** prepare, sign, or electronically submit tax returns, legal filings, or insurance claims, and does **not** issue CPA audit, review, or attestation opinions. Verify all outputs against current official federal and state agency publications prior to reliance or filing.

> **No E-Filing / No Tax Guidance / Filing-Year Verification.** Rule tables reflect published statutory snapshots as of the labeled effective date and may lag subsequent agency guidance, IRS technical corrections, or state portal updates. State statutory rounding rules apply (e.g., Minnesota Paid Leave rounds the federal SSA OASDI taxable maximum to the nearest $1,000 under Minn. Stat. § 268B.01, subd. 43: $185,000 for 2026; $192,000 for 2027). Outputs labeled "workpaper" are unattested calculation summaries for human reviewer inspection only. **Do not enter raw SSNs, full TINs, or unmasked employee names into any hosted/HTTP endpoint.**

## License

MIT License (strictly permissive; zero GPL/LGPL/AGPL/MPL dependencies).

[Payroll audit Pro · $49](https://buy.polar.sh/polar_cl_OKqtpKZTQT5T0zOWenEMhztfdBYkpKKdfVqDt41tbuN)
