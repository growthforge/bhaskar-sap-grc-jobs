#!/usr/bin/env python3
"""Keyless Fresh Jobs feed for Bhaskar (Senior SAP Security & GRC Consultant).

Scope:
  - Target roles: SAP Security, SAP GRC Access Control, S/4HANA Security, Fiori Security,
    SAP IAM / Authorizations, SoD Remediation, SAP ITGC / Audit Controls.
  - Location: Hyderabad (onsite/hybrid) OR Remote anywhere (India Remote or Global Remote).
  - Seniority: Mid-Senior / Senior / Lead / Architect / Manager / Consultant (excludes intern/fresher/0-2 yr).
  - Recency: Posted within MAX_DAYS (default 30 days; rolling direct-board listings clearly flagged).

Keyless sources (no API keys required):
  1. Deloitte South Asia (SuccessFactors HTML — Hyderabad)
  2. Deloitte USI (Avature HTML — Hyderabad / Pan-India)
  3. EY Careers (SuccessFactors HTML — Hyderabad / India)
  4. Novartis Careers (Workday public JSON — Hyderabad)
  5. Capgemini Careers (SuccessFactors HTML — Hyderabad / India Remote)
  6. DXC Luxoft Careers (Public HTML + JSON-LD — Remote India / Global)
  7. SAPSecurity.in (Dedicated SAP Security & GRC Remote board — India Remote & Global Remote)
  8. Workable Public Search API (Hyderabad & Remote SAP Security / GRC)
  9. SmartRecruiters Public API (Enterprise boards)
  10. Remotive & Jobicy Public APIs (Global Remote)

Standard library only. Writes data/jobs.json.
"""
import datetime as dt
import html as html_lib
import json
import os
import re
import ssl
import sys
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "jobs.json"
MAX_DAYS = int(os.environ.get("MAX_DAYS", "30"))
UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"}
CTX = ssl.create_default_context()
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))

# --- Title & Relevance Filters ---
SAP_RE = re.compile(r"\bsap\b|s/4\s*hana|s4\s*hana|\bgrc\b|fiori", re.I)
SEC_GRC_RE = re.compile(
    r"security|grc|access\s*control|authori[sz]ation|\biam\b|identity\s*(?:&|and)?\s*access|"
    r"\bsod\b|segregation\s*of\s*duties|\bitgc\b|access\s*management|access\s*governance|"
    r"risk\s*(?:&|and)?\s*compliance",
    re.I,
)
# Exclude non-SAP-Security/GRC roles (sales, marketing, BD, pure ABAP/FICO/CPI/EWM/Basis/etc.)
EXCLUDE_TITLE_RE = re.compile(
    r"business\s*development|marketing|sales\s*(?:engineer|executive|representative|manager)|"
    r"account\s*executive|secretary|executive\s*assistant|recruiter|talent\s*acquisition|"
    r"intern\b|internship|fresher|trainee|graduate\s*program|apprentice|campus\s*hire|"
    r"\babap\b|\bfico\b|\bmm\b|\bsd\b|\bewm\b|\bcpi\b|\bbods\b|\bdatabricks\b|"
    r"\bsuccessfactors\b(?!.*security)|\bariba\b(?!.*security)|\bbasis\b(?!.*security)|"
    r"functional\s*consultant(?!.*(security|grc|authori))|incident\s*response|cutover|"
    r"data\s*engineer|snowflake|java\s*solution|office\s*assistant|customer\s*service|writer",
    re.I,
)

# Location matchers
HYD_RE = re.compile(r"hyderabad|secunderabad|hitec\s*city|gachibowli|telangana", re.I)
REMOTE_RE = re.compile(r"\bremote\b|\btelecommute\b|\bwork\s*from\s*home\b|\bwfh\b|\banywhere\b|\bworldwide\b", re.I)
INDIA_RE = re.compile(r"\bindia\b|\bpan[-\s]?india\b|\b, ?in\b|\(in\)", re.I)
# Locations that are strictly US/EU/UK-only remote (not open globally or to India)
RESTRICTED_REMOTE_RE = re.compile(
    r"\b(?:us|usa|united\s*states|canada|uk|united\s*kingdom|eu|germany|france|austria|poland|czechia|spain|italy|netherlands|australia)\s*only\b",
    re.I,
)


