#!/usr/bin/env python3
"""Unit tests for Bhaskar's SAP Security & GRC job filters."""
import datetime as dt
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_jobs as fj


def test_titles():
    # Must ACCEPT
    good = [
        ("Senior SAP Security & GRC Consultant", ""),
        ("SAP S/4 Security & GRC AC - Manager", ""),
        ("TechOps-SAP-Security-Authorization-IAM-senior", ""),
        ("Assistant Manager | ITGC - SAP GRC | Hyderabad", ""),
        ("SAP S/4HANA Security & Fiori Lead", ""),
        ("SAP GRC Access Control Specialist", ""),
        ("Associate Director - Security & Identity Access Management", "SAP Security"),
    ]
    for title, extra in good:
        assert fj.is_target_title(title, extra), f"Expected ACCEPT: {title}"

    # Must REJECT
    bad = [
        ("SAP ABAP Senior Consultant", ""),
        ("SAP FICO Lead", ""),
        ("SAP CPI Senior Consultant", ""),
        ("SAP Security Intern", ""),
        ("Fresher SAP GRC Trainee", ""),
        ("Business Development Manager - SAP Security", ""),
        ("EMEA Senior Sales Engineer", ""),
        ("Secretary - Business Consulting Risk", ""),
        ("SAP EWM Functional Consultant", ""),
    ]
    for title, extra in bad:
        assert not fj.is_target_title(title, extra), f"Expected REJECT: {title}"


def test_locations():
    ok, b, _ = fj.classify_location("Hyderabad, TG, IN, 500081")
    assert ok and b == "hyderabad", f"Expected hyderabad, got {ok}, {b}"

    ok, b, _ = fj.classify_location("Remote (India)")
    assert ok and b == "remote-india", f"Expected remote-india, got {ok}, {b}"

    ok, b, _ = fj.classify_location("Remote (Global)")
    assert ok and b == "remote-global", f"Expected remote-global, got {ok}, {b}"

    ok, b, _ = fj.classify_location("Remote (United States)")
    assert not ok, f"Expected reject US-only remote, got {ok}, {b}"

    ok, b, _ = fj.classify_location("Bengaluru, KA, IN")
    assert not ok, f"Expected reject onsite Bengaluru, got {ok}, {b}"


def test_dates():
    assert fj.parse_date("Dec 18, 2026") == dt.date(2026, 12, 18)
    assert fj.parse_date("2026-12-16") == dt.date(2026, 12, 16)
    assert fj.parse_date("2027-02-01 00:00:00") is None  # future placeholder rejected


if __name__ == "__main__":
    test_titles()
    test_locations()
    test_dates()
    print("ALL FILTER TESTS PASSED")
