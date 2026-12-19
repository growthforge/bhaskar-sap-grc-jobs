/* Bhaskar · Senior SAP Security & GRC — Mobile-App & Desktop Cockpit (v2) */
(function () {
  "use strict";
  var A = window.APP;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem("bhaskar.v2." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem("bhaskar.v2." + k, JSON.stringify(v)); } catch (e) {} }
  };
  var isMobile = function () { return window.matchMedia("(max-width: 1023px)").matches; };
  var todayIstIso = function () { return new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10); };

  /* ---------- SVG Icons ---------- */
  var ICONS = {
    today: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    fresh: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>',
    roles: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    prompts: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    more: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    process: '<path d="M9 5h11M9 12h11M9 19h11M4 5h.01M4 12h.01M4 19h.01"/>',
    outreach: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    tracker: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/>',
    cv: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/>',
    linkedin: '<rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z"/>',
    toolkit: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    back: '<path d="M15 18l-6-6 6-6"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'
  };
  var ico = function (k, sz) {
    var s = sz || 19;
    return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[k] || ICONS.roles) + "</svg>";
  };

  /* ---------- Toast & Clipboard ---------- */
  var toastTimer;
  function toast(msg) {
    var el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2400);
  }
  function copyText(text, label) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast("Copied " + (label || "to clipboard")); }, function () { fallbackCopy(text, label); });
    } else { fallbackCopy(text, label); }
  }
  function fallbackCopy(text, label) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); toast("Copied " + (label || "to clipboard")); } catch (e) { toast("Copy failed — select manually"); }
    document.body.removeChild(ta);
  }

  /* ---------- Theme ---------- */
  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    store.set("theme", t);
    var btn = $("#themeBtn");
    if (btn) btn.innerHTML = ico(t === "dark" ? "sun" : "moon", 19);
  }
  applyTheme(store.get("theme", "light"));
  $("#themeBtn").addEventListener("click", function () {
    applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
  });

  /* ---------- Bottom Sheet ---------- */
  function openSheet(title, html) {
    $("#sheetTitle").textContent = title;
    $("#sheetBody").innerHTML = html;
    $("#sheetBg").hidden = false;
    $("#sheet").hidden = false;
    document.body.style.overflow = "hidden";
  }
  function closeSheet() {
    $("#sheetBg").hidden = true;
    $("#sheet").hidden = true;
    document.body.style.overflow = "";
  }
  $("#sheetBg").addEventListener("click", closeSheet);
  $("#sheetClose").addEventListener("click", closeSheet);

  /* ---------- Open All Stepper / Pop-up Helper ---------- */
  function launchOpenAll(title, links) {
    if (isMobile()) {
      var idx = 0;
      function renderStep() {
        var cur = links[idx];
        var pct = Math.round(((idx + 1) / links.length) * 100);
        var html = '' +
          '<p class="muted" style="margin:0 0 10px;font-size:13.5px">Mobile browsers allow 1 tab per tap. Step cleanly through all ' + links.length + ' verified links:</p>' +
          '<div class="prog-wrap" style="margin:0 0 14px"><div class="prog-meta"><span>Link ' + (idx + 1) + ' of ' + links.length + '</span><span>' + pct + '%</span></div><div class="prog-track"><div class="prog-fill" style="width:' + pct + '%"></div></div></div>' +
          '<div class="info-item" style="margin-bottom:12px"><div class="info-k">Up Next</div><div class="info-v">' + esc(cur.label) + '</div></div>' +
          '<div class="btn-grid-2" style="margin-bottom:14px">' +
            '<a class="btn primary" href="' + esc(cur.url) + '" target="_blank" rel="noopener">Open Link ' + (idx + 1) + ' ↗</a>' +
            (idx + 1 < links.length ? '<button class="btn soft" id="stepNext" type="button">Next Link →</button>' : '<button class="btn ok" id="stepDone" type="button">All Done ✓</button>') +
          '</div>' +
          '<details class="acc"><summary>View all ' + links.length + ' links directly</summary><div class="stack">' +
            links.map(function (l, i) {
              return '<a class="link-btn" href="' + esc(l.url) + '" target="_blank" rel="noopener"><span>' + (i + 1) + '. ' + esc(l.label) + '</span><span>↗</span></a>';
            }).join("") +
          '</div></details>';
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
      var html = '<p class="muted" style="margin:0 0 12px;font-size:13.5px">Your browser blocked ' + blocked.length + ' of ' + links.length + ' pop-up tabs. Allow pop-ups for this site or open remaining tabs below:</p>' +
        '<div class="stack">' + blocked.map(function (l) {
          return '<a class="link-btn" href="' + esc(l.url) + '" target="_blank" rel="noopener"><span>' + esc(l.label) + '</span><span>↗</span></a>';
        }).join("") + '</div>';
      openSheet("Pop-up helper · " + title, html);
    }
  }

  /* ---------- Verified Hot-Link Builder ---------- */
  function buildRoleLinks(role, scope, days) {
    var q = encodeURIComponent('"' + role.query + '"');
    var qPlus = encodeURIComponent('"' + role.query + '"').replace(/%20/g, "+");
    var liTpr = days === 1 ? "r86400" : (days === 3 ? "r259200" : "r604800");
    if (scope === "hyderabad") {
      return [
        { name: "Naukri (Hyd · 10+ yrs)", url: "https://www.naukri.com/" + role.naukriSlug + "-jobs-in-hyderabad-secunderabad?jobAge=" + days + "&experience=10" },
        { name: "LinkedIn (Hyd · Date)", url: "https://www.linkedin.com/jobs/search/?keywords=" + q + "&location=Hyderabad%2C%20Telangana%2C%20India&f_TPR=" + liTpr + "&sortBy=DD" },
        { name: "Indeed India (Hyd)", url: "https://in.indeed.com/jobs?q=" + qPlus + "&l=Hyderabad%2C+Telangana&fromage=" + days + "&sort=date" },
        { name: "Foundit (Hyd · Fresh)", url: "https://www.foundit.in/srp/results?query=" + qPlus + "&locations=Hyderabad&jobFreshness=" + days + "&sort=2" },
        { name: "EY Careers (Hyd)", url: "https://careers.ey.com/ey/search/?q=" + qPlus + "&locationsearch=Hyderabad&sortColumn=referencedate&sortDirection=desc" },
        { name: "Deloitte USI", url: "https://usijobs.deloitte.com/en_US/careersUSI/SearchJobs/" + encodeURIComponent(role.query) }
      ];
    }
    return [
      { name: "LinkedIn (India Remote)", url: "https://www.linkedin.com/jobs/search/?keywords=" + q + "&location=India&f_WT=2&f_TPR=" + liTpr + "&sortBy=DD" },
      { name: "LinkedIn (Global Remote)", url: "https://www.linkedin.com/jobs/search/?keywords=" + q + "&geoId=92000000&f_WT=2&f_TPR=" + liTpr + "&sortBy=DD" },
      { name: "Naukri (WFH · 10+ yrs)", url: "https://www.naukri.com/" + role.naukriSlug + "-jobs?wfhType=2&jobAge=" + days + "&experience=10" },
      { name: "Foundit (Remote)", url: "https://www.foundit.in/srp/results?query=" + qPlus + "&workFromHome=true&jobFreshness=" + days + "&sort=2" },
      { name: "Indeed India (Remote)", url: "https://in.indeed.com/jobs?q=" + qPlus + "&l=India&sc=0kf%3Aattr%28DSQF7%29%3B&fromage=" + days + "&sort=date" },
      { name: "SAPSecurity.in (Remote)", url: "https://www.sapsecurity.in/careers" }
    ];
  }

  /* ---------- Async Data Loaders ---------- */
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

  /* ---------- Persisted Job States (Save / Applied) ---------- */
  function getJobState() { return store.get("jobState", { saved: {}, applied: {} }); }
  function toggleJobFlag(flag, url) {
    var st = getJobState();
    if (!st[flag]) st[flag] = {};
    if (st[flag][url]) { delete st[flag][url]; toast(flag === "saved" ? "Removed from Saved" : "Unmarked Applied"); }
    else { st[flag][url] = true; toast(flag === "saved" ? "Saved job ★" : "Marked as Applied ✓"); }
    store.set("jobState", st);
    return st;
  }

  /* ---------- IST Working-Day Outreach Helpers ---------- */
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
    var p = isoDate.split("-").map(Number);
    var h = Number(hhmmIst.slice(0, 2)), m = Number(hhmmIst.slice(3, 5));
    var start = new Date(Date.UTC(p[0], p[1] - 1, p[2], h - 5, m - 30));
    var end = new Date(start.getTime() + 30 * 60000);
    var fmt = function (dt) { return dt.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z"; };
    return [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Bhaskar SAP Job Hub//EN",
      "BEGIN:VEVENT", "DTSTART:" + fmt(start), "DTEND:" + fmt(end),
      "SUMMARY:" + title,
      "DESCRIPTION:Send recruiter / hiring manager outreach (08:30-09:00 IST window).",
      "END:VEVENT", "END:VCALENDAR"
    ].join("\r\n");
  }
  function gcalUrl(title, isoDate) {
    var p = isoDate.split("-").map(Number);
    var start = new Date(Date.UTC(p[0], p[1] - 1, p[2], 3, 0));
    var end = new Date(Date.UTC(p[0], p[1] - 1, p[2], 3, 30));
    var fmt = function (dt) { return dt.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z"; };
    return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(title) + "&dates=" + fmt(start) + "/" + fmt(end) + "&details=" + encodeURIComponent("Send outreach message (08:30 IST window) via Bhaskar SAP Security & GRC Hub.");
  }

  /* =========================================================
     VIEW 1: TODAY (Mobile-First Home Dashboard)
     ========================================================= */
  function viewToday() {
    var dayKey = "ritual." + todayIstIso();
    var doneMap = store.get(dayKey, {});

    function render(jobsData) {
      var totalSteps = A.dailyRitual.length;
      var doneCount = A.dailyRitual.filter(function (_, i) { return !!doneMap[i]; }).length;
      var pct = Math.round((doneCount / totalSteps) * 100);
      var c = (jobsData && jobsData.counts) || { hyderabad: "—", remote_india: "—", remote_global: "—" };
      var topJobs = (jobsData && jobsData.jobs || []).slice(0, 3);

      var html = '' +
        '<section class="hero-card">' +
          '<div class="eyebrow">Senior SAP Security &amp; GRC · 10.6 Years</div>' +
          '<h1>Hyderabad &amp; Remote Hub</h1>' +
          '<p>Built for <strong>Bhaskar</strong> — verified live openings, browser-tested hot links, and daily IST outreach workflows.</p>' +
          '<div class="hero-chips">' + A.candidate.pillars.map(function (p) { return '<span class="hero-chip">' + esc(p) + '</span>'; }).join("") + '</div>' +
        '</section>' +

        '<section class="stat-grid">' +
          '<a class="stat-tile" href="#/fresh?loc=hyderabad"><span class="stat-num">' + c.hyderabad + '</span><span class="stat-lbl">Hyderabad</span></a>' +
          '<a class="stat-tile" href="#/fresh?loc=remote-india"><span class="stat-num">' + c.remote_india + '</span><span class="stat-lbl">Remote India</span></a>' +
          '<a class="stat-tile" href="#/fresh?loc=remote-global"><span class="stat-num">' + c.remote_global + '</span><span class="stat-lbl">Global Remote</span></a>' +
        '</section>' +

        '<section class="card">' +
          '<div class="eyebrow">One-Tap Daily Search</div>' +
          '<h2>Launch Verified Hot Links</h2>' +
          '<p class="muted" style="margin:4px 0 12px;font-size:13.5px">Opens date-sorted 3d/7d boards with a guided 1-tap stepper on mobile.</p>' +
          '<div class="btn-grid-2">' +
            '<button class="btn primary full" id="openHydAll" type="button">Hyderabad Search (8 links) ↗</button>' +
            '<button class="btn soft full" id="openRemAll" type="button">Remote India &amp; Global (7) ↗</button>' +
          '</div>' +
        '</section>' +

        '<section class="card">' +
          '<div class="sec-head"><div><div class="eyebrow">Daily Ritual (IST)</div><h2>Today’s Checklist</h2></div><span class="badge hyd">' + doneCount + '/' + totalSteps + ' done</span></div>' +
          '<div class="prog-wrap"><div class="prog-track"><div class="prog-fill" style="width:' + pct + '%"></div></div></div>' +
          '<div class="stack" style="margin-top:12px">' +
            A.dailyRitual.map(function (r, i) {
              var on = !!doneMap[i];
              return '<div class="check-row' + (on ? " done" : "") + '" data-ridx="' + i + '" role="checkbox" aria-checked="' + on + '" tabindex="0">' +
                '<span class="check-box">' + (on ? "✓" : "") + '</span>' +
                '<div><div class="check-title">' + esc(r.time) + ' · ' + esc(r.title) + '</div><div class="check-desc">' + esc(r.detail) + '</div></div>' +
              '</div>';
            }).join("") +
          '</div>' +
        '</section>';

      if (topJobs.length) {
        html += '<section class="card">' +
          '<div class="sec-head" style="margin-bottom:10px"><div><div class="eyebrow">Auto-Refreshed 06:15 IST</div><h2>Top Fresh Matches</h2></div><a class="btn soft" href="#/fresh" style="min-height:38px;padding:6px 12px;font-size:12.5px">View all (' + jobsData.total + ') →</a></div>' +
          '<div class="stack">' + topJobs.map(function (j) {
            var bClass = j.location_bucket === "hyderabad" ? "hyd" : (j.location_bucket === "remote-india" ? "remin" : "remgl");
            return '<a class="link-btn" href="' + esc(j.url) + '" target="_blank" rel="noopener" style="align-items:flex-start;flex-direction:column;gap:5px;padding:12px">' +
              '<div style="font-weight:700;font-size:14px;color:var(--ink)">' + esc(j.title) + '</div>' +
              '<div class="badge-row"><span class="badge ' + bClass + '">' + esc(j.location_bucket.replace("-", " ")) + '</span><span class="badge">' + esc(j.company) + '</span><span class="badge">' + (j.age_days != null ? j.age_days + 'd ago' : 'Active') + '</span></div>' +
            '</a>';
          }).join("") + '</div>' +
        '</section>';
      }

      $("#view").innerHTML = html;
      $("#openHydAll").addEventListener("click", function () { launchOpenAll("Hyderabad Search", A.openAllSets.hyderabad); });
      $("#openRemAll").addEventListener("click", function () { launchOpenAll("Remote India & Global", A.openAllSets.remote); });
      $$("[data-ridx]").forEach(function (el) {
        var toggle = function () {
          var idx = el.getAttribute("data-ridx");
          doneMap[idx] = !doneMap[idx];
          store.set(dayKey, doneMap);
          render(jobsData);
        };
        el.addEventListener("click", toggle);
        el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
      });
    }

    render(freshCache);
    if (!freshCache) loadFresh().then(render).catch(function () {});
  }

  /* =========================================================
     VIEW 2: FRESH JOBS (Live Keyless Feed + Save/Applied)
     ========================================================= */
  function viewFresh(params) {
    $("#view").innerHTML = '<section class="card"><h1>Fresh Jobs</h1><p class="muted">Loading live Hyderabad &amp; Remote feed…</p></section>';
    loadFresh().then(function (data) {
      var locFilter = (params && params.get("loc")) || "all";
      var trackFilter = "all";
      var q = "";
      var tracks = [];
      (data.jobs || []).forEach(function (j) { if (j.track && tracks.indexOf(j.track) === -1) tracks.push(j.track); });
      tracks.sort();

      function render() {
        var jState = getJobState();
        var savedCount = Object.keys(jState.saved || {}).length;
        var appliedCount = Object.keys(jState.applied || {}).length;

        var list = (data.jobs || []).filter(function (j) {
          if (locFilter === "saved") return !!(jState.saved && jState.saved[j.url]);
          if (locFilter === "applied") return !!(jState.applied && jState.applied[j.url]);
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
            '<div class="eyebrow">Keyless Auto-Refresh · Daily 06:15 IST</div>' +
            '<h1>Fresh SAP Security &amp; GRC Jobs</h1>' +
            '<p class="muted" style="margin:4px 0 12px;font-size:13px">Updated <strong>' + esc(data.updated_ist || data.updated_utc) + '</strong> · Showing <strong>' + list.length + '</strong> of ' + (data.total || 0) + ' verified roles.</p>' +
            '<div class="chip-scroll" id="locBar">' +
              '<button class="fchip' + (locFilter === "all" ? " on" : "") + '" data-loc="all" type="button">All (' + (data.total || 0) + ')</button>' +
              '<button class="fchip' + (locFilter === "hyderabad" ? " on" : "") + '" data-loc="hyderabad" type="button">Hyderabad (' + (c.hyderabad || 0) + ')</button>' +
              '<button class="fchip' + (locFilter === "remote-india" ? " on" : "") + '" data-loc="remote-india" type="button">Remote India (' + (c.remote_india || 0) + ')</button>' +
              '<button class="fchip' + (locFilter === "remote-global" ? " on" : "") + '" data-loc="remote-global" type="button">Global Remote (' + (c.remote_global || 0) + ')</button>' +
              '<button class="fchip' + (locFilter === "saved" ? " on" : "") + '" data-loc="saved" type="button">Saved (' + savedCount + ')</button>' +
              '<button class="fchip' + (locFilter === "applied" ? " on" : "") + '" data-loc="applied" type="button">Applied (' + appliedCount + ')</button>' +
            '</div>' +
            '<div class="field-grid" style="margin-top:10px">' +
              '<input class="input" type="search" id="freshQ" placeholder="Search role, company, GRC, S/4HANA…" value="' + esc(q) + '">' +
              '<select class="select" id="freshTrack"><option value="all">All Role Tracks</option>' +
                tracks.map(function (t) { return '<option value="' + esc(t) + '"' + (trackFilter === t ? " selected" : "") + '>' + esc(t) + '</option>'; }).join("") +
              '</select>' +
            '</div>' +
            '<details class="acc" style="margin-top:10px"><summary><span>Feed source health (' + (data.sources || []).length + ' keyless sources)</span><span>▾</span></summary>' +
              '<div class="badge-row">' + (data.sources || []).map(function (s) {
                return '<span class="badge">' + esc(s.name) + ': ' + (s.status === "ok" ? s.count : "err") + '</span>';
              }).join("") + '</div>' +
            '</details>' +
          '</section>';

        if (list.length === 0) {
          html += '<section class="card"><p class="muted" style="margin:0">No roles match this filter. Clear filters or tap <a href="#/roles">Links</a> for live Naukri, LinkedIn, Indeed &amp; Foundit searches.</p></section>';
        } else {
          html += '<div class="stack">' + list.map(function (j) {
            var bClass = j.location_bucket === "hyderabad" ? "hyd" : (j.location_bucket === "remote-india" ? "remin" : "remgl");
            var ageTxt = j.age_days != null ? (j.age_days === 0 ? "Today" : j.age_days + "d ago") : "Active rolling";
            var isSaved = !!(jState.saved && jState.saved[j.url]);
            var isApplied = !!(jState.applied && jState.applied[j.url]);
            return '<article class="job-card">' +
              '<div><div class="job-title">' + esc(j.title) + '</div><div class="job-co"><strong>' + esc(j.company) + '</strong> · ' + esc(j.location) + '</div></div>' +
              '<div class="badge-row">' +
                '<span class="badge ' + bClass + '">' + esc(j.location_bucket.replace("-", " ")) + '</span>' +
                '<span class="badge">' + esc(j.track) + '</span>' +
                '<span class="badge">' + esc(ageTxt) + '</span>' +
                '<span class="badge">' + esc(j.source) + '</span>' +
              '</div>' +
              '<div class="job-actions">' +
                '<button class="btn' + (isSaved ? " soft" : "") + ' job-save" data-url="' + esc(j.url) + '" type="button">' + (isSaved ? "★ Saved" : "☆ Save") + '</button>' +
                '<button class="btn' + (isApplied ? " ok" : "") + ' job-app" data-url="' + esc(j.url) + '" type="button">' + (isApplied ? "✓ Applied" : "Mark Applied") + '</button>' +
                '<a class="btn primary apply-cta" href="' + esc(j.url) + '" target="_blank" rel="noopener">Apply ↗</a>' +
              '</div>' +
            '</article>';
          }).join("") + '</div>';
        }

        $("#view").innerHTML = html;
        $$("#locBar .fchip").forEach(function (btn) {
          btn.addEventListener("click", function () { locFilter = btn.getAttribute("data-loc"); render(); });
        });
        $("#freshTrack").addEventListener("change", function (e) { trackFilter = e.target.value; render(); });
        $("#freshQ").addEventListener("input", function (e) {
          q = e.target.value;
          var pos = e.target.selectionStart;
          render();
          var inp = $("#freshQ");
          if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
        });
        $$(".job-save").forEach(function (b) { b.addEventListener("click", function () { toggleJobFlag("saved", b.getAttribute("data-url")); render(); }); });
        $$(".job-app").forEach(function (b) { b.addEventListener("click", function () { toggleJobFlag("applied", b.getAttribute("data-url")); render(); }); });
      }
      render();
    }).catch(function () {
      $("#view").innerHTML = '<section class="card"><h1>Fresh Jobs</h1><p class="muted">Could not load live feed. Use <a href="#/roles">Links</a> for live board searches.</p></section>';
    });
  }

  /* =========================================================
     VIEW 3: ROLES & HOT LINKS
     ========================================================= */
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
          '<h3>' + esc(r.title) + '</h3>' +
          '<p class="muted" style="margin:4px 0 10px;font-size:13.5px">' + esc(r.fit) + '</p>' +
          '<div class="badge-row">' + r.keywords.map(function (k) { return '<span class="badge">' + esc(k) + '</span>'; }).join("") + '</div>' +
          '<div class="link-grid">' + links.map(function (l) {
            return '<a class="link-btn" href="' + esc(l.url) + '" target="_blank" rel="noopener"><span>' + esc(l.name) + '</span><span>↗</span></a>';
          }).join("") + '</div>' +
        '</article>';
      }

      $("#view").innerHTML = '' +
        '<section class="card">' +
          '<div class="eyebrow">Browser-Verified Date-Sorted Links</div>' +
          '<h1>Roles &amp; Hot Links</h1>' +
          '<p class="muted" style="margin:4px 0 12px;font-size:13.5px">Switch Hyderabad vs Remote and posting window — every platform link applies real location and recency filters.</p>' +
          '<div class="segmented" id="scopeBar">' +
            '<button class="' + (scope === "hyderabad" ? "on" : "") + '" data-scope="hyderabad" type="button">Hyderabad</button>' +
            '<button class="' + (scope === "remote" ? "on" : "") + '" data-scope="remote" type="button">Remote (IN + Global)</button>' +
          '</div>' +
          '<div class="chip-scroll" id="daysBar" style="margin-top:10px">' +
            '<button class="fchip' + (days === 1 ? " on" : "") + '" data-days="1" type="button">Last 24 hours</button>' +
            '<button class="fchip' + (days === 3 ? " on" : "") + '" data-days="3" type="button">Last 3 days</button>' +
            '<button class="fchip' + (days === 7 ? " on" : "") + '" data-days="7" type="button">Last 7 days</button>' +
          '</div>' +
          '<div style="margin-top:12px"><button class="btn primary full" id="rolesLaunchAll" type="button">Open All ' + (scope === "hyderabad" ? "Hyderabad (8)" : "Remote (7)") + ' Boards ↗</button></div>' +
        '</section>' +
        '<div class="sec-head"><h2>Primary Target Roles (6)</h2></div>' +
        '<div class="stack">' + primary.map(roleCard).join("") + '</div>' +
        '<div class="sec-head" style="margin-top:6px"><h2>Adjacent &amp; Transferable Roles (5)</h2></div>' +
        '<div class="stack">' + adjacent.map(roleCard).join("") + '</div>';

      $$("#scopeBar button").forEach(function (b) { b.addEventListener("click", function () { scope = b.getAttribute("data-scope"); render(); }); });
      $$("#daysBar .fchip").forEach(function (b) { b.addEventListener("click", function () { days = Number(b.getAttribute("data-days")); render(); }); });
      $("#rolesLaunchAll").addEventListener("click", function () {
        launchOpenAll(scope === "hyderabad" ? "Hyderabad Search" : "Remote India & Global", scope === "hyderabad" ? A.openAllSets.hyderabad : A.openAllSets.remote);
      });
    }
    render();
  }

  /* =========================================================
     VIEW 4: PROMPTS (Calm Expand/Collapse + One-Tap Copy)
     ========================================================= */
  function viewPrompts() {
    var expanded = {};
    function render() {
      $("#view").innerHTML = '' +
        '<section class="card">' +
          '<div class="eyebrow">Copy-Ready Prompts + AI Hygiene</div>' +
          '<h1>Prompts Library</h1>' +
          '<p class="muted" style="margin:4px 0 12px;font-size:13.5px">Includes Hemanth’s verbatim Notion Master Tailor Prompt, Bhaskar’s personalised version (<code>⟦CHANGED⟧</code> marked), and stage prompts.</p>' +
          '<details class="acc"><summary><span>Mandatory AI Hygiene Rules (4 rules)</span><span>▾</span></summary>' +
            '<div class="stack">' + A.aiHygiene.map(function (h, idx) {
              return '<div class="info-item"><div class="info-k">Rule ' + (idx + 1) + '</div><p class="info-p">' + esc(h) + '</p></div>';
            }).join("") + '</div>' +
          '</details>' +
        '</section>' +
        '<div class="stack">' +
          A.prompts.map(function (pr, i) {
            var isOpen = !!expanded[pr.id];
            return '<article class="card">' +
              '<div class="eyebrow">' + esc(pr.badge) + '</div>' +
              '<h3>' + esc(pr.stage) + '</h3>' +
              '<p class="muted" style="margin:4px 0 10px;font-size:13px">' + esc(pr.note) + '</p>' +
              '<div class="btn-grid-2">' +
                '<button class="btn primary copy-pr" data-idx="' + i + '" type="button">Copy Prompt</button>' +
                '<button class="btn toggle-pr" data-id="' + esc(pr.id) + '" type="button">' + (isOpen ? "Collapse ▲" : "Expand Full Prompt ▾") + '</button>' +
              '</div>' +
              '<pre class="prompt-pre' + (isOpen ? "" : " collapsed") + '">' + esc(pr.text) + '</pre>' +
            '</article>';
          }).join("") +
        '</div>';

      $$(".copy-pr").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var pr = A.prompts[Number(btn.getAttribute("data-idx"))];
          copyText(pr.text, pr.badge);
        });
      });
      $$(".toggle-pr").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-id");
          expanded[id] = !expanded[id];
          render();
        });
      });
    }
    render();
  }

  /* =========================================================
     VIEW 5: PROCESS (Interactive 9-Stage Checkable Stepper)
     ========================================================= */
  function viewProcess() {
    var done = store.get("processDone", {});
    function render() {
      var cnt = A.process.filter(function (p) { return !!done[p.step]; }).length;
      var pct = Math.round((cnt / A.process.length) * 100);
      $("#view").innerHTML = '' +
        '<section class="card">' +
          '<div class="eyebrow">9-Stage Application Playbook</div>' +
          '<h1>Senior SAP Security &amp; GRC Process</h1>' +
          '<p class="muted" style="margin:4px 0 8px;font-size:13.5px">Tap any stage to track your active application run from discovery to CTC negotiation.</p>' +
          '<div class="prog-wrap"><div class="prog-meta"><span>' + cnt + ' of ' + A.process.length + ' stages checked</span><span>' + pct + '%</span></div><div class="prog-track"><div class="prog-fill" style="width:' + pct + '%"></div></div></div>' +
        '</section>' +
        '<div class="stack">' +
          A.process.map(function (p) {
            var on = !!done[p.step];
            return '<div class="check-row' + (on ? " done" : "") + '" data-step="' + p.step + '" role="checkbox" aria-checked="' + on + '" tabindex="0">' +
              '<span class="check-box">' + (on ? "✓" : p.step) + '</span>' +
              '<div><div class="eyebrow" style="margin-bottom:2px">Step ' + p.step + ' · ' + esc(p.when) + '</div><div class="check-title">' + esc(p.title) + '</div><div class="check-desc">' + esc(p.detail) + '</div></div>' +
            '</div>';
          }).join("") +
        '</div>';
      $$("[data-step]").forEach(function (el) {
        var toggle = function () {
          var s = el.getAttribute("data-step");
          done[s] = !done[s];
          store.set("processDone", done);
          render();
        };
        el.addEventListener("click", toggle);
        el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
      });
    }
    render();
  }

  /* =========================================================
     VIEW 6: OUTREACH (IST Calculator + Collapsible Templates)
     ========================================================= */
  function viewOutreach() {
    var baseIso = todayIstIso();
    $("#view").innerHTML = '' +
      '<section class="card">' +
        '<div class="eyebrow">IST Working-Day Timing Calculator</div>' +
        '<h1>Outreach Strategy &amp; Timing</h1>' +
        '<p class="muted" style="margin:4px 0 12px;font-size:13.5px">Apply today, message the recruiter or hiring manager on the <strong>next Indian working day at 08:30–09:00 IST</strong> (skips weekends &amp; Telangana/National holidays).</p>' +
        '<div class="field-grid">' +
          '<div class="field"><label for="calcDate">Applied Date</label><input class="input" type="date" id="calcDate" value="' + baseIso + '"></div>' +
          '<div class="field"><label for="calcLabel">Company &amp; Role</label><input class="input" type="text" id="calcLabel" value="Deloitte USI — Senior SAP Security & GRC"></div>' +
        '</div>' +
        '<div id="calcOut" class="stack" style="margin-top:12px"></div>' +
        '<div id="calcBtns" class="btn-grid-2" style="margin-top:12px"></div>' +
      '</section>' +
      '<div class="sec-head"><h2>Channel Playbooks</h2></div>' +
      '<div class="stack">' +
        A.outreach.strategies.map(function (s) {
          return '<article class="card"><h3>' + esc(s.title) + '</h3>' +
            '<div class="info-item" style="margin-top:10px"><div class="info-k">Cadence</div><p class="info-p">' + esc(s.cadence) + '</p></div>' +
            '<div class="info-item" style="margin-top:8px"><div class="info-k">Why It Works</div><p class="info-p">' + esc(s.tip) + '</p></div>' +
          '</article>';
        }).join("") +
      '</div>' +
      '<div class="sec-head" style="margin-top:6px"><h2>Copy-Ready Templates</h2></div>' +
      '<div class="stack">' +
        A.outreach.templates.map(function (t, i) {
          return '<article class="card">' +
            '<h3>' + esc(t.name) + '</h3>' +
            '<div style="margin-top:10px"><button class="btn primary full copy-tpl" data-idx="' + i + '" type="button">Copy Template</button></div>' +
            '<details class="acc" style="margin-top:10px"><summary><span>Preview message text</span><span>▾</span></summary><pre class="prompt-pre" style="margin-top:4px">' + esc(t.text) + '</pre></details>' +
          '</article>';
        }).join("") +
      '</div>';

    loadHolidays().then(function (hols) {
      function recalc() {
        var base = $("#calcDate").value || baseIso;
        var label = $("#calcLabel").value || "SAP Security & GRC Outreach";
        var d1 = addWorkingDays(base, 1, hols);
        var d7 = addWorkingDays(base, 7, hols);
        var d14 = addWorkingDays(base, 14, hols);
        $("#calcOut").innerHTML = '' +
          '<div class="info-item"><div class="info-k">1st Outreach (+1 Working Day)</div><div class="info-v">' + fmtDateNice(d1) + ' · 08:30–09:00 IST</div></div>' +
          '<div class="info-item"><div class="info-k">Follow-up (+7 Working Days)</div><div class="info-v">' + fmtDateNice(d7) + ' · 08:30 IST</div></div>' +
          '<div class="info-item"><div class="info-k">Close-the-loop (+14 Working Days)</div><div class="info-v">' + fmtDateNice(d14) + ' · 08:30 IST</div></div>';
        $("#calcBtns").innerHTML = '' +
          '<a class="btn primary" href="' + gcalUrl("Outreach: " + label, d1) + '" target="_blank" rel="noopener">Add to Google Calendar ↗</a>' +
          '<button class="btn soft" id="dlIcs" type="button">Download .ics Reminder</button>';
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

  /* =========================================================
     VIEW 7: TRACKER (Downloads + Stacked Mobile Cards)
     ========================================================= */
  function viewTracker() {
    var rows = store.get("trackerRows", []);
    function render() {
      $("#view").innerHTML = '' +
        '<section class="card">' +
          '<div class="eyebrow">Excel · Google Sheets · Notion</div>' +
          '<h1>Application Tracker</h1>' +
          '<p class="muted" style="margin:4px 0 12px;font-size:13.5px">Pre-formatted with Hyderabad &amp; Remote SAP columns: GCC/Big 4/SI, Work Mode, CTC, Notice Period, Recruiter, and IST Outreach Dates.</p>' +
          '<div class="stack">' +
            '<a class="btn primary full" href="downloads/bhaskar-job-tracker.xlsx" download>Download Excel Workbook (.xlsx)</a>' +
            '<div class="btn-grid-2">' +
              '<a class="btn soft" href="downloads/bhaskar-job-tracker.csv" download>Google Sheets CSV</a>' +
              '<a class="btn" href="downloads/bhaskar-job-tracker-notion-import.csv" download>Notion Import CSV</a>' +
            '</div>' +
          '</div>' +
        '</section>' +
        '<section class="card">' +
          '<h2>Quick Device Tracker</h2>' +
          '<p class="muted" style="margin:4px 0 12px;font-size:13px">Log applications right from your phone (stored privately in this browser).</p>' +
          '<form id="trkForm" class="field-stack">' +
            '<div class="field-grid">' +
              '<input class="input" required id="tCo" placeholder="Company (e.g. Deloitte USI)">' +
              '<input class="input" required id="tRole" placeholder="Role Title">' +
            '</div>' +
            '<div class="field-grid">' +
              '<select class="select" id="tMode"><option>Hyderabad Hybrid</option><option>Hyderabad Onsite</option><option>Remote India</option><option>Remote Global</option></select>' +
              '<select class="select" id="tStage"><option>Applied</option><option>Outreach Sent</option><option>Recruiter Screen</option><option>Tech Round</option><option>Manager Round</option><option>Offer</option><option>Closed</option></select>' +
            '</div>' +
            '<button class="btn primary full" type="submit">+ Add Application</button>' +
          '</form>' +
        '</section>' +
        (rows.length === 0
          ? '<section class="card"><p class="muted" style="margin:0;font-size:13.5px">No applications logged on this device yet. Add one above or download the Excel/Notion templates.</p></section>'
          : '<div class="stack">' + rows.map(function (r, i) {
              return '<article class="card">' +
                '<div class="sec-head"><div><div class="eyebrow">' + esc(r.date) + ' · ' + esc(r.mode) + '</div><h3>' + esc(r.co) + '</h3><div class="muted" style="font-size:13.5px">' + esc(r.role) + '</div></div>' +
                '<button class="icon-btn sm del-row" data-i="' + i + '" type="button" aria-label="Delete">✕</button></div>' +
                '<div class="badge-row" style="margin-top:8px"><span class="badge hyd">' + esc(r.stage) + '</span></div>' +
              '</article>';
            }).join("") + '</div>');

      $("#trkForm").addEventListener("submit", function (e) {
        e.preventDefault();
        rows.unshift({
          date: todayIstIso(),
          co: $("#tCo").value.trim(),
          role: $("#tRole").value.trim(),
          mode: $("#tMode").value,
          stage: $("#tStage").value
        });
        store.set("trackerRows", rows);
        toast("Added to tracker ✓");
        render();
      });
      $$(".del-row").forEach(function (b) {
        b.addEventListener("click", function () {
          rows.splice(Number(b.getAttribute("data-i")), 1);
          store.set("trackerRows", rows);
          toast("Removed row");
          render();
        });
      });
    }
    render();
  }

  /* =========================================================
     VIEW 8: CV BLUEPRINT (Stacked Cards + Interactive ATS Matrix)
     ========================================================= */
  function viewCv() {
    var cv = A.cvBlueprint;
    var atsDone = store.get("atsDone", {});
    function render() {
      $("#view").innerHTML = '' +
        '<section class="card">' +
          '<div class="eyebrow">Ready-to-Slot Blueprint · Zero Invented Facts</div>' +
          '<h1>CV Blueprint (10.6 Yrs)</h1>' +
          '<div class="info-item warn" style="margin-top:12px"><div class="info-k">Awaiting Bhaskar’s CV</div><p class="info-p">' + esc(cv.statusBanner) + '</p></div>' +
        '</section>' +
        '<section class="card">' +
          '<h2 style="margin-bottom:10px">Recommended 2-Page Structure</h2>' +
          '<div class="stack">' + cv.architecture.map(function (a) {
            return '<div class="info-item"><div class="info-k">' + esc(a.section) + '</div><p class="info-p">' + esc(a.spec) + '</p></div>';
          }).join("") + '</div>' +
        '</section>' +
        '<section class="card">' +
          '<h2>ATS Keyword Checklist (5 Core Pillars)</h2>' +
          '<p class="muted" style="margin:4px 0 12px;font-size:13px">Tap each pillar once verified against Bhaskar’s CV.</p>' +
          '<div class="stack">' + cv.atsMatrix.map(function (m, i) {
            var on = !!atsDone[i];
            return '<div class="check-row' + (on ? " done" : "") + '" data-ats="' + i + '" role="checkbox" aria-checked="' + on + '" tabindex="0">' +
              '<span class="check-box">' + (on ? "✓" : "") + '</span>' +
              '<div><div class="check-title">' + esc(m.pillar) + '</div><div class="check-desc">' + esc(m.keywords) + '</div></div>' +
            '</div>';
          }).join("") + '</div>' +
        '</section>' +
        '<section class="card">' +
          '<h2 style="margin-bottom:10px">Drop-In Checklist (When CV Arrives)</h2>' +
          '<div class="stack">' + cv.dropInChecklist.map(function (c, i) {
            return '<div class="info-item"><div class="info-k">Item ' + (i + 1) + '</div><p class="info-p">' + esc(c) + '</p></div>';
          }).join("") + '</div>' +
        '</section>';

      $$("[data-ats]").forEach(function (el) {
        var toggle = function () {
          var k = el.getAttribute("data-ats");
          atsDone[k] = !atsDone[k];
          store.set("atsDone", atsDone);
          render();
        };
        el.addEventListener("click", toggle);
        el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
      });
    }
    render();
  }

  /* =========================================================
     VIEW 9: LINKEDIN & NAUKRI (Clean Segmented Toggle + Copy)
     ========================================================= */
  function viewLinkedin() {
    var ln = A.linkedinNaukri;
    var tab = store.get("lnTab", "naukri");
    var lnDone = store.get("lnDone", {});

    function render() {
      store.set("lnTab", tab);
      var items = tab === "naukri" ? ln.naukriTricks : ln.linkedinPlaybook;
      var headline = tab === "naukri" ? ln.naukriTricks[1].detail : ln.linkedinPlaybook[0].detail;

      $("#view").innerHTML = '' +
        '<section class="card">' +
          '<div class="eyebrow">Hyderabad + Global Remote Visibility</div>' +
          '<h1>LinkedIn &amp; Naukri Playbook</h1>' +
          '<p class="muted" style="margin:4px 0 12px;font-size:13.5px"><strong>Naukri.com</strong> drives 60%+ of Hyderabad recruiter calls; <strong>LinkedIn</strong> drives GCC, Big 4, and Global Remote outreach.</p>' +
          '<div class="segmented" id="lnSeg">' +
            '<button class="' + (tab === "naukri" ? "on" : "") + '" data-t="naukri" type="button">Naukri.com (Hyderabad)</button>' +
            '<button class="' + (tab === "linkedin" ? "on" : "") + '" data-t="linkedin" type="button">LinkedIn (GCC + Remote)</button>' +
          '</div>' +
          '<div class="btn-grid-2" style="margin-top:12px">' +
            '<button class="btn primary full" id="copyLnHead" type="button">Copy ' + (tab === "naukri" ? "Naukri" : "LinkedIn") + ' Headline</button>' +
            (tab === "naukri" ? '<button class="btn soft full" id="copyNaukriSkills" type="button">Copy Naukri Boolean Skills</button>' : '<a class="btn soft full" href="#/outreach">Open Outreach Templates →</a>') +
          '</div>' +
        '</section>' +
        '<div class="stack">' + items.map(function (t, i) {
          var key = tab + "." + i;
          var on = !!lnDone[key];
          return '<div class="check-row' + (on ? " done" : "") + '" data-ln="' + key + '" role="checkbox" aria-checked="' + on + '" tabindex="0">' +
            '<span class="check-box">' + (on ? "✓" : "") + '</span>' +
            '<div><div class="check-title">' + esc(t.title) + '</div><div class="check-desc">' + esc(t.detail) + '</div></div>' +
          '</div>';
        }).join("") + '</div>';

      $$("#lnSeg button").forEach(function (b) { b.addEventListener("click", function () { tab = b.getAttribute("data-t"); render(); }); });
      $("#copyLnHead").addEventListener("click", function () { copyText(headline, (tab === "naukri" ? "Naukri" : "LinkedIn") + " Headline"); });
      var skBtn = $("#copyNaukriSkills");
      if (skBtn) skBtn.addEventListener("click", function () { copyText(ln.naukriTricks[2].detail, "Naukri Skills"); });
      $$("[data-ln]").forEach(function (el) {
        var toggle = function () {
          var k = el.getAttribute("data-ln");
          lnDone[k] = !lnDone[k];
          store.set("lnDone", lnDone);
          render();
        };
        el.addEventListener("click", toggle);
        el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
      });
    }
    render();
  }

  /* =========================================================
     VIEW 10: TOOLKIT (Stacked Salary Cards + Tech Prep)
     ========================================================= */
  function viewToolkit() {
    var tk = A.toolkit;
    var prepDone = store.get("prepDone", {});
    function render() {
      $("#view").innerHTML = '' +
        '<section class="card">' +
          '<span class="badge hyd" style="margin-bottom:8px">Flux Career Platform · Coming Soon</span>' +
          '<h1>Toolkit &amp; Market References</h1>' +
          '<p class="muted" style="margin:6px 0 0;font-size:13.5px">' + esc(tk.fluxNote) + '</p>' +
        '</section>' +
        '<section class="card">' +
          '<h2 style="margin-bottom:10px">Verified Salary Benchmarks (Dec 2026)</h2>' +
          '<div class="stack">' + tk.salaryBenchmarks.map(function (s) {
            return '<div class="info-item"><div class="info-k">' + esc(s.band) + '</div><div class="info-v">' + esc(s.scope) + '</div><p class="info-p" style="font-size:12.5px;color:var(--muted)">Source: ' + esc(s.source) + '</p></div>';
          }).join("") + '</div>' +
        '</section>' +
        '<section class="card">' +
          '<h2>SAP Security &amp; GRC Tech Prep</h2>' +
          '<p class="muted" style="margin:4px 0 10px;font-size:13px">Tap to check off topics before technical rounds.</p>' +
          '<div class="stack">' + tk.techPrepChecklist.map(function (c, i) {
            var on = !!prepDone[i];
            return '<div class="check-row' + (on ? " done" : "") + '" data-prep="' + i + '" role="checkbox" aria-checked="' + on + '" tabindex="0">' +
              '<span class="check-box">' + (on ? "✓" : "") + '</span>' +
              '<div class="check-desc" style="color:var(--ink);margin-top:0">' + esc(c) + '</div>' +
            '</div>';
          }).join("") + '</div>' +
        '</section>' +
        '<section class="card">' +
          '<h2 style="margin-bottom:10px">Communities &amp; Directories</h2>' +
          '<div class="stack">' + tk.directories.map(function (d) {
            return '<a class="link-btn" href="' + esc(d.url) + '" target="_blank" rel="noopener" style="align-items:flex-start;flex-direction:column;gap:3px;padding:12px">' +
              '<div style="font-weight:700;color:var(--ink)">' + esc(d.name) + ' ↗</div>' +
              '<div style="font-size:12.5px;color:var(--muted);font-weight:400">' + esc(d.note) + '</div>' +
            '</a>';
          }).join("") + '</div>' +
        '</section>';

      $$("[data-prep]").forEach(function (el) {
        var toggle = function () {
          var k = el.getAttribute("data-prep");
          prepDone[k] = !prepDone[k];
          store.set("prepDone", prepDone);
          render();
        };
        el.addEventListener("click", toggle);
        el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
      });
    }
    render();
  }

  var VIEWS = {
    today: viewToday, fresh: viewFresh, roles: viewRoles, prompts: viewPrompts,
    process: viewProcess, outreach: viewOutreach, tracker: viewTracker,
    cv: viewCv, linkedin: viewLinkedin, toolkit: viewToolkit
  };

  var META = {
    today:    { title: "Today", sub: "Hyderabad & Remote", primary: true },
    fresh:    { title: "Fresh Jobs", sub: "Keyless daily feed", primary: true },
    roles:    { title: "Roles & Links", sub: "Verified hot links", primary: true },
    prompts:  { title: "Prompts", sub: "Copy-ready AI prompts", primary: true },
    process:  { title: "Process", sub: "9-stage SAP playbook", primary: false },
    outreach: { title: "Outreach", sub: "IST calculator & templates", primary: false },
    tracker:  { title: "Tracker", sub: "Excel, Sheets & Notion", primary: false },
    cv:       { title: "CV Blueprint", sub: "ATS matrix & drop-in", primary: false },
    linkedin: { title: "LinkedIn & Naukri", sub: "8:30 AM IST playbook", primary: false },
    toolkit:  { title: "Toolkit", sub: "Salaries, Flux & prep", primary: false }
  };

  /* ---------- Navigation ---------- */
  function buildNav() {
    var groups = [
      { label: "Daily", items: ["today", "fresh", "roles"] },
      { label: "Pipeline", items: ["process", "prompts", "outreach", "tracker"] },
      { label: "Assets", items: ["cv", "linkedin", "toolkit"] }
    ];
    $("#sidenav").innerHTML = groups.map(function (g) {
      return '<div><div class="nav-group-label">' + g.label + '</div><div class="nav-group">' +
        g.items.map(function (id) {
          return '<a href="#/' + id + '" data-tab="' + id + '">' + ico(id, 18) + '<span>' + esc(META[id].title) + '</span></a>';
        }).join("") + '</div></div>';
    }).join("");

    var bTabs = [
      { id: "today", label: "Today" },
      { id: "fresh", label: "Jobs" },
      { id: "roles", label: "Links" },
      { id: "prompts", label: "Prompts" }
    ];
    $("#bnav").innerHTML = bTabs.map(function (t) {
      return '<a href="#/' + t.id + '" data-tab="' + t.id + '">' + ico(t.id, 20) + '<span>' + t.label + '</span></a>';
    }).join("") + '<button id="moreBtn" type="button" data-more="1">' + ico("more", 20) + '<span>More</span></button>';

    $("#moreBtn").addEventListener("click", function () {
      var cur = (location.hash || "#/today").replace(/^#\/?/, "").split("?")[0];
      var extras = ["process", "outreach", "tracker", "cv", "linkedin", "toolkit"];
      openSheet("More Sections", '<div class="more-grid">' + extras.map(function (id) {
        return '<a class="more-tile' + (cur === id ? " on" : "") + '" href="#/' + id + '" data-close="1">' +
          '<span class="more-tile-ico">' + ico(id, 18) + '</span>' +
          '<div><div class="more-tile-title">' + esc(META[id].title) + '</div><div class="more-tile-sub">' + esc(META[id].sub) + '</div></div>' +
        '</a>';
      }).join("") + '</div>');
      $$('#sheetBody [data-close="1"]').forEach(function (a) { a.addEventListener("click", closeSheet); });
    });
  }

  function updateTopbar(tab) {
    var m = META[tab] || META.today;
    var left = $("#topbarLeft");
    if (!m.primary && isMobile()) {
      left.innerHTML = '<button class="back-btn" id="backHome" type="button" aria-label="Back to Today">' + ico("back", 18) + '</button>' +
        '<div class="topbar-titles"><div class="top-title" id="toptitle">' + esc(m.title) + '</div><div class="top-sub">More › ' + esc(m.sub) + '</div></div>';
      $("#backHome").addEventListener("click", function () { location.hash = "#/today"; });
    } else {
      left.innerHTML = '<div class="brand-mark sm" aria-hidden="true">BH</div>' +
        '<div class="topbar-titles"><div class="top-title" id="toptitle">' + esc(m.title) + '</div><div class="top-sub">' + esc(m.sub) + '</div></div>';
    }
  }

  function route() {
    var raw = (location.hash || "#/today").replace(/^#\/?/, "");
    var parts = raw.split("?");
    var tab = parts[0] || "today";
    var params = new URLSearchParams(parts[1] || "");
    if (!VIEWS[tab]) tab = "today";

    updateTopbar(tab);
    $$("[data-tab]").forEach(function (el) { el.classList.toggle("on", el.getAttribute("data-tab") === tab); });
    var mb = $("#moreBtn");
    if (mb) mb.classList.toggle("on", !META[tab].primary);

    VIEWS[tab](params);
    window.scrollTo(0, 0);
  }

  buildNav();
  window.addEventListener("hashchange", route);
  window.addEventListener("resize", function () {
    var tab = (location.hash || "#/today").replace(/^#\/?/, "").split("?")[0] || "today";
    updateTopbar(VIEWS[tab] ? tab : "today");
  });
  route();
})();