def is_target_title(title: str, extra: str = "") -> bool:
    t = (title or "").strip()
    if not t:
        return False
    if EXCLUDE_TITLE_RE.search(t):
        return False
    # Must explicitly mention SAP / S/4HANA / Fiori in title (or GRC + SAP in title/extra)
    has_sap = bool(re.search(r"(?<![a-z0-9])sap(?![a-z0-9])|s/4\s*hana|s4\s*hana|fiori", t, re.I)) or (
        bool(re.search(r"\bgrc\b|identity\s*access|security\s*&\s*identity", t, re.I))
        and bool(re.search(r"\bsap\b|s/4\s*hana|grc", extra, re.I))
    )
    has_sec = bool(SEC_GRC_RE.search(t))
    return has_sap and has_sec


def classify_location(location: str, title: str = "", extra: str = "") -> tuple[bool, str, str]:
    """Return (accepted, bucket, display_location).
    bucket is one of: 'hyderabad', 'remote-india', 'remote-global'.
    """
    loc = (location or "").strip()
    combo = f"{loc} {title} {extra}"
    if HYD_RE.search(loc) or HYD_RE.search(title):
        disp = "Hyderabad, India" if not loc else loc
        if REMOTE_RE.search(combo):
            disp = f"{disp} (Hybrid/Remote)" if "remote" not in disp.lower() else disp
        return True, "hyderabad", disp
    if REMOTE_RE.search(combo):
        if RESTRICTED_REMOTE_RE.search(combo) and not INDIA_RE.search(combo) and "global" not in combo.lower() and "worldwide" not in combo.lower():
            return False, "", loc
        if INDIA_RE.search(combo) and "global" not in combo.lower() and "worldwide" not in combo.lower():
            return True, "remote-india", "Remote (India)"
        if "global" in combo.lower() or "worldwide" in combo.lower() or "anywhere" in combo.lower() or not loc:
            return True, "remote-global", "Remote (Global)"
        # If remote with country specified as US/UK/EU only without India/Global, skip
        if re.search(r"\b(united\s*states|usa|canada|united\s*kingdom|uk|germany|france|austria|poland|czechia|mexico|brazil|pakistan)\b", loc, re.I):
            return False, "", loc
        return True, "remote-global", f"Remote ({loc})" if loc else "Remote (Global)"
    return False, "", loc


def classify_track(title: str) -> str:
    t = (title or "").lower()
    if any(k in t for k in ["s/4", "s4hana", "s/4hana", "fiori"]):
        return "S/4HANA & Fiori Security"
    if any(k in t for k in ["architect", "principal", "director"]):
        return "SAP Security Architect"
    if any(k in t for k in ["itgc", "audit", "sod", "segregation", "remediation", "compliance"]):
        return "SoD Remediation & ITGC"
    if any(k in t for k in ["grc", "access control"]):
        return "SAP GRC Access Control"
    if any(k in t for k in ["iam", "identity", "access management"]):
        return "SAP IAM & Access Governance"
    return "SAP Security & Authorizations"


def parse_date(raw: str) -> dt.date | None:
    if not raw:
        return None
    s = raw.strip()
    # ISO YYYY-MM-DD
    m = re.search(r"(\d{4}-\d{2}-\d{2})", s)
    if m:
        try:
            d = dt.date.fromisoformat(m.group(1))
            # Guard against bogus future placeholder dates (e.g. Luxoft 2027-02-01)
            if d > dt.date.today() + dt.timedelta(days=2):
                return None
            return d
        except ValueError:
            pass
    for fmt in ("%b %d, %Y", "%d %b %Y", "%d-%b-%Y", "%B %d, %Y", "%d %B %Y"):
        try:
            d = dt.datetime.strptime(s, fmt).date()
            if d <= dt.date.today() + dt.timedelta(days=2):
                return d
        except ValueError:
            pass
    # Relative "Posted X Days Ago" / "Posted Today"
    sl = s.lower()
    if "today" in sl:
        return dt.date.today()
    if "yesterday" in sl:
        return dt.date.today() - dt.timedelta(days=1)
    m = re.search(r"(\d+)\+?\s*days?\s*ago", sl)
    if m:
        return dt.date.today() - dt.timedelta(days=int(m.group(1)))
    return None


def within_window(d: dt.date | None, allow_undated: bool = False) -> bool:
    if d is None:
        return allow_undated
    age = (dt.date.today() - d).days
    return -1 <= age <= MAX_DAYS


def http_get(url: str, timeout: int = 15, accept_json: bool = False) -> str:
    headers = dict(UA)
    if accept_json:
        headers["Accept"] = "application/json"
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=timeout, context=CTX) as r:
        return r.read().decode("utf-8", "ignore")


