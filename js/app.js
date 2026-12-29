(function () {
  "use strict";

  var stageNames = {
    start: "Get started",
    practice: "AI-native practice",
    foundation: "Stage 1 \u00b7 Foundation",
    core: "Stage 2 \u00b7 Core skills",
    build: "Stage 3 \u00b7 Build systems",
    operate: "Stage 4 \u00b7 Operate & assure",
    production: "Stage 5 \u00b7 Production AI",
    capstone: "Capstone",
    aw: "AI-native Developer \u00b7 L3",
    dotrack: "AI-native DevOps & SRE \u00b7 L3",
    qatrack: "AI-native QA \u00b7 L3",
    tltrack: "Technical Lead \u00b7 L4",
    certprep: "Certification Prep",
    mockexam: "Mock Exams"
  };
  var stageOrder = [
    "start", "practice", "foundation", "core", "build", "operate",
    "production", "capstone", "aw", "dotrack", "qatrack", "tltrack",
    "certprep", "mockexam"
  ];

  var homeContainer = document.getElementById("homeContainer");
  var moduleContainer = document.getElementById("moduleContainer");
  var nav = document.getElementById("nav");
  var lessonnav = document.getElementById("lessonnav");

  var modules = [];
  var order = [];
  var cache = {};
  var cur = null;

  // Progress tracking
  var KEY = "ccc_done_v1";
  var doneSet = new Set(JSON.parse(localStorage.getItem(KEY) || "[]"));
  function save() { localStorage.setItem(KEY, JSON.stringify(Array.from(doneSet))); }

  function refresh() {
    var total = order.length;
    var n = order.filter(function (id) { return doneSet.has(id); }).length;
    document.getElementById("pbar").style.width = (total ? n / total * 100 : 0) + "%";
    document.getElementById("ppct").textContent = Math.round(total ? n / total * 100 : 0) + "%";
    var links = document.querySelectorAll(".navlink");
    for (var i = 0; i < links.length; i++) {
      links[i].classList.toggle("done", doneSet.has(links[i].dataset.id));
    }
  }

  // Build sidebar from module metadata
  function buildSidebar(mods) {
    var grouped = {};
    stageOrder.forEach(function (s) { grouped[s] = []; });
    mods.forEach(function (m) {
      if (grouped[m.stage]) grouped[m.stage].push(m);
    });

    stageOrder.forEach(function (st) {
      var items = grouped[st];
      if (!items.length) return;
      var g = document.createElement("div"); g.className = "navgroup";
      var h = document.createElement("div"); h.className = "navgroup-h";
      h.textContent = stageNames[st]; g.appendChild(h);
      items.forEach(function (m) {
        var l = document.createElement("a"); l.className = "navlink";
        l.href = "#" + m.id; l.dataset.id = m.id; l.dataset.focus = m.focus || "";
        l.innerHTML = '<span class="chk"></span><span class="nl-code">' + m.code + '</span>' + m.title;
        g.appendChild(l);
      });
      nav.appendChild(g);
    });
  }

  // Lazy load a module's HTML fragment
  function loadModule(id) {
    if (cache[id]) return Promise.resolve(cache[id]);
    return fetch("modules/" + id + ".html")
      .then(function (r) {
        if (!r.ok) throw new Error("Module not found: " + id);
        return r.text();
      })
      .then(function (html) {
        cache[id] = html;
        return html;
      });
  }

  function loadHome() {
    if (cache._home) return Promise.resolve(cache._home);
    return fetch("modules/_home.html")
      .then(function (r) { return r.text(); })
      .then(function (html) { cache._home = html; return html; });
  }

  // Wire up interactive elements inside loaded content
  function wireContent(container) {
    // Copy buttons on code blocks
    var pres = container.querySelectorAll("pre");
    for (var i = 0; i < pres.length; i++) {
      var pre = pres[i];
      if (pre.parentNode.classList.contains("codewrap")) continue;
      var w = document.createElement("div"); w.className = "codewrap";
      pre.parentNode.insertBefore(w, pre); w.appendChild(pre);
      var b = document.createElement("button"); b.className = "copy"; b.textContent = "Copy";
      w.appendChild(b);
    }
  }

  function setTab(art, name) {
    var panels = art.querySelectorAll(".panel");
    for (var i = 0; i < panels.length; i++) {
      panels[i].classList.toggle("show", panels[i].classList.contains(name + "-panel"));
    }
    var tabs = art.querySelectorAll(".tab");
    for (var j = 0; j < tabs.length; j++) {
      tabs[j].classList.toggle("active", tabs[j].dataset.target === name);
    }
  }

  function setActiveLink(id) {
    var links = document.querySelectorAll(".navlink");
    for (var i = 0; i < links.length; i++) {
      links[i].classList.toggle("active", links[i].dataset.id === id);
    }
  }

  function updateFooter(id) {
    cur = id;
    var i = order.indexOf(id);
    lessonnav.classList.add("show");
    var prev = document.getElementById("prevBtn");
    var next = document.getElementById("nextBtn");
    var mark = document.getElementById("markBtn");
    if (i > 0) { prev.href = "#" + order[i - 1]; prev.removeAttribute("disabled"); }
    else { prev.removeAttribute("href"); prev.setAttribute("disabled", ""); }
    if (i < order.length - 1) { next.href = "#" + order[i + 1]; next.removeAttribute("disabled"); }
    else { next.removeAttribute("href"); next.setAttribute("disabled", ""); }
    var d = doneSet.has(id);
    mark.classList.toggle("done", d);
    mark.textContent = d ? "\u2713 Completed" : "Mark complete";
  }

  function show(id) {
    if (!id || id === "home") {
      moduleContainer.innerHTML = "";
      lessonnav.classList.remove("show");
      setActiveLink(null);
      loadHome().then(function (html) {
        homeContainer.innerHTML = html;
        homeContainer.style.display = "block";
      });
      window.scrollTo(0, 0);
      closeNav();
      return;
    }

    if (order.indexOf(id) === -1) { show("home"); return; }

    homeContainer.style.display = "none";
    homeContainer.innerHTML = "";
    moduleContainer.innerHTML = '<div class="loader">Loading module\u2026</div>';
    setActiveLink(id);

    loadModule(id).then(function (html) {
      moduleContainer.innerHTML = html;
      var art = moduleContainer.querySelector("article");
      if (art) {
        art.classList.add("active");
        setTab(art, "lesson");
        wireContent(art);
      }
      updateFooter(id);
      window.scrollTo(0, 0);
    }).catch(function () {
      moduleContainer.innerHTML = '<div class="loader">Module not found</div>';
    });

    closeNav();
  }

  // Mark complete
  document.getElementById("markBtn").addEventListener("click", function () {
    if (!cur) return;
    if (doneSet.has(cur)) doneSet.delete(cur); else doneSet.add(cur);
    save(); refresh(); updateFooter(cur);
  });

  // Delegated clicks: tabs, reveal, copy
  document.addEventListener("click", function (e) {
    var tab = e.target.closest && e.target.closest(".tab");
    if (tab) {
      setTab(tab.closest("article"), tab.dataset.target);
      return;
    }
    var rev = e.target.closest && e.target.closest(".reveal");
    if (rev) {
      var qa = rev.parentElement.querySelector(".qa");
      var on = qa.classList.toggle("show");
      rev.textContent = on ? "Hide answer" : "Show answer";
      return;
    }
    var cp = e.target.closest && e.target.closest(".copy");
    if (cp) {
      var code = cp.closest(".codewrap").querySelector("code").innerText;
      if (navigator.clipboard) navigator.clipboard.writeText(code);
      cp.textContent = "Copied";
      setTimeout(function () { cp.textContent = "Copy"; }, 1200);
      return;
    }
  });

  // Role filter
  document.getElementById("roleSel").addEventListener("change", function () {
    var r = this.value;
    var links = document.querySelectorAll(".navlink");
    for (var i = 0; i < links.length; i++) {
      var l = links[i];
      l.classList.remove("focus", "dim");
      if (r === "all") continue;
      if ((l.dataset.focus || "").split(" ").indexOf(r) >= 0) l.classList.add("focus");
      else l.classList.add("dim");
    }
  });

  // Search
  document.getElementById("search").addEventListener("input", function () {
    var q = this.value.toLowerCase();
    var links = document.querySelectorAll(".navlink");
    for (var i = 0; i < links.length; i++) {
      links[i].style.display = links[i].textContent.toLowerCase().indexOf(q) >= 0 ? "" : "none";
    }
  });

  // Theme
  var TK = "ccc_theme";
  var theme = localStorage.getItem(TK) || (matchMedia("(prefers-color-scheme:dark)").matches ? "dark" : "light");
  document.documentElement.setAttribute("data-theme", theme);
  document.getElementById("themeBtn").addEventListener("click", function () {
    theme = theme === "dark" ? "light" : "dark";
    localStorage.setItem(TK, theme);
    document.documentElement.setAttribute("data-theme", theme);
  });

  // Mobile nav
  function closeNav() { document.body.classList.remove("navopen"); }
  document.getElementById("menuBtn").addEventListener("click", function () {
    document.body.classList.toggle("navopen");
  });
  document.getElementById("scrim").addEventListener("click", closeNav);
  document.getElementById("brandHome").addEventListener("click", function () { location.hash = ""; });

  // Hash routing
  window.addEventListener("hashchange", function () { show(location.hash.slice(1)); });

  // Init: load module metadata, build sidebar, then show current page
  fetch("data/modules.json")
    .then(function (r) { return r.json(); })
    .then(function (mods) {
      modules = mods;
      order = mods.map(function (m) { return m.id; });
      buildSidebar(mods);
      refresh();
      show(location.hash.slice(1) || "home");
    })
    .catch(function (err) {
      console.error("Failed to load modules:", err);
      document.getElementById("content").innerHTML =
        '<div class="loader">Failed to load platform data. Check that modules.json is accessible.</div>';
    });

})();
