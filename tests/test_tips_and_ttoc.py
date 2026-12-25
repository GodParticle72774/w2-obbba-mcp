"""Unit tests for Box 12 Code TP cash tips and all 71 TD 10044 TTOCs + code 000."""

from decimal import Decimal
import pytest

from w2_obbba_2026 import ALL_TTOC_CODES, TTOC_BY_CODE, evaluate_tips_and_ttoc, lookup_ttoc


def test_complete_71_td10044_ttocs_plus_000():
    assert len(TTOC_BY_CODE) == 71
    assert len(ALL_TTOC_CODES) == 72
    assert "000" in ALL_TTOC_CODES
    assert "000" not in TTOC_BY_CODE
    # Verify final-rule TD 10044 additions (509 Visual Artists, 510 Floral Designers, 810 Gas Pump Attendant)
    assert TTOC_BY_CODE["101"]["title"] == "Bartenders"
    assert TTOC_BY_CODE["509"]["title"] == "Visual Artists"
    assert TTOC_BY_CODE["510"]["title"] == "Floral Designers"
    assert TTOC_BY_CODE["611"]["title"] == "Shoe and Leather Workers and Repairers"
    assert TTOC_BY_CODE["706"]["title"] == "Sports and Recreation Instructors"
    assert TTOC_BY_CODE["810"]["title"] == "Gas Pump Attendant"


def test_ttoc_lookup_by_code_and_keyword():
    by_code = lookup_ttoc("209")
    assert len(by_code) == 1
    assert by_code[0]["title"] == "Digital Content Creators"

    by_keyword = lookup_ttoc("barista")
    assert any(item["code"] == "107" for item in by_keyword)

    nonqual = lookup_ttoc("000")
    assert len(nonqual) == 1 and nonqual[0]["code"] == "000"


def test_voluntary_tips_sum_and_mandatory_service_charge_rejection():
    # Voluntary cash + charged + pool = $8,000.00; $500 mandatory service charge rejected
    res = evaluate_tips_and_ttoc(
        cash_tips="1500.00",
        charged_tips="5000.00",
        tip_pool_received="1500.00",
        mandatory_service_charges="500.00",
        box_14b_codes=["101", "102"],
    )
    assert res.qualified_code_tp == Decimal("8000.00")
    assert res.mandatory_service_charges_rejected == Decimal("500.00")
    assert any(f["rule_id"] == "W2-TP-001" and f["severity"] == "warning" for f in res.findings)
    assert not any(f["severity"] == "error" for f in res.findings)

    # Error if reported_code_tp improperly includes mandatory service charge
    res_err = evaluate_tips_and_ttoc(
        cash_tips="1500.00",
        charged_tips="5000.00",
        tip_pool_received="1500.00",
        mandatory_service_charges="500.00",
        reported_code_tp="8500.00",
        box_14b_codes=["101"],
    )
    assert any(f["rule_id"] == "W2-TP-001" and f["severity"] == "error" for f in res_err.findings)


def test_code_tp_requires_box_14b_pairing():
    res = evaluate_tips_and_ttoc(cash_tips="2500.00", box_14b_codes=())
    assert any(f["rule_id"] == "W2-14B-001" and f["severity"] == "error" for f in res.findings)


def test_box_14b_max_two_codes_enforced():
    res = evaluate_tips_and_ttoc(cash_tips="2500.00", box_14b_codes="101, 102, 104")
    assert any(f["rule_id"] == "W2-14B-003" and f["severity"] == "error" for f in res.findings)


def test_dual_ttoc_plus_nonqualifying_requires_000():
    # Two qualifying codes without 000 when nonqualifying tips exist -> ERROR
    bad = evaluate_tips_and_ttoc(
        cash_tips="3000.00",
        box_14b_codes=["101", "102"],
        has_nonqualifying_occupation_tips=True,
    )
    assert any(f["rule_id"] == "W2-14B-006" and f["severity"] == "error" for f in bad.findings)

    # One qualifying code + 000 -> CLEAN
    good = evaluate_tips_and_ttoc(
        cash_tips="3000.00",
        box_14b_codes=["101", "000"],
        has_nonqualifying_occupation_tips=True,
    )
    assert not any(f["severity"] == "error" for f in good.findings)


def test_invalid_and_duplicate_ttoc_codes_rejected():
    res = evaluate_tips_and_ttoc(cash_tips="500.00", box_14b_codes=["999", "101"])
    assert any(f["rule_id"] == "W2-14B-004" and f["severity"] == "error" for f in res.findings)

    dup = evaluate_tips_and_ttoc(cash_tips="500.00", box_14b_codes=["101", "101"])
    assert any(f["rule_id"] == "W2-14B-005" and f["severity"] == "error" for f in dup.findings)


def test_tips_cap_warning_over_25000():
    res = evaluate_tips_and_ttoc(charged_tips="26000.00", box_14b_codes=["102"])
    assert res.exceeds_schedule_1a_cap is True
    assert any(f["rule_id"] == "W2-TP-003" and f["severity"] == "warning" for f in res.findings)


def test_rejects_negative_tips():
    with pytest.raises(ValueError):
        evaluate_tips_and_ttoc(cash_tips="-10.00", box_14b_codes=["101"])