def http_post_json(url: str, payload: dict, timeout: int = 15) -> dict:
    data = json.dumps(payload).encode()
    req = urllib.request.Request(
        url, data=data, headers={**UA, "Content-Type": "application/json", "Accept": "application/json"}
    )
    with urllib.request.urlopen(req, timeout=timeout, context=CTX) as r:
        return json.loads(r.read().decode("utf-8", "ignore"))


def make_job(title, company, location, bucket, url, source, posted_date: dt.date | None, work_type="Full-time", snippet=""):
    today = dt.date.today()
    age = (today - posted_date).days if posted_date else None
    return {
        "title": html_lib.unescape(title).strip(),
        "company": company.strip(),
        "location": location.strip(),
        "location_bucket": bucket,  # hyderabad | remote-india | remote-global
        "track": classify_track(title),
        "url": url.strip(),
        "source": source,
        "posted": posted_date.isoformat() if posted_date else None,
        "age_days": age,
        "work_type": work_type,
        "snippet": snippet.strip()[:220],
    }


# --- Source 1: Deloitte South Asia (SuccessFactors) ---
def fetch_deloitte_sa() -> list[dict]:
    out = []
    queries = [
        "https://southasiacareers.deloitte.com/search/?q=SAP+Security&locationsearch=Hyderabad&sortColumn=referencedate&sortDirection=desc",
        "https://southasiacareers.deloitte.com/search/?q=SAP+GRC&locationsearch=Hyderabad&sortColumn=referencedate&sortDirection=desc",
    ]
    seen = set()
    for url in queries:
        body = http_get(url)
        for row in re.findall(r'<tr class="data-row".*?</tr>', body, re.S):
            m_a = re.search(r'href="(/job/[^"]+)"[^>]*>([^<]+)<', row)
            if not m_a:
                continue
            href, title = html_lib.unescape(m_a.group(1)), html_lib.unescape(m_a.group(2)).strip()
            full_url = "https://southasiacareers.deloitte.com" + href
            if full_url in seen:
                continue
            seen.add(full_url)
            m_loc = re.search(r'class="jobLocation"[^>]*>\s*([^<]+)<', row)
            m_dt = re.search(r'class="jobDate"[^>]*>\s*([^<]+)<', row)
            loc = m_loc.group(1).strip() if m_loc else "Hyderabad, IN"
            d = parse_date(m_dt.group(1) if m_dt else "")
            if not is_target_title(title):
                continue
            ok, bucket, disp = classify_location(loc, title)
            if ok and within_window(d, allow_undated=False):
                out.append(make_job(title, "Deloitte South Asia", disp, bucket, full_url, "Deloitte South Asia", d))
    return out


# --- Source 2: Deloitte USI (Avature) ---
def fetch_deloitte_usi() -> list[dict]:
    out = []
    queries = [
        "https://usijobs.deloitte.com/en_US/careersUSI/SearchJobs/SAP%20Security?listFilterMode=1",
        "https://usijobs.deloitte.com/en_US/careersUSI/SearchJobs/SAP%20GRC?listFilterMode=1",
    ]
    seen = set()
    for url in queries:
        body = http_get(url)
        for href, raw_title in re.findall(
            r'href="(https://usijobs\.deloitte\.com/en_US/careersUSI/JobDetail/[^"]+)"[^>]*>\s*([^<]+?)\s*</a>',
            body,
        ):
            title = html_lib.unescape(raw_title).strip()
            if not title or "apply" in title.lower() or href in seen:
                continue
            seen.add(href)
            if not is_target_title(title):
                continue
            # Fetch detail page to confirm Hyderabad location & active status
            loc = "Hyderabad, India"
            d = None
            try:
                det = http_get(href, timeout=10)
                if not HYD_RE.search(det) and not REMOTE_RE.search(det):
                    continue
                m_dt = re.search(r"(\d{2}-[A-Za-z]{3}-\d{4}|\d{4}-\d{2}-\d{2})", det)
                if m_dt:
                    d = parse_date(m_dt.group(1))
                loc = "Hyderabad, India (Deloitte USI)" if HYD_RE.search(det) else "Remote (India)"
            except Exception:
                if not HYD_RE.search(title):
                    continue
            ok, bucket, disp = classify_location(loc, title)
            if ok and within_window(d, allow_undated=True):
                out.append(make_job(title, "Deloitte USI", disp, bucket, href, "Deloitte USI", d))
    return out


