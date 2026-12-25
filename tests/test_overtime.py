"""Unit tests for Box 12 Code TT exact Decimal FLSA Section 7 qualified overtime."""

from decimal import Decimal
import pytest

from w2_obbba_2026 import calculate_qualified_overtime


def test_standard_flsa_half_time_premium_only():
    # 50 hours @ $20/hr -> 10 FLSA OT hrs -> half-time premium = 10 * $20 * 0.5 = $100.00
    res = calculate_qualified_overtime(total_hours="50", base_hourly_rate="20.00")
    assert res.flsa_overtime_hours == Decimal("10")
    assert res.recalculated_regular_rate == Decimal("20.00")
    assert res.qualified_overtime_tt == Decimal("100.00")
    assert res.bonus_regular_rate_uplift == Decimal("0.00")
    assert not res.exceeds_single_cap
    assert not res.exceeds_mfj_cap


def test_nondiscretionary_bonus_shifts_regular_rate():
    # 50 hours @ $20/hr = $1,000 straight time + $100 non-discretionary bonus = $1,100
    # Regular rate = $1,100 / 50 = $22.00/hr -> half-time = $11.00 * 10 = $110.00 (+$10.00 uplift)
    res = calculate_qualified_overtime(
        total_hours="50",
        base_hourly_rate="20.00",
        nondiscretionary_bonus="100.00",
    )
    assert res.recalculated_regular_rate == Decimal("22.00")
    assert res.qualified_overtime_tt == Decimal("110.00")
    assert res.bonus_regular_rate_uplift == Decimal("10.00")
    assert any(n["rule_id"] == "W2-TT-005" for n in res.notes)


def test_discretionary_bonus_excluded_from_regular_rate():
    res = calculate_qualified_overtime(
        total_hours="50",
        base_hourly_rate="20.00",
        discretionary_bonus="500.00",
    )
    assert res.recalculated_regular_rate == Decimal("20.00")
    assert res.qualified_overtime_tt == Decimal("100.00")
    assert any(n["rule_id"] == "W2-TT-006" for n in res.notes)


def test_exact_decimal_repeating_fraction_rounding():
    # 47 hours @ $23.33/hr + $125.00 bonus -> regular rate = (1096.51 + 125.00) / 47 = 25.989574468...
    # Half-time * 7 hrs = 25.989574468... * 0.5 * 7 = 90.9635106... -> $90.96
    res = calculate_qualified_overtime(
        total_hours="47",
        base_hourly_rate="23.33",
        nondiscretionary_bonus="125.00",
    )
    assert res.qualified_overtime_tt == Decimal("90.96")


def test_strips_state_daily_and_union_only_overtime():
    # Worker worked 38 hours total in CA (e.g., three 12-hour shifts + 2h -> 12h CA daily OT, 0h FLSA weekly OT)
    # Plus 4 union-only Sunday premium hours. FLSA OT must be $0.00!
    res = calculate_qualified_overtime(
        total_hours="38",
        base_hourly_rate="30.00",
        state_only_daily_ot_hours="12",
        union_only_ot_hours="4",
    )
    assert res.flsa_overtime_hours == Decimal("0")
    assert res.qualified_overtime_tt == Decimal("0.00")
    assert res.stripped_non_flsa_overtime == Decimal("240.00")
    assert any(n["rule_id"] == "W2-TT-004" for n in res.notes)


def test_strips_gross_overtime_to_half_premium_only():
    # 50 hours @ $20/hr -> gross 1.5x OT paid = $300.00, FLSA half-time Code TT = $100.00 -> $200.00 stripped
    res = calculate_qualified_overtime(
        total_hours="50",
        base_hourly_rate="20.00",
        gross_overtime_paid="300.00",
    )
    assert res.qualified_overtime_tt == Decimal("100.00")
    assert res.stripped_non_flsa_overtime == Decimal("200.00")


def test_single_and_mfj_schedule_1a_cap_flags():
    res_single = calculate_qualified_overtime(
        total_hours="50",
        base_hourly_rate="20.00",
        ytd_prior_code_tt="12450.00",
    )
    assert res_single.ytd_code_tt == Decimal("12550.00")
    assert res_single.exceeds_single_cap is True
    assert res_single.exceeds_mfj_cap is False
    assert any(n["rule_id"] == "W2-TT-001" for n in res_single.notes)

    res_mfj = calculate_qualified_overtime(
        total_hours="50",
        base_hourly_rate="20.00",
        ytd_prior_code_tt="24950.00",
    )
    assert res_mfj.ytd_code_tt == Decimal("25050.00")
    assert res_mfj.exceeds_single_cap is True
    assert res_mfj.exceeds_mfj_cap is True
    assert any(n["rule_id"] == "W2-TT-002" for n in res_mfj.notes)


def test_flsa_exempt_worker_zero_code_tt():
    res = calculate_qualified_overtime(
        total_hours="55",
        base_hourly_rate="50.00",
        gross_overtime_paid="500.00",
        is_flsa_exempt=True,
    )
    assert res.qualified_overtime_tt == Decimal("0.00")
    assert res.stripped_non_flsa_overtime == Decimal("500.00")
    assert any(n["rule_id"] == "W2-TT-003" and n["severity"] == "error" for n in res.notes)


def test_rejects_negative_inputs():
    with pytest.raises(ValueError):
        calculate_qualified_overtime(total_hours="-5", base_hourly_rate="20.00")
    with pytest.raises(ValueError):
        calculate_qualified_overtime(total_hours="45", base_hourly_rate="20.00", nondiscretionary_bonus="-10")
