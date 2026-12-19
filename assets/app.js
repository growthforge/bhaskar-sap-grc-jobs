/* Bhaskar · Senior SAP Security & GRC Job Hub — single-file vanilla JS (no build step, no tracking). */
(function () {
  "use strict";
  var A = window.APP;
  var C = window.CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem("bhaskar." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem("bhaskar." + k, JSON.stringify(v)); } catch (e) {} }
  };
  var isMobile = function () { return window.matchMedia("(max-width: 759px)").matches || window.matchMedia("(pointer: coarse)").matches; };

  /* ---------- icons ---------- */
  var P = {
    today: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    fresh: '<path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/><circle cx="12" cy="12" r="3"/>',
    roles: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    process: '<path d="M9 5h11M9 12h11M9 19h11M4 5h.01M4 12h.01M4 19h.01"/>',
    prompts: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    outreach: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    tracker: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/>',
    cv: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/>',
    linkedin: '<rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z"/>',
    toolkit: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'
  };
  var ico = function (k) {
    return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[k] || P.roles) + "</svg>";
  };

  /* ---------- toast & clipboard ---------- */
  var toastTimer;
  function toast(msg) {
    var el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2600);
  }
  function copyText(text, label) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast("Copied: " + (label || "text")); }, function () { fallbackCopy(text, label); });
    } else { fallbackCopy(text, label); }
  }
  function fallbackCopy(text, label) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); toast("Copied: " + (label || "text")); } catch (e) { toast("Copy failed — select manually"); }
    document.body.removeChild(ta);
  }

  /* ---------- theme ---------- */
  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    store.set("theme", t);
    var btn = $("#themeBtn");
    if (btn) btn.innerHTML = ico(t === "dark" ? "sun" : "moon");
  }
  applyTheme(store.get("theme", window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  $("#themeBtn").addEventListener("click", function () {
    applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
  });

  /* ---------- sheet (mobile More & stepper) ---------- */
  function openSheet(title, html) {
    $("#sheetTitle").textContent = title;
    $("#sheetBody").innerHTML = html;
    $("#sheetBg").hidden = false;
    $("#sheet").hidden = false;
  }
  function closeSheet() {
    $("#sheetBg").hidden = true;
    $("#sheet").hidden = true;
  }
  $("#sheetBg").addEventListener("click", closeSheet);
  $("#sheetClose").addEventListener("click", closeSheet);

  /* ---------- Open All (desktop pop-up helper + mobile stepper) ---------- */
  function launchOpenAll(title, links) {
    if (isMobile()) {
      var idx = 0;
      function renderStep() {
        var cur = links[idx];
        var html = '<p class="muted" style="margin:0 0 10px">Mobile browsers block opening multiple tabs at once. Step through one tap at a time (' + (idx + 1) + ' of ' + links.length + '):</p>' +
          '<div class="card" style="margin-bottom:12px"><strong>' + esc(cur.label) + '</strong><div class="row" style="margin-top:10px;gap:8px">' +
          '<a class="btn primary" href="' + esc(cur.url) + '" target="_blank" rel="noopener">Open tab ' + (idx + 1) + ' ↗</a>' +
          (idx + 1 < links.length ? '<button class="btn" id="stepNext">Next (' + (idx + 2) + '/' + links.length + ')</button>' : '<button class="btn" id="stepDone">Done</button>') +
          '</div></div>' +
          '<div class="link-row">' + links.map(function (l, i) {
            return '<a class="link-chip" href="' + esc(l.url) + '" target="_blank" rel="noopener">' + (i + 1) + '. ' + esc(l.label) + '</a>';
          }).join("") + '</div>';
        openSheet(title, html);
        var nxt = $("#stepNext");
        if (nxt) nxt.addEventListener("click", function () { idx++; renderStep(); });
        var dn = $("#stepDone");
        if (dn) dn.addEventListener("click", closeSheet);
      }
      renderStep();
      return;
    }
    var blocked = [];
    links.forEach(function (l) {
      var w = window.open(l.url, "_blank", "noopener");
      if (!w) blocked.push(l);
    });
    if (blocked.length === 0) {
      toast("Opened all " + links.length + " tabs");
    } else {
      var html = '<p class="muted" style="margin:0 0 10px">Your browser blocked ' + blocked.length + ' of ' + links.length + ' pop-up tabs. Allow pop-ups for this site in the address bar, or open the remaining links below:</p>' +
        '<div class="link-row">' + blocked.map(function (l) {
          return '<a class="link-chip" href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + ' ↗</a>';
        }).join("") + '</div>';
      openSheet("Pop-up helper · " + title, html);
    }
  }

  /* ---------- Hot-link URL builder (verified filters) ---------- */
  function buildRoleLinks(role, scope, days) {
    var q = encodeURIComponent('"' + role.query + '"');
    var qPlus = encodeURIComponent('"' + role.query + '"').replace(/%20/g, "+");
    var liTpr = days === 1 ? "r86400" : (days === 3 ? "r259200" : "r604800");
    if (scope === "hyderabad") {
      return [
        { name: "Naukri (Hyd · 10+ yrs)", url: "https://www.naukri.com/" + role.naukriSlug + "-jobs-in-hyderabad-secunderabad?jobAge=" + days + "&experience=10" },
        { name: "LinkedIn (Hyd · Date)", url: "https://www.linkedin.com/jobs/search/?keywords=" + q + "&location=Hyderabad%2C%20Telangana%2C%20India&f_TPR=" + liTpr + "&sortBy=DD" },
        { name: "Indeed India (Hyd · Date)", url: "https://in.indeed.com/jobs?q=" + qPlus + "&l=Hyderabad%2C+Telangana&fromage=" + days + "&sort=date" },
        { name: "Foundit (Hyd · Fresh)", url: "https://www.foundit.in/srp/results?query=" + qPlus + "&locations=Hyderabad&jobFreshness=" + days + "&sort=2" },
        { name: "EY Careers (Hyd)", url: "https://careers.ey.com/ey/search/?q=" + qPlus + "&locationsearch=Hyderabad&sortColumn=referencedate&sortDirection=desc" },
        { name: "Deloitte USI", url: "https://usijobs.deloitte.com/en_US/careersUSI/SearchJobs/" + encodeURIComponent(role.query) }
      ];
    }
    return [
      { name: "LinkedIn (India Remote)", url: "https://www.linkedin.com/jobs/search/?keywords=" + q + "&location=India&f_WT=2&f_TPR=" + liTpr + "&sortBy=DD" },
      { name: "LinkedIn (Worldwide Remote)", url: "https://www.linkedin.com/jobs/search/?keywords=" + q + "&geoId=92000000&f_WT=2&f_TPR=" + liTpr + "&sortBy=DD" },
      { name: "Naukri (WFH · 10+ yrs)", url: "https://www.naukri.com/" + role.naukriSlug + "-jobs?wfhType=2&jobAge=" + days + "&experience=10" },
      { name: "Foundit (Remote)", url: "https://www.foundit.in/srp/results?query=" + qPlus + "&workFromHome=true&jobFreshness=" + days + "&sort=2" },
      { name: "Indeed India (Remote)", url: "https://in.indeed.com/jobs?q=" + qPlus + "&l=India&sc=0kf%3Aattr%28DSQF7%29%3B&fromage=" + days + "&sort=date" },
      { name: "SAPSecurity.in (Remote)", url: "https://www.sapsecurity.in/careers" }
    ];
  }

  /* ---------- Data loaders ---------- */
  var freshCache = null;
  var holidaysCache = [];
  function loadFresh() {
    if (freshCache) return Promise.resolve(freshCache);
    return fetch("data/jobs.json?v=" + Date.now()).then(function (r) { return r.json(); }).then(function (d) { freshCache = d; return d; });
  }
  function loadHolidays() {
    if (holidaysCache.length) return Promise.resolve(holidaysCache);
    return fetch("data/india-holidays.json").then(function (r) { return r.json(); }).then(function (d) { holidaysCache = d.dates || []; return holidaysCache; }).catch(function () { return []; });
  }

  /* ---------- IST Working-Day Calculator ---------- */
  function addWorkingDays(startStr, n, hols) {
    var set = {};
    (hols || []).forEach(function (d) { set[d] = true; });
    var parts = startStr.split("-").map(Number);
    var d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    var added = 0;
    while (added < n) {
      d.setUTCDate(d.getUTCDate() + 1);
      var wd = d.getUTCDay();
      var iso = d.toISOString().slice(0, 10);
      if (wd !== 0 && wd !== 6 && !set[iso]) added++;
    }
    return d.toISOString().slice(0, 10);
  }
  function fmtDateNice(iso) {
    var p = iso.split("-").map(Number);
    var d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  }
  function makeIcs(title, isoDate, hhmmIst) {
    // Convert IST (UTC+05:30) to UTC for clean universal .ics
    var p = isoDate.split("-").map(Number);
    var h = Number(hhmmIst.slice(0, 2)), m = Number(hhmmIst.slice(3, 5));
    var start = new Date(Date.UTC(p[0], p[1] - 1, p[2], h - 5, m - 30));
    var end = new Date(start.getTime() + 30 * 60000);
    var fmt = function (dt) { return dt.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z"; };
    return [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Bhaskar SAP Job Hub//EN",
      "BEGIN:VEVENT",
      "DTSTART:" + fmt(start), "DTEND:" + fmt(end),
      "SUMMARY:" + title,
      "DESCRIPTION:Send outreach message via LinkedIn / Email (08:30-09:00 IST window).",
      "END:VEVENT", "END:VCALENDAR"
    ].join("\r\n");
  }
  function gcalUrl(title, isoDate) {
    var p = isoDate.split("-").map(Number);
    var start = new Date(Date.UTC(p[0], p[1] - 1, p[2], 3, 0)); // 08:30 IST = 03:00 UTC
    var end = new Date(Date.UTC(p[0], p[1] - 1, p[2], 3, 30));
    var fmt = function (dt) { return dt.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z"; };
    return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(title) + "&dates=" + fmt(start) + "/" + fmt(end) + "&details=" + encodeURIComponent("Send outreach message (08:30 IST window) from Bhaskar SAP Security & GRC Hub.");
  }

  /* ---------- Views ---------- */
  function viewToday() {
    var html = '' +
      '<section class="card hero">' +
        '<div class="eyebrow">Senior SAP Security &amp; GRC · 10.6 Years</div>' +
        '<h1>Hyderabad &amp; Remote Job Hub</h1>' +
        '<p class="muted">Built for <strong>Bhaskar</strong> — zero invented facts, browser-verified platform filters, and a daily keyless feed of live Hyderabad &amp; Remote SAP Security / GRC openings.</p>' +
        '<div class="link-row">' + A.candidate.pillars.map(function (p) { return '<span class="pill hyd">' + esc(p) + '</span>'; }).join("") + '</div>' +
      '</section>' +
      '<section class="card">' +
        '<h2>One-Tap Daily Search Launch</h2>' +
        '<p class="muted">Opens verified date-sorted searches (desktop opens tabs with a pop-up helper; mobile uses a guided 1-tap stepper).</p>' +
        '<div class="row" style="gap:10px;flex-wrap:wrap;margin-top:10px">' +
          '<button class="btn primary" id="openHydAll">Open All Hyderabad (8 links) ↗</button>' +
          '<button class="btn" id="openRemAll">Open All Remote · India + Global (7 links) ↗</button>' +
          '<a class="btn" href="#/fresh">Jump to Fresh Jobs →</a>' +
        '</div>' +
      '</section>' +
      '<section class="card">' +
        '<h2>Daily Execution Ritual (IST)</h2>' +
        '<div class="stack">' +
          A.dailyRitual.map(function (r) {
            return '<div class="kv"><div class="k">' + esc(r.time) + '</div><div class="v">' + esc(r.title) + '</div><div class="muted" style="margin-top:4px;font-size:13px">' + esc(r.detail) + '</div></div>';
          }).join("") +
        '</div>' +
      '</section>';
    $("#view").innerHTML = html;
    $("#openHydAll").addEventListener("click", function () { launchOpenAll("Hyderabad SAP Security & GRC", A.openAllSets.hyderabad); });
    $("#openRemAll").addEventListener("click", function () { launchOpenAll("Remote SAP Security & GRC", A.openAllSets.remote); });
  }

  function viewFresh() {
    $("#view").innerHTML = '<section class="card"><h1>Fresh Jobs</h1><p class="muted">Loading live keyless feed…</p></section>';
    loadFresh().then(function (data) {
      var locFilter = "all", trackFilter = "all", q = "";
      var tracks = [];
      (data.jobs || []).forEach(function (j) { if (j.track && tracks.indexOf(j.track) === -1) tracks.push(j.track); });
      tracks.sort();

      function render() {
        var list = (data.jobs || []).filter(function (j) {
          if (locFilter !== "all" && j.location_bucket !== locFilter) return false;
          if (trackFilter !== "all" && j.track !== trackFilter) return false;
          if (q) {
            var hay = (j.title + " " + j.company + " " + j.location + " " + j.track + " " + j.source).toLowerCase();
            if (hay.indexOf(q.toLowerCase()) === -1) return false;
          }
          return true;
        });

        var c = data.counts || {};
        var html = '' +
          '<section class="card">' +
            '<div class="eyebrow">Keyless Auto-Refreshed Daily at 06:15 IST</div>' +
            '<h1>Fresh SAP Security &amp; GRC Jobs</h1>' +
            '<p class="muted">Last updated: <strong>' + esc(data.updated_ist || data.updated_utc) + '</strong> · Showing <strong>' + list.length + '</strong> of ' + (data.total || 0) + ' verified live roles.</p>' +
            '<div class="kv-grid">' +
              '<div class="kv"><div class="k">Hyderabad</div><div class="v">' + (c.hyderabad || 0) + ' roles</div></div>' +
              '<div class="kv"><div class="k">Remote (India)</div><div class="v">' + (c.remote_india || 0) + ' roles</div></div>' +
              '<div class="kv"><div class="k">Remote (Global)</div><div class="v">' + (c.remote_global || 0) + ' roles</div></div>' +
            '</div>' +
            '<div class="seg-bar" id="locBar">' +
              '<button class="seg' + (locFilter === "all" ? " on" : "") + '" data-loc="all">All (' + (data.total || 0) + ')</button>' +
              '<button class="seg' + (locFilter === "hyderabad" ? " on" : "") + '" data-loc="hyderabad">Hyderabad (' + (c.hyderabad || 0) + ')</button>' +
              '<button class="seg' + (locFilter === "remote-india" ? " on" : "") + '" data-loc="remote-india">Remote India (' + (c.remote_india || 0) + ')</button>' +
              '<button class="seg' + (locFilter === "remote-global" ? " on" : "") + '" data-loc="remote-global">Global Remote (' + (c.remote_global || 0) + ')</button>' +
            '</div>' +
            '<div class="row" style="gap:8px;flex-wrap:wrap">' +
              '<input type="search" id="freshQ" placeholder="Search title, company, GRC, S/4HANA…" value="' + esc(q) + '" style="flex:1;min-width:200px;padding:9px 12px;border-radius:10px;border:1px solid var(--line-2);background:var(--surface);color:var(--text)">' +
              '<select id="freshTrack" style="padding:9px 12px;border-radius:10px;border:1px solid var(--line-2);background:var(--surface);color:var(--text)">' +
                '<option value="all">All Tracks</option>' +
                tracks.map(function (t) { return '<option value="' + esc(t) + '"' + (trackFilter === t ? " selected" : "") + '>' + esc(t) + '</option>'; }).join("") +
              '</select>' +
            '</div>' +
            '<div class="link-row" style="margin-top:10px">' +
              (data.sources || []).map(function (s) {
                return '<span class="pill" style="font-size:11.5px">' + esc(s.name) + ': ' + (s.status === "ok" ? s.count : "err") + '</span>';
              }).join("") +
            '</div>' +
          '</section>';

        if (list.length === 0) {
          html += '<section class="card"><p class="muted">No roles match this filter right now. Clear filters or jump to <a href="#/roles">Roles &amp; links</a> for live Naukri, LinkedIn, Indeed &amp; Foundit searches.</p></section>';
        } else {
          html += '<div class="stack">' + list.map(function (j) {
            var bClass = j.location_bucket === "hyderabad" ? "hyd" : (j.location_bucket === "remote-india" ? "remin" : "remgl");
            var ageTxt = j.age_days != null ? (j.age_days === 0 ? "Today" : j.age_days + "d ago") : "Active rolling";
            return '<article class="job-card">' +
              '<div class="job-top">' +
                '<div><div class="job-title">' + esc(j.title) + '</div><div class="muted" style="font-size:13px;margin-top:2px"><strong>' + esc(j.company) + '</strong> · ' + esc(j.location) + '</div></div>' +
                '<a class="btn primary" href="' + esc(j.url) + '" target="_blank" rel="noopener">Apply ↗</a>' +
              '</div>' +
              '<div class="job-meta">' +
                '<span class="pill ' + bClass + '">' + esc(j.location_bucket.replace("-", " ")) + '</span>' +
                '<span class="pill">' + esc(j.track) + '</span>' +
                '<span class="pill">' + esc(ageTxt) + '</span>' +
                '<span class="pill">' + esc(j.source) + '</span>' +
                (j.work_type ? '<span class="pill">' + esc(j.work_type) + '</span>' : '') +
              '</div>' +
            '</article>';
          }).join("") + '</div>';
        }

        $("#view").innerHTML = html;
        $$("#locBar .seg").forEach(function (btn) {
          btn.addEventListener("click", function () { locFilter = btn.getAttribute("data-loc"); render(); });
        });
        $("#freshTrack").addEventListener("change", function (e) { trackFilter = e.target.value; render(); });
        $("#freshQ").addEventListener("input", function (e) { q = e.target.value; render(); $("#freshQ").focus(); });
      }
      render();
    }).catch(function () {
      $("#view").innerHTML = '<section class="card"><h1>Fresh Jobs</h1><p class="muted">Could not load data/jobs.json. Use <a href="#/roles">Roles &amp; links</a> for live searches.</p></section>';
    });
  }

  function viewRoles() {
    var scope = store.get("rolesScope", "hyderabad");
    var days = store.get("rolesDays", 3);

    function render() {
      store.set("rolesScope", scope);
      store.set("rolesDays", days);
      var primary = A.roles.filter(function (r) { return r.tier === "primary"; });
      var adjacent = A.roles.filter(function (r) { return r.tier === "adjacent"; });

      function roleCard(r) {
        var links = buildRoleLinks(r, scope, days);
        return '<article class="card">' +
          '<div class="job-top"><div><h3 style="margin:0">' + esc(r.title) + '</h3><p class="muted" style="margin:4px 0 0;font-size:13px">' + esc(r.fit) + '</p></div></div>' +
          '<div class="link-row" style="margin-top:8px">' + r.keywords.map(function (k) { return '<span class="pill" style="font-size:11.5px">' + esc(k) + '</span>'; }).join("") + '</div>' +
          '<div class="link-row">' + links.map(function (l) {
            return '<a class="link-chip" href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.name) + ' ↗</a>';
          }).join("") + '</div>' +
        '</article>';
      }

      $("#view").innerHTML = '' +
        '<section class="card">' +
          '<div class="eyebrow">Browser-Verified Date-Sorted Hot Links</div>' +
          '<h1>Roles &amp; Live Search Links</h1>' +
          '<p class="muted">Every link applies real location and recency filters (Naukri <code>jobAge</code> + <code>experience=10</code>, LinkedIn <code>f_TPR</code> + <code>sortBy=DD</code>, Indeed <code>fromage</code> + <code>sort=date</code>, Foundit <code>jobFreshness</code>).</p>' +
          '<div class="seg-bar" id="scopeBar">' +
            '<button class="seg' + (scope === "hyderabad" ? " on" : "") + '" data-scope="hyderabad">Hyderabad (Onsite / Hybrid)</button>' +
            '<button class="seg' + (scope === "remote" ? " on" : "") + '" data-scope="remote">Remote (India + Global)</button>' +
          '</div>' +
          '<div class="seg-bar" id="daysBar">' +
            '<button class="seg' + (days === 1 ? " on" : "") + '" data-days="1">Last 24 hours</button>' +
            '<button class="seg' + (days === 3 ? " on" : "") + '" data-days="3">Last 3 days</button>' +
            '<button class="seg' + (days === 7 ? " on" : "") + '" data-days="7">Last 7 days</button>' +
          '</div>' +
        '</section>' +
        '<h2 style="margin:14px 4px 8px">Primary Target Roles (6)</h2>' +
        '<div class="stack">' + primary.map(roleCard).join("") + '</div>' +
        '<h2 style="margin:20px 4px 8px">Adjacent &amp; Transferable Roles (5)</h2>' +
        '<div class="stack">' + adjacent.map(roleCard).join("") + '</div>';

      $$("#scopeBar .seg").forEach(function (b) { b.addEventListener("click", function () { scope = b.getAttribute("data-scope"); render(); }); });
      $$("#daysBar .seg").forEach(function (b) { b.addEventListener("click", function () { days = Number(b.getAttribute("data-days")); render(); }); });
    }
    render();
  }

  function viewProcess() {
    $("#view").innerHTML = '' +
      '<section class="card">' +
        '<div class="eyebrow">9-Stage Senior SAP Security &amp; GRC Playbook</div>' +
        '<h1>Application Process</h1>' +
        '<p class="muted">Designed for 10.6-year Hyderabad GCC, Big 4, SI, and Global Remote hiring cycles — high precision, zero sloppy mass-applying.</p>' +
      '</section>' +
      '<div class="stack">' +
        A.process.map(function (p) {
          return '<article class="card">' +
            '<div class="eyebrow">Step ' + p.step + ' · ' + esc(p.when) + '</div>' +
            '<h3 style="margin:4px 0 6px">' + esc(p.title) + '</h3>' +
            '<p class="muted" style="margin:0">' + esc(p.detail) + '</p>' +
          '</article>';
        }).join("") +
      '</div>';
  }

  function viewPrompts() {
    $("#view").innerHTML = '' +
      '<section class="card">' +
        '<div class="eyebrow">Copy-Ready Prompts + AI Hygiene</div>' +
        '<h1>Prompts Library</h1>' +
        '<p class="muted">Includes Hemanth’s exact verbatim Notion Master Tailor Prompt, a Bhaskar-personalised version (with <code>⟦CHANGED⟧</code> tags), and stage-specific prompts.</p>' +
        '<div class="kv" style="margin-top:10px"><div class="k">Mandatory AI Hygiene Rules</div><ul style="margin:6px 0 0;padding-left:18px;font-size:13px">' +
          A.aiHygiene.map(function (h) { return '<li style="margin-bottom:4px">' + esc(h) + '</li>'; }).join("") +
        '</ul></div>' +
      '</section>' +
      '<div class="stack">' +
        A.prompts.map(function (pr, i) {
          return '<article class="card">' +
            '<div class="job-top">' +
              '<div><div class="eyebrow">' + esc(pr.badge) + '</div><h3 style="margin:2px 0 4px">' + esc(pr.stage) + '</h3><p class="muted" style="margin:0 0 8px;font-size:13px">' + esc(pr.note) + '</p></div>' +
              '<button class="btn primary copy-pr" data-idx="' + i + '">Copy prompt</button>' +
            '</div>' +
            '<pre class="prompt-box">' + esc(pr.text) + '</pre>' +
          '</article>';
        }).join("") +
      '</div>';
    $$(".copy-pr").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var pr = A.prompts[Number(btn.getAttribute("data-idx"))];
        copyText(pr.text, pr.stage);
      });
    });
  }

  function viewOutreach() {
    var todayIso = new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10);
    $("#view").innerHTML = '' +
      '<section class="card">' +
        '<div class="eyebrow">IST Working-Day Timing Calculator</div>' +
        '<h1>Outreach Strategy &amp; Timing</h1>' +
        '<p class="muted">Apply today, message the recruiter/hiring manager on the <strong>next Indian working day at 08:30–09:00 IST</strong> (skips weekends &amp; Indian/Telangana holidays), follow up at +7 working days, close the loop at +14.</p>' +
        '<div class="row" style="gap:10px;flex-wrap:wrap;margin-top:10px;align-items:flex-end">' +
          '<label style="font-size:13px;font-weight:600">Applied date:<br><input type="date" id="calcDate" value="' + todayIso + '" style="margin-top:4px;padding:8px 10px;border-radius:8px;border:1px solid var(--line-2);background:var(--surface);color:var(--text)"></label>' +
          '<label style="font-size:13px;font-weight:600;flex:1;min-width:180px">Company &amp; Role (for calendar):<br><input type="text" id="calcLabel" value="Deloitte USI — Senior SAP Security & GRC" style="margin-top:4px;width:100%;padding:8px 10px;border-radius:8px;border:1px solid var(--line-2);background:var(--surface);color:var(--text)"></label>' +
        '</div>' +
        '<div id="calcOut" class="kv-grid" style="margin-top:12px"></div>' +
        '<div class="row" id="calcBtns" style="gap:8px;flex-wrap:wrap;margin-top:6px"></div>' +
      '</section>' +
      '<h2 style="margin:14px 4px 8px">Channel Playbooks</h2>' +
      '<div class="stack">' +
        A.outreach.strategies.map(function (s) {
          return '<article class="card"><h3 style="margin:0 0 6px">' + esc(s.title) + '</h3><p style="margin:0 0 6px;font-size:13.5px"><strong>Cadence:</strong> ' + esc(s.cadence) + '</p><p class="muted" style="margin:0;font-size:13px"><strong>Why it works:</strong> ' + esc(s.tip) + '</p></article>';
        }).join("") +
      '</div>' +
      '<h2 style="margin:18px 4px 8px">Copy-Ready Templates</h2>' +
      '<div class="stack">' +
        A.outreach.templates.map(function (t, i) {
          return '<article class="card"><div class="job-top"><h3 style="margin:0">' + esc(t.name) + '</h3><button class="btn primary copy-tpl" data-idx="' + i + '">Copy</button></div><pre class="prompt-box" style="margin-top:8px">' + esc(t.text) + '</pre></article>';
        }).join("") +
      '</div>';

    loadHolidays().then(function (hols) {
      function recalc() {
        var base = $("#calcDate").value || todayIso;
        var label = $("#calcLabel").value || "SAP Security & GRC Outreach";
        var d1 = addWorkingDays(base, 1, hols);
        var d7 = addWorkingDays(base, 7, hols);
        var d14 = addWorkingDays(base, 14, hols);
        $("#calcOut").innerHTML = '' +
          '<div class="kv"><div class="k">1st Outreach (+1 WD)</div><div class="v">' + fmtDateNice(d1) + '</div><div class="muted" style="font-size:12px">08:30–09:00 IST</div></div>' +
          '<div class="kv"><div class="k">Follow-up (+7 WD)</div><div class="v">' + fmtDateNice(d7) + '</div><div class="muted" style="font-size:12px">08:30 IST</div></div>' +
          '<div class="kv"><div class="k">Close-the-loop (+14 WD)</div><div class="v">' + fmtDateNice(d14) + '</div><div class="muted" style="font-size:12px">08:30 IST</div></div>';
        $("#calcBtns").innerHTML = '' +
          '<a class="btn primary" href="' + gcalUrl("Outreach: " + label, d1) + '" target="_blank" rel="noopener">Add +1 WD to Google Calendar ↗</a>' +
          '<button class="btn" id="dlIcs">Download .ics reminder</button>';
        $("#dlIcs").addEventListener("click", function () {
          var blob = new Blob([makeIcs("Outreach: " + label, d1, "08:30")], { type: "text/calendar;charset=utf-8" });
          var a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = "bhaskar-outreach-" + d1 + ".ics";
          a.click();
          toast("Downloaded .ics for " + d1);
        });
      }
      $("#calcDate").addEventListener("change", recalc);
      $("#calcLabel").addEventListener("input", recalc);
      recalc();
    });

    $$(".copy-tpl").forEach(function (b) {
      b.addEventListener("click", function () {
        var t = A.outreach.templates[Number(b.getAttribute("data-idx"))];
        copyText(t.text, t.name);
      });
    });
  }

  function viewTracker() {
    var rows = store.get("trackerRows", []);
    function render() {
      $("#view").innerHTML = '' +
        '<section class="card">' +
          '<div class="eyebrow">Excel · Google Sheets · Notion · In-Browser</div>' +
          '<h1>Application Tracker</h1>' +
          '<p class="muted">Pre-built with Hyderabad &amp; Remote SAP columns: Employer Type (GCC/Big 4/SI), Work Mode, CTC Range, Notice Period, Recruiter, and IST Outreach Dates.</p>' +
          '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">' +
            '<a class="btn primary" href="downloads/bhaskar-job-tracker.xlsx" download>Download Excel (.xlsx)</a>' +
            '<a class="btn" href="downloads/bhaskar-job-tracker.csv" download>Download CSV (Google Sheets)</a>' +
            '<a class="btn" href="downloads/bhaskar-job-tracker-notion-import.csv" download>Download Notion Import CSV</a>' +
          '</div>' +
        '</section>' +
        '<section class="card">' +
          '<h2>Quick In-Browser Tracker (Local to this device)</h2>' +
          '<form id="trkForm" class="row" style="gap:8px;flex-wrap:wrap;margin:10px 0">' +
            '<input required id="tCo" placeholder="Company (e.g. Deloitte USI)" style="flex:1;min-width:150px;padding:8px 10px;border-radius:8px;border:1px solid var(--line-2);background:var(--surface);color:var(--text)">' +
            '<input required id="tRole" placeholder="Role Title" style="flex:1;min-width:170px;padding:8px 10px;border-radius:8px;border:1px solid var(--line-2);background:var(--surface);color:var(--text)">' +
            '<select id="tMode" style="padding:8px 10px;border-radius:8px;border:1px solid var(--line-2);background:var(--surface);color:var(--text)"><option>Hyderabad Hybrid</option><option>Hyderabad Onsite</option><option>Remote India</option><option>Remote Global</option></select>' +
            '<select id="tStage" style="padding:8px 10px;border-radius:8px;border:1px solid var(--line-2);background:var(--surface);color:var(--text)"><option>Applied</option><option>Outreach Sent</option><option>Recruiter Screen</option><option>Tech Round</option><option>Manager Round</option><option>Offer</option><option>Closed</option></select>' +
            '<button class="btn primary" type="submit">Add</button>' +
          '</form>' +
          (rows.length === 0 ? '<p class="muted" style="font-size:13px">No rows added yet — add your first application above or download the Excel/Notion templates.</p>' :
            '<div class="table-wrap"><table class="clean"><thead><tr><th>Date</th><th>Company</th><th>Role</th><th>Work Mode</th><th>Stage</th><th></th></tr></thead><tbody>' +
            rows.map(function (r, i) {
              return '<tr><td>' + esc(r.date) + '</td><td><strong>' + esc(r.co) + '</strong></td><td>' + esc(r.role) + '</td><td>' + esc(r.mode) + '</td><td>' + esc(r.stage) + '</td><td><button class="btn del-row" data-i="' + i + '" style="padding:4px 8px;font-size:12px">✕</button></td></tr>';
            }).join("") +
            '</tbody></table></div>') +
        '</section>';

      $("#trkForm").addEventListener("submit", function (e) {
        e.preventDefault();
        rows.unshift({
          date: new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10),
          co: $("#tCo").value.trim(),
          role: $("#tRole").value.trim(),
          mode: $("#tMode").value,
          stage: $("#tStage").value
        });
        store.set("trackerRows", rows);
        toast("Added to local tracker");
        render();
      });
      $$(".del-row").forEach(function (b) {
        b.addEventListener("click", function () {
          rows.splice(Number(b.getAttribute("data-i")), 1);
          store.set("trackerRows", rows);
          render();
        });
      });
    }
    render();
  }

  function viewCv() {
    var cv = A.cvBlueprint;
    $("#view").innerHTML = '' +
      '<section class="card">' +
        '<div class="eyebrow">Ready-to-Slot Blueprint · Zero Invented Facts</div>' +
        '<h1>CV Blueprint (10.6 Yrs Senior SAP Security &amp; GRC)</h1>' +
        '<div class="kv" style="border-left:4px solid var(--warn);margin-top:10px"><div class="k">CV Upload Status</div><div style="font-size:13.5px;margin-top:4px">' + esc(cv.statusBanner) + '</div></div>' +
      '</section>' +
      '<section class="card">' +
        '<h2>Recommended 2-Page CV Architecture</h2>' +
        '<div class="stack">' + cv.architecture.map(function (a) {
          return '<div class="kv"><div class="k">' + esc(a.section) + '</div><div style="font-size:13.5px;margin-top:4px">' + esc(a.spec) + '</div></div>';
        }).join("") + '</div>' +
      '</section>' +
      '<section class="card">' +
        '<h2>ATS Keyword Matrix (5 Confirmed Core Pillars)</h2>' +
        '<div class="table-wrap"><table class="clean"><thead><tr><th>Core Pillar</th><th>High-Signal ATS Keywords</th></tr></thead><tbody>' +
          cv.atsMatrix.map(function (m) { return '<tr><td><strong>' + esc(m.pillar) + '</strong></td><td>' + esc(m.keywords) + '</td></tr>'; }).join("") +
        '</tbody></table></div>' +
      '</section>' +
      '<section class="card">' +
        '<h2>Drop-In Checklist (When Bhaskar Shares His CV)</h2>' +
        '<ul style="margin:6px 0 0;padding-left:18px;font-size:13.5px">' +
          cv.dropInChecklist.map(function (c) { return '<li style="margin-bottom:6px">' + esc(c) + '</li>'; }).join("") +
        '</ul>' +
      '</section>';
  }

  function viewLinkedin() {
    var ln = A.linkedinNaukri;
    $("#view").innerHTML = '' +
      '<section class="card">' +
        '<div class="eyebrow">Hyderabad + Global Remote Visibility</div>' +
        '<h1>LinkedIn &amp; Naukri Playbook</h1>' +
        '<p class="muted">For Hyderabad SAP Security &amp; GRC roles, <strong>Naukri.com</strong> drives 60%+ of inbound recruiter calls while <strong>LinkedIn</strong> drives GCC, Big 4, and Global Remote opportunities. Optimise both.</p>' +
      '</section>' +
      '<section class="card">' +
        '<div class="job-top"><h2 style="margin:0">Naukri.com Optimisation (Hyderabad Critical)</h2><button class="btn primary" id="copyNaukriHead">Copy Headline</button></div>' +
        '<div class="stack" style="margin-top:10px">' + ln.naukriTricks.map(function (t) {
          return '<div class="kv"><div class="k">' + esc(t.title) + '</div><div style="font-size:13.5px;margin-top:4px">' + esc(t.detail) + '</div></div>';
        }).join("") + '</div>' +
      '</section>' +
      '<section class="card">' +
        '<div class="job-top"><h2 style="margin:0">LinkedIn Optimisation (GCCs &amp; Global Remote)</h2><button class="btn primary" id="copyLiHead">Copy Headline</button></div>' +
        '<div class="stack" style="margin-top:10px">' + ln.linkedinPlaybook.map(function (t) {
          return '<div class="kv"><div class="k">' + esc(t.title) + '</div><div style="font-size:13.5px;margin-top:4px">' + esc(t.detail) + '</div></div>';
        }).join("") + '</div>' +
      '</section>';
    $("#copyNaukriHead").addEventListener("click", function () { copyText(ln.naukriTricks[1].detail, "Naukri Headline"); });
    $("#copyLiHead").addEventListener("click", function () { copyText(ln.linkedinPlaybook[0].detail, "LinkedIn Headline"); });
  }

  function viewToolkit() {
    var tk = A.toolkit;
    $("#view").innerHTML = '' +
      '<section class="card">' +
        '<span class="badge-flux">Flux Career Platform · Coming Soon</span>' +
        '<h1 style="margin-top:8px">Toolkit &amp; Market References</h1>' +
        '<p class="muted">' + esc(tk.fluxNote) + '</p>' +
      '</section>' +
      '<section class="card">' +
        '<h2>Verified Salary Benchmarks (Cited Public Sources · Dec 2026)</h2>' +
        '<div class="table-wrap"><table class="clean"><thead><tr><th>Band</th><th>Scope</th><th>Source</th></tr></thead><tbody>' +
          tk.salaryBenchmarks.map(function (s) {
            return '<tr><td><strong>' + esc(s.band) + '</strong></td><td>' + esc(s.scope) + '</td><td class="muted">' + esc(s.source) + '</td></tr>';
          }).join("") +
        '</tbody></table></div>' +
      '</section>' +
      '<section class="card">' +
        '<h2>SAP Security &amp; GRC Technical Prep Checklist</h2>' +
        '<ul style="margin:6px 0 0;padding-left:18px;font-size:13.5px">' +
          tk.techPrepChecklist.map(function (c) { return '<li style="margin-bottom:6px">' + esc(c) + '</li>'; }).join("") +
        '</ul>' +
      '</section>' +
      '<section class="card">' +
        '<h2>Official Communities &amp; Secondary Directories</h2>' +
        '<div class="stack">' + tk.directories.map(function (d) {
          return '<div class="kv"><div class="job-top"><div><div class="v">' + esc(d.name) + '</div><div class="muted" style="font-size:12.5px;margin-top:2px">' + esc(d.note) + '</div></div><a class="btn" href="' + esc(d.url) + '" target="_blank" rel="noopener">Open ↗</a></div></div>';
        }).join("") + '</div>' +
      '</section>';
  }

  var VIEWS = {
    today: viewToday, fresh: viewFresh, roles: viewRoles, process: viewProcess,
    prompts: viewPrompts, outreach: viewOutreach, tracker: viewTracker,
    cv: viewCv, linkedin: viewLinkedin, toolkit: viewToolkit
  };

  /* ---------- Navigation & Router ---------- */
  function buildNav() {
    $("#sidenav").innerHTML = A.nav.map(function (n) {
      return '<a href="#/' + n.id + '" data-tab="' + n.id + '">' + ico(n.id) + '<span>' + esc(n.label) + '</span></a>';
    }).join("");
    var mob = A.nav.filter(function (n) { return n.mobile; });
    $("#bnav").innerHTML = mob.map(function (n) {
      return '<a href="#/' + n.id + '" data-tab="' + n.id + '">' + ico(n.id) + '<span>' + esc(n.label) + '</span></a>';
    }).join("") + '<button id="moreBtn" type="button">' + ico("more") + '<span>More</span></button>';

    $("#moreBtn").addEventListener("click", function () {
      var extras = A.nav.filter(function (n) { return !n.mobile; });
      openSheet("All Sections", '<div class="stack">' + extras.map(function (n) {
        return '<a class="btn" href="#/' + n.id + '" data-close="1" style="justify-content:flex-start;gap:10px">' + ico(n.id) + '<span>' + esc(n.label) + '</span></a>';
      }).join("") + '</div>');
      $$('#sheetBody [data-close="1"]').forEach(function (a) { a.addEventListener("click", closeSheet); });
    });
  }

  function route() {
    var tab = (location.hash || "#/today").replace(/^#\/?/, "").split("?")[0] || "today";
    if (!VIEWS[tab]) tab = "today";
    var navItem = A.nav.filter(function (n) { return n.id === tab; })[0];
    $("#toptitle").textContent = navItem ? navItem.label : "Today";
    $$("[data-tab]").forEach(function (el) { el.classList.toggle("on", el.getAttribute("data-tab") === tab); });
    VIEWS[tab]();
    window.scrollTo(0, 0);
  }

  buildNav();
  window.addEventListener("hashchange", route);
  route();
})();