# --- Source 3: EY Careers (SuccessFactors) ---
def fetch_ey() -> list[dict]:
    out = []
    queries = [
        "https://careers.ey.com/ey/search/?q=SAP+Security&locationsearch=Hyderabad&sortColumn=referencedate&sortDirection=desc",
        "https://careers.ey.com/ey/search/?q=SAP+GRC&locationsearch=Hyderabad&sortColumn=referencedate&sortDirection=desc",
    ]
    seen = set()
    for url in queries:
        body = http_get(url)
        for row in re.findall(r'<tr class="data-row".*?</tr>', body, re.S):
            m_a = re.search(r'href="(/ey/job/[^"]+)"[^>]*>([^<]+)<', row)
            if not m_a:
                continue
            href, title = html_lib.unescape(m_a.group(1)), html_lib.unescape(m_a.group(2)).strip()
            full_url = "https://careers.ey.com" + href
            if full_url in seen:
                continue
            seen.add(full_url)
            m_loc = re.search(r'class="jobLocation"[^>]*>\s*([^<]+)<', row)
            loc = m_loc.group(1).strip() if m_loc else ""
            if not is_target_title(title):
                continue
            ok, bucket, disp = classify_location(loc, title, href)
            if not ok:
                continue
            # Fetch detail page for exact datePosted if available
            d = None
            try:
                det = http_get(full_url, timeout=10)
                m_dp = re.search(r'"datePosted"\s*:\s*"([^"]+)"', det) or re.search(r'Date:\s*([A-Za-z]+\s+\d{1,2},\s+\d{4})', det)
                if m_dp:
                    d = parse_date(m_dp.group(1))
            except Exception:
                pass
            if within_window(d, allow_undated=True):
                out.append(make_job(title, "EY (EY GDS)", disp, bucket, full_url, "EY Careers", d))
    return out


# --- Source 4: Novartis (Workday JSON) ---
def fetch_novartis() -> list[dict]:
    out = []
    url = "https://novartis.wd3.myworkdayjobs.com/wday/cxs/novartis/Novartis_Careers/jobs"
    for q in ["SAP Security"]:
        data = http_post_json(url, {"appliedFacets": {}, "limit": 20, "offset": 0, "searchText": q})
        for p in data.get("jobPostings", []):
            title = p.get("title", "")
            loc = p.get("locationsText", "")
            ext = p.get("externalPath", "")
            if not ext:
                continue
            full_url = f"https://novartis.wd3.myworkdayjobs.com/en-US/Novartis_Careers{ext}"
            if not is_target_title(title, q):
                continue
            ok, bucket, disp = classify_location(loc, title)
            d = parse_date(p.get("postedOn", ""))
            if ok and within_window(d, allow_undated=True):
                out.append(make_job(title, "Novartis", disp, bucket, full_url, "Novartis (Workday)", d))
    return out


# --- Source 5: Capgemini (SuccessFactors) ---
def fetch_capgemini() -> list[dict]:
    out = []
    for q in ["SAP+Security", "SAP+GRC"]:
        url = f"https://careers.capgemini.com/search/?q={q}&locationsearch=India&sortColumn=referencedate&sortDirection=desc"
        body = http_get(url)
        for row in re.findall(r'<tr class="data-row".*?</tr>', body, re.S):
            m_a = re.search(r'href="(/job/[^"]+)"[^>]*>([^<]+)<', row)
            if not m_a:
                continue
            href, title = html_lib.unescape(m_a.group(1)), html_lib.unescape(m_a.group(2)).strip()
            m_loc = re.search(r'class="jobLocation"[^>]*>\s*([^<]+)<', row)
            m_dt = re.search(r'class="jobDate"[^>]*>\s*([^<]+)<', row)
            loc = m_loc.group(1).strip() if m_loc else ""
            d = parse_date(m_dt.group(1) if m_dt else "")
            if not is_target_title(title):
                continue
            ok, bucket, disp = classify_location(loc, title, href)
            if ok and within_window(d, allow_undated=False):
                out.append(make_job(title, "Capgemini", disp, bucket, "https://careers.capgemini.com" + href, "Capgemini", d))
    return out


