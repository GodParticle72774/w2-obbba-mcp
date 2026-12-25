"""Verify tools.json snapshot matches live w2-obbba-mcp tools/list and stays <= 4000 tokens."""

from __future__ import annotations

import json
from pathlib import Path
import sys

SUITE_ROOT = Path(__file__).resolve().parent.parent
FOUNDRY_ROOT = SUITE_ROOT.parent
for path in (
    FOUNDRY_ROOT / "gp_agent_chassis" / "src",
    SUITE_ROOT / "python" / "src",
    SUITE_ROOT / "src",
):
    if str(path) not in sys.path:
        sys.path.insert(0, str(path))

from gp_agent_chassis import AgentAssistedCheckout, VERSION
from w2_obbba_2026 import audit_records, calculate_qualified_overtime, evaluate_tips_and_ttoc
from w2_obbba_2026.rules import NON_ADVISORY_DISCLAIMER
from w2_obbba_mcp import server


def test_tools_json_matches_live_tools_list():
    snapshot = json.loads((SUITE_ROOT / "tools.json").read_text(encoding="utf-8"))
    response = server.rpc(
        {
            "method": "tools/list",
            "id": 1,
            "jsonrpc": "2.0",
            "params": {"_meta": {"io.modelcontextprotocol/protocolVersion": VERSION}},
        },
        AgentAssistedCheckout(server.product),
    )
    live_tools = response["result"]["tools"]
    assert snapshot == {"tools": live_tools}
    assert len(live_tools) == 7
    assert {t["name"] for t in live_tools} == set(server.tools.keys())
    for tool in live_tools:
        registered = server.tools[tool["name"]]
        assert tool["description"] == registered["description"]
        assert tool["annotations"] == registered["annotations"]
        assert tool["inputSchema"] == registered["inputSchema"]
        assert tool["outputSchema"] == registered["outputSchema"]
    approx_tokens = (len(json.dumps(snapshot, separators=(",", ":")).encode("utf-8")) + 2) // 3
    assert approx_tokens <= 4000, f"tools/list too large: ~{approx_tokens} tokens"


def test_non_advisory_disclaimer_present_in_outputs():
    ot = calculate_qualified_overtime(total_hours="45", base_hourly_rate="20.00").to_dict()
    tips = evaluate_tips_and_ttoc(cash_tips="100.00", box_14b_codes="101").to_dict()
    report = audit_records(records=[{"employee_id": "E1", "box_1_wages": "5000.00"}]).to_dict()
    assert ot["disclaimer"] == NON_ADVISORY_DISCLAIMER
    assert tips["disclaimer"] == NON_ADVISORY_DISCLAIMER
    assert report["disclaimer"] == NON_ADVISORY_DISCLAIMER
    lookup_res = server.call("w2_lookup_ttoc_14b", {"query": "barista"}, gate=AgentAssistedCheckout(server.product))
    assert lookup_res["status"] == "ok"
    assert lookup_res["data"]["disclaimer"] == NON_ADVISORY_DISCLAIMER
    ta_res = server.call(
        "w2_validate_trump_account_ta",
        {"box_12_ta": "1000", "trump_account_contrib_date": "2026-08-01"},
        gate=AgentAssistedCheckout(server.product),
    )
    assert ta_res["status"] == "ok"
    assert ta_res["data"]["disclaimer"] == NON_ADVISORY_DISCLAIMER
