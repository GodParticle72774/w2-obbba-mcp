"""EC-01 W-2, inline records only. No server filesystem inputs."""
import csv
import io

from gp_agent_chassis import Product, Server, obj
from w2_obbba_2026 import (audit_records, calculate_qualified_overtime, evaluate_tips_and_ttoc,
                           lookup_ttoc, validate_w2_record)
from w2_obbba_2026.config import POLAR_BENEFIT_ID, POLAR_CHECKOUT_URL
from w2_obbba_2026.rules import NON_ADVISORY_DISCLAIMER

server = Server(Product(command="w2-obbba-mcp", package="w2-obbba-mcp", version="1.0.1", title="TY 2026 W-2 Audit",
                        prefix="W2_OBBBA", benefit=POLAR_BENEFIT_ID, checkout=POLAR_CHECKOUT_URL),
                stateless_http=True, json_response=True)
money = {"type": ["number", "string"], "maxLength": 40}
text = {"type": "string", "maxLength": 256}
boolean = {"type": "boolean"}
method = {"type": "string", "enum": ["paper", "online", "electronic"]}


def amounts(names):
    return dict.fromkeys(names.split(), money)


ot = {**amounts("total_hours base_hourly_rate straight_time_wages nondiscretionary_bonus discretionary_bonus "
                "flsa_threshold_hours state_only_daily_ot_hours union_only_ot_hours double_time_hours "
                "gross_overtime_paid ytd_prior_code_tt"), "is_flsa_exempt": boolean}
tips = {**amounts("cash_tips charged_tips tip_pool_received mandatory_service_charges nonqualifying_tips reported_code_tp"),
        "box_14b_codes": text, "has_nonqualifying_occupation_tips": boolean}
ta = {**amounts("box_12_ta trump_account_employee_contrib"), "trump_account_contrib_date": text}
boxes = amounts("box_1_wages box_2_fed_withheld box_3_ss_wages box_4_ss_tax box_5_medicare_wages "
                "box_6_medicare_tax box_7_ss_tips")
record = obj({**boxes, **ot, **tips, **ta, **amounts("box_12_tt box_12_tp box_12_w box_12_d box_12_dd box_12_c box_12_aa"),
              **dict.fromkeys(["employee_id", "box_12_other", "box_14a", "box_14b", "box_14"], text)})
del record["properties"]["reported_code_tp"]  # Payroll records use box_12_tp.
record["minProperties"] = 1
w3 = obj({**boxes, **amounts("box_12_tt_total box_12_tp_total box_12_ta_total box_12a_deferred_comp"),
          "box_c_w2_count": {"type": "integer", "minimum": 0}})
w3["minProperties"] = 1


def lookup(query):
    matches = lookup_ttoc(query, include_nonqualifying=True)
    return {"matches": matches[:3], "total": len(matches), "disclaimer": NON_ADVISORY_DISCLAIMER}


def check_ta(**values):
    if not values["trump_account_contrib_date"].strip():
        raise ValueError("Date is required")
    findings = [f.to_dict() for f in validate_w2_record(record=values) if "TA" in f.box]
    return {"findings": findings, "passed": not findings, "disclaimer": NON_ADVISORY_DISCLAIMER}


def single(record, filing_method="paper"):
    return audit_records(records=[record], filing_method=filing_method).to_dict()


def audit(csv_text, filing_method="paper"):
    try:
        reader = csv.DictReader(io.StringIO(csv_text.removeprefix("\ufeff")), strict=True)
        fields = reader.fieldnames or []
        if len(set(fields)) != len(fields) or not set(fields) <= record["properties"].keys():
            raise ValueError("Invalid column")
        rows = list(reader)
        if not rows or any(None in row or None in row.values() for row in rows):
            raise ValueError("Invalid rows")
        return audit_records(records=rows, filing_method=filing_method).to_dict()
    except csv.Error as exc:
        raise ValueError("Invalid CSV") from exc


server.add("w2_calc_flsa_overtime_tt", lambda **kw: calculate_qualified_overtime(**kw).to_dict(),
           description="Compute weekly FLSA premium from hours and rate or straight wages.",
           schema=obj(ot, ["total_hours"]))
server.add("w2_lookup_ttoc_14b", lookup, description="Search by code or occupation. Up to three matches.",
           schema=obj({"query": text}, ["query"]))
server.add("w2_validate_tips_tp", lambda **kw: evaluate_tips_and_ttoc(**kw).to_dict(),
           description="Reconcile voluntary tips with TP and comma-separated Box 14b codes.",
           schema={**obj(tips), "minProperties": 1})
server.add("w2_validate_trump_account_ta", check_ta, description="Check employer limits and ISO contribution date.",
           schema=obj(ta, ["box_12_ta", "trump_account_contrib_date"]))
server.add("w2_preflight_single", single, description="Check one de-identified W-2.",
           schema=obj({"record": record, "filing_method": method}, ["record"]))
server.add("w2_audit_batch_csv", audit, paid=True, description="Audit inline payroll CSV with a header row.",
           schema=obj({"csv_text": {"type": "string", "minLength": 1}, "filing_method": method}, ["csv_text"]))
server.add("w2_reconcile_w3_workpaper", lambda **kw: audit_records(**kw).to_dict(), paid=True,
           description="Compare W-2 totals against a W-3 transmittal and return variances.",
           schema=obj({"records": {"type": "array", "items": record, "minItems": 1, "maxItems": 10000},
                       "w3_transmittal": w3, "filing_method": method}, ["records", "w3_transmittal"]))

for _tool in server.tools.values():
    _tool["outputSchema"] = {
        "type": "object",
        "required": ["status"],
        "properties": {"status": {"type": "string"}, "data": {"type": "object"}},
    }

main = server.main