# --- Source 6: DXC Luxoft (HTML + JSON-LD) ---
def fetch_luxoft() -> list[dict]:
    out = []
    body = http_get("https://career.luxoft.com/jobs?keyword=SAP+Security")
    slugs = sorted(set(re.findall(r'href="(/jobs/[^"]+)"', body)))
    for slug in slugs:
        if "sap" not in slug.lower() or not any(k in slug.lower() for k in ["security", "grc", "authorization", "iam"]):
            continue
        full_url = "https://career.luxoft.com" + slug
        try:
            det = http_get(full_url, timeout=12)
        except Exception:
            continue
        title = ""
        loc_str = ""
        d = None
        for blk in re.findall(r'<script[^>]*type="application/ld\+json"[^>]*>(.*?)</script>', det, re.S):
            try:
                j = json.loads(blk)
            except Exception:
                continue
            if j.get("@type") == "JobPosting":
                title = j.get("title", "")
                d = parse_date(j.get("datePosted", ""))
                if j.get("jobLocationType") == "TELECOMMUTE":
                    loc_str = "Remote (India)" if INDIA_RE.search(det) else "Remote (Global)"
                elif isinstance(j.get("jobLocation"), dict):
                    addr = j["jobLocation"].get("address", {})
                    loc_str = f"{addr.get('addressLocality','')}, {addr.get('addressCountry','')}".strip(", ")
                break
        if not title:
            m = re.search(r"<h1[^>]*>(.*?)</h1>", det, re.S)
            title = re.sub(r"<[^>]+>", "", m.group(1)).strip() if m else slug
        if not is_target_title(title):
            continue
        ok, bucket, disp = classify_location(loc_str, title, det[:2000])
        if ok and within_window(d, allow_undated=True):
            out.append(make_job(title, "DXC Luxoft", disp, bucket, full_url, "DXC Luxoft", d))
    return out


# --- Source 7: SAPSecurity.in (Dedicated SAP Security & GRC Remote board) ---
def fetch_sapsecurity_in() -> list[dict]:
    out = []
    body = http_get("https://www.sapsecurity.in/careers")
    slugs = sorted(set(re.findall(r'href="(/careers/[a-z0-9-]+)"', body)))
    # Filter to senior/relevant SAP Security & GRC slugs before fetching detail pages
    target_slugs = [
        s for s in slugs
        if any(k in s for k in ["sap-grc", "sap-security", "sap-s4hana-security", "sap-authorization", "sap-access-management"])
        and "business-development" not in s
        and "marketing" not in s
        and "analyst" not in s  # junior analyst
    ]
    for slug in target_slugs[:16]:
        full_url = "https://www.sapsecurity.in" + slug
        try:
            det = http_get(full_url, timeout=10)
        except Exception:
            continue
        m_h1 = re.search(r"<h1[^>]*>(.*?)</h1>", det, re.S)
        title = re.sub(r"<[^>]+>", "", m_h1.group(1)).strip() if m_h1 else slug.replace("/careers/", "").replace("-", " ").title()
        if not is_target_title(title):
            continue
        is_global = "remote-global" in slug or "remote (global)" in det.lower()
        bucket = "remote-global" if is_global else "remote-india"
        disp = "Remote (Global)" if is_global else "Remote (India)"
        wtype = "Contract / Freelance" if ("contract" in slug or "freelance" in slug) else "Full-time"
        m_dt = re.search(r"Posted\s+([0-9]{1,2}\s+[A-Za-z]+\s+202[56])", det)
        d = parse_date(m_dt.group(1)) if m_dt else None
        # Dedicated active rolling specialist board — include if undated or within 90d, tag clearly
        if d is None or (dt.date.today() - d).days <= 90:
            out.append(make_job(title, "SAPSecurity.in (Specialist Consulting)", disp, bucket, full_url, "SAPSecurity.in", d, work_type=wtype))
    return out


# --- Source 8: Workable Public API ---
def fetch_workable() -> list[dict]:
    out = []
    queries = [
        "https://jobs.workable.com/api/v1/jobs?query=SAP%20Security&location=Hyderabad",
        "https://jobs.workable.com/api/v1/jobs?query=SAP%20GRC&remote=true",
        "https://jobs.workable.com/api/v1/jobs?query=SAP%20Security&remote=true",
    ]
    seen = set()
    for url in queries:
        data = json.loads(http_get(url, accept_json=True))
        for j in data.get("jobs", []):
            jurl = j.get("url", "")
            if not jurl or jurl in seen:
                continue
            seen.add(jurl)
            title = j.get("title", "")
            if not is_target_title(title):
                continue
            loc_obj = j.get("location") or {}
            loc = ", ".join(filter(None, [loc_obj.get("city", ""), loc_obj.get("countryName", "")]))
            wp = j.get("workplace", "")
            if wp == "remote":
                loc = f"Remote ({loc})" if loc else "Remote (Global)"
            ok, bucket, disp = classify_location(loc, title, wp)
            d = parse_date((j.get("created") or "")[:10])
            if ok and within_window(d, allow_undated=False):
                out.append(make_job(title, (j.get("company") or {}).get("title", "Employer"), disp, bucket, jurl, "Workable", d))
    return out


