"""Unit tests for W-2/W-3 pre-flight validator, Code TA, Box 14a/b, >4 Box 12, SARIF, and CLI."""

import json
from pathlib import Path

from w2_obbba_2026 import audit_csv, audit_records, to_exception_csv, to_sarif, validate_w2_record
from w2_obbba_2026.cli import main as cli_main

ROOT = Path(__file__).resolve().parent.parent


def test_code_ta_effective_date_and_caps():
    # Before July 4, 2026 and above $2,500 employer limit + combined > $5,000
    findings = validate_w2_record(
        record={
            "employee_id": "E-TA-1",
            "box_1_wages": "55000.00",
            "box_2_fed_withheld": "5000.00",
            "box_12_ta": "2600.00",
            "trump_account_contrib_date": "2026-07-03",
            "trump_account_employee_contrib": "2500.00",
        }
    )
    ids = {f.rule_id for f in findings}
    assert "W2-TA-001" in ids
    assert "W2-TA-002" in ids
    assert "W2-TA-003" in ids

    # Valid on exact effective date 2026-07-04 at $2,500 cap
    clean = validate_w2_record(
        record={
            "employee_id": "E-TA-2",
            "box_1_wages": "55000.00",
            "box_2_fed_withheld": "5000.00",
            "box_12_ta": "2500.00",
            "trump_account_contrib_date": "2026-07-04",
            "trump_account_employee_contrib": "2500.00",
        }
    )
    assert not [f for f in clean if f.severity == "error"]


def test_box_14_split_enforcement():
    findings = validate_w2_record(
        record={
            "employee_id": "E-14",
            "box_1_wages": "40000.00",
            "box_2_fed_withheld": "3000.00",
            "box_14": "SDI 350.00",
            "box_14a": "TTOC 102",
        }
    )
    ids = {f.rule_id for f in findings}
    assert "W2-14A-001" in ids
    assert "W2-14A-002" in ids


def test_raised_2000_no_withholding_threshold():
    # $1,450 wages with $0 withholding -> triggers W2-THR-001 warning noting pre-2026 $600 rule
    findings = validate_w2_record(
        record={
            "employee_id": "E-THR",
            "box_1_wages": "1450.00",
            "box_2_fed_withheld": "0.00",
            "box_4_ss_tax": "0.00",
            "box_6_medicare_tax": "0.00",
        }
    )
    thr = [f for f in findings if f.rule_id == "W2-THR-001"]
    assert len(thr) == 1
    assert "$600" in thr[0].message and "$2,000.00" in thr[0].message

    # $1,450 WITH federal withholding -> no threshold warning
    withheld = validate_w2_record(
        record={
            "employee_id": "E-THR2",
            "box_1_wages": "1450.00",
            "box_2_fed_withheld": "120.00",
        }
    )
    assert not [f for f in withheld if f.rule_id == "W2-THR-001"]


def test_box_12_four_item_limit_paper_vs_electronic():
    rec = {
        "employee_id": "E-B12",
        "box_1_wages": "80000.00",
        "box_2_fed_withheld": "9000.00",
        "box_12_tt": "4000.00",
        "box_12_ta": "2000.00",
        "trump_account_contrib_date": "2026-08-01",
        "box_12_other": "D:5000.00;DD:9000.00;W:1500.00",
    }
    paper = validate_w2_record(record=rec, filing_method="paper")
    assert any(f.rule_id == "W2-B12-001" and f.severity == "error" for f in paper)

    elec = validate_w2_record(record=rec, filing_method="electronic")
    assert not any(f.rule_id == "W2-B12-001" for f in elec)
    assert any(f.rule_id == "W2-B12-002" and f.severity == "note" for f in elec)


def test_social_security_2026_wage_base_184500():
    findings = validate_w2_record(
        record={
            "employee_id": "E-SS",
            "box_1_wages": "200000.00",
            "box_2_fed_withheld": "35000.00",
            "box_3_ss_wages": "180000.00",
            "box_7_ss_tips": "5000.00",
        }
    )
    assert any(f.rule_id == "W2-SS-001" and f.severity == "error" for f in findings)


def test_clean_csv_and_w3_reconciliation_tie_out():
    w3 = json.loads((ROOT / "templates" / "sample_w3_transmittal.json").read_text(encoding="utf-8"))
    report = audit_csv(
        csv_path=ROOT / "templates" / "sample_payroll_clean.csv",
        w3_transmittal=w3,
        filing_method="paper",
    )
    assert report.record_count == 3
    assert report.error_count == 0
    assert report.w3_discrepancies == ()
    assert report.w3_computed["box_1_wages"] == "154300.00"
    assert report.w3_computed["box_12_tt_total"] == "6090.50"
    assert report.w3_computed["box_12_tp_total"] == "13500.00"
    assert report.w3_computed["box_12_ta_total"] == "3500.00"


def test_w3_reconciliation_catches_penny_and_count_variance():
    w3_bad = {
        "box_c_w2_count": 2,
        "box_1_wages": "154300.01",
    }
    report = audit_csv(
        csv_path=ROOT / "templates" / "sample_payroll_clean.csv",
        w3_transmittal=w3_bad,
    )
    ids = {f.rule_id for f in report.findings}
    assert "W3-REC-001" in ids
    assert "W3-REC-002" in ids


def test_exceptions_csv_sarif_and_cli_e2e(tmp_path: Path):
    sarif_path = tmp_path / "out.sarif"
    json_path = tmp_path / "out.json"
    csv_path = tmp_path / "out.csv"

    rc = cli_main(
        [
            "audit",
            str(ROOT / "templates" / "sample_payroll_exceptions.csv"),
            "--filing-method",
            "paper",
            "--sarif-out",
            str(sarif_path),
            "--json-out",
            str(json_path),
            "--csv-out",
            str(csv_path),
        ]
    )
    assert rc == 2
    sarif = json.loads(sarif_path.read_text(encoding="utf-8"))
    assert sarif["version"] == "2.1.0"
    assert sarif["runs"][0]["tool"]["driver"]["name"] == "w2-obbba-2026"
    rule_ids = {r["ruleId"] for r in sarif["runs"][0]["results"]}
    assert {
        "W2-B12-001",
        "W2-TA-001",
        "W2-TA-002",
        "W2-TT-001",
        "W2-TP-001",
        "W2-14B-006",
        "W2-14A-002",
        "W2-TT-003",
        "W2-14B-003",
    }.issubset(rule_ids)
    assert csv_path.read_text(encoding="utf-8").startswith("Row,Employee ID,Severity")

    # Test calc-ot & ttoc-lookup CLI subcommands
    assert cli_main(["calc-ot", "--hours", "50", "--rate", "20", "--bonus", "100"]) == 0
    assert cli_main(["ttoc-lookup", "bartender", "--json"]) == 0


def test_inline_audit_records_exception_csv_formatter():
    report = audit_records(
        records=[{"employee_id": "X1", "box_1_wages": "1000.00", "box_12_tp": "100.00"}],
        filing_method="paper",
    )
    text = to_exception_csv(report)
    assert "W2-14B-001" in text
    sarif = to_sarif(report)
    assert len(sarif["runs"][0]["results"]) >= 1