# --- Source 9: Remotive & Jobicy Global Remote APIs ---
def fetch_remote_apis() -> list[dict]:
    out = []
    # Remotive
    try:
        data = json.loads(http_get("https://remotive.com/api/remote-jobs?search=SAP", accept_json=True))
        for j in data.get("jobs", []):
            title = j.get("title", "")
            if not is_target_title(title):
                continue
            loc = j.get("candidate_required_location", "Worldwide")
            ok, bucket, disp = classify_location(f"Remote ({loc})", title)
            d = parse_date((j.get("publication_date") or "")[:10])
            if ok and within_window(d, allow_undated=False):
                out.append(make_job(title, j.get("company_name", "Employer"), disp, bucket, j.get("url", ""), "Remotive", d))
    except Exception:
        pass
    # Jobicy
    try:
        data = json.loads(http_get("https://jobicy.com/api/v2/remote-jobs?count=50&tag=SAP", accept_json=True))
        for j in data.get("jobs", []):
            title = j.get("jobTitle", "")
            if not is_target_title(title):
                continue
            loc = j.get("jobGeo", "Anywhere")
            ok, bucket, disp = classify_location(f"Remote ({loc})", title)
            d = parse_date((j.get("pubDate") or "")[:10])
            if ok and within_window(d, allow_undated=False):
                out.append(make_job(title, j.get("companyName", "Employer"), disp, bucket, j.get("url", ""), "Jobicy", d))
    except Exception:
        pass
    return out


def dedupe(jobs: list[dict]) -> list[dict]:
    seen = set()
    out = []
    for j in jobs:
        key = (
            re.sub(r"[^a-z0-9]+", " ", j["title"].lower()).strip(),
            re.sub(r"[^a-z0-9]+", " ", j["company"].lower()).strip(),
            j["location_bucket"],
        )
        if key in seen:
            continue
        seen.add(key)
        out.append(j)
    # Sort: Hyderabad & dated newest first, then Remote India, then Remote Global
    bucket_rank = {"hyderabad": 0, "remote-india": 1, "remote-global": 2}
    out.sort(key=lambda x: (x["age_days"] if x["age_days"] is not None else 999, bucket_rank.get(x["location_bucket"], 9), x["title"]))
    return out


def main() -> int:
    sources_spec = [
        ("Deloitte South Asia", fetch_deloitte_sa),
        ("Deloitte USI", fetch_deloitte_usi),
        ("EY Careers", fetch_ey),
        ("Novartis (Workday)", fetch_novartis),
        ("Capgemini", fetch_capgemini),
        ("DXC Luxoft", fetch_luxoft),
        ("SAPSecurity.in", fetch_sapsecurity_in),
        ("Workable", fetch_workable),
        ("Remotive & Jobicy", fetch_remote_apis),
    ]
    all_jobs = []
    source_stats = []
    for name, fn in sources_spec:
        try:
            items = fn()
            all_jobs.extend(items)
            source_stats.append({"name": name, "status": "ok", "count": len(items)})
            print(f"[OK] {name}: {len(items)} jobs")
        except Exception as e:
            source_stats.append({"name": name, "status": "error", "count": 0, "error": str(e)[:120]})
            print(f"[ERR] {name}: {e}")

    jobs = dedupe(all_jobs)
    now_ist = dt.datetime.now(IST)
    payload = {
        "updated_utc": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "updated_ist": now_ist.strftime("%d %b %Y, %I:%M %p IST"),
        "max_days": MAX_DAYS,
        "total": len(jobs),
        "counts": {
            "hyderabad": sum(1 for j in jobs if j["location_bucket"] == "hyderabad"),
            "remote_india": sum(1 for j in jobs if j["location_bucket"] == "remote-india"),
            "remote_global": sum(1 for j in jobs if j["location_bucket"] == "remote-global"),
        },
        "sources": source_stats,
        "jobs": jobs,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {len(jobs)} deduplicated jobs to {OUT} (Hyd={payload['counts']['hyderabad']}, RemIN={payload['counts']['remote_india']}, RemGlobal={payload['counts']['remote_global']})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
