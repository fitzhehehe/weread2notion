(function () {
  const data = window.REPAIR_DATA;
  const main = document.getElementById("content");
  const savedKey = "xiuyixia.saved";
  const recentKey = "xiuyixia.recent";

  const categoryMap = Object.fromEntries(data.categories.map((item) => [item.id, item]));
  const guideMap = Object.fromEntries(data.guides.map((item) => [item.id, item]));

  function readList(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(value) ? value : [];
    } catch {
      return [];
    }
  }

  function writeList(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function parseRoute() {
    const raw = location.hash.replace(/^#/, "") || "/";
    const [path, queryString] = raw.split("?");
    const params = new URLSearchParams(queryString || "");
    const parts = path.split("/").filter(Boolean);
    return { path: "/" + parts.join("/"), parts, params };
  }

  function navigate(hash) {
    location.hash = hash;
  }

  function rememberRecent(id) {
    const next = [id, ...readList(recentKey).filter((item) => item !== id)].slice(0, 8);
    writeList(recentKey, next);
  }

  function toggleSaved(id) {
    const saved = readList(savedKey);
    const next = saved.includes(id) ? saved.filter((item) => item !== id) : [id, ...saved];
    writeList(savedKey, next);
    return next.includes(id);
  }

  function searchGuides(query) {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    return data.guides
      .map((guide) => {
        const haystack = [
          guide.title,
          guide.summary,
          categoryMap[guide.category].name,
          ...(guide.aliases || [])
        ]
          .join(" ")
          .toLowerCase();
        let score = 0;
        if (guide.title.toLowerCase().includes(needle)) score += 5;
        if ((guide.aliases || []).some((alias) => alias.toLowerCase().includes(needle))) score += 4;
        if (haystack.includes(needle)) score += 1;
        needle.split(/\s+/).forEach((part) => {
          if (part && haystack.includes(part)) score += 1;
        });
        return { guide, score };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((item) => item.guide);
  }

  const categoryIcons = {
    bathroom: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v3H7zm-1 5h12v2.2c0 3.4-2.2 6.2-5.2 7.1V21H11.2v-3.7C8.2 16.4 6 13.6 6 10.2z"/></svg>',
    kitchen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10h16v2H4zm2 3h12v6.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19.5zm3-8h6v3H9z"/></svg>',
    appliance: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3h8v4H8zm-2 5h12v13H6zm3 3v2h6v-2zm0 4v2h6v-2z"/></svg>',
    electric: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 6 13h5l-1 9 8-12h-5z"/></svg>',
    home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h9a2 2 0 0 1 2 2v14H5zm9 6h2v2h-2zM18 8h2v12h-2z"/></svg>'
  };

  function mark(categoryId) {
    return `<span class="mark tone-${categoryId}">${categoryIcons[categoryId] || ""}</span>`;
  }

  function guideCard(guide) {
    const category = categoryMap[guide.category];
    return `
      <article class="guide-card tone-${guide.category}">
        <a class="card-link" href="#/g/${guide.id}" data-nav>
          <h3>${escapeHtml(guide.title)}</h3>
          <p class="muted">${escapeHtml(guide.summary)}</p>
          <div class="meta-row">
            <span class="pill">${escapeHtml(category.name)}</span>
            <span class="pill">${escapeHtml(guide.difficulty)}</span>
            <span class="pill">${guide.minutes} 分钟</span>
          </div>
        </a>
      </article>
    `;
  }

  function searchForm(query) {
    return `
      <search class="search">
        <form action="#/" method="get" data-search>
          <label for="q">描述故障，例如“马桶一直流水”</label>
          <div class="search-row">
            <input id="q" name="q" type="search" value="${escapeHtml(query)}" autocomplete="off" enterkeyhint="search">
            <button class="btn" type="submit">查询</button>
          </div>
        </form>
      </search>
    `;
  }

  function renderHome() {
    const recent = readList(recentKey).map((id) => guideMap[id]).filter(Boolean);
    main.innerHTML = `
      <section class="guide-hero">
        <p class="kicker">家里出了状况</p>
        <h1 class="page-title">先查原因，再动手</h1>
        <p class="lede">马桶、水管、家电都能查。下面是原创排查步骤，只做家庭自助。</p>
        ${searchForm("")}
      </section>
      <section class="section">
        <div class="section-head">
          <h2>现在最常见</h2>
          <span>点一下就查</span>
        </div>
        <div class="symptom-grid">
          ${data.symptoms
            .map(
              (item) =>
                `<a class="symptom" href="#/search?q=${encodeURIComponent(item.q)}" data-nav>${escapeHtml(item.label)}<small>查看排查</small></a>`
            )
            .join("")}
        </div>
      </section>
      <section class="section">
        <div class="section-head">
          <h2>按位置找</h2>
          <span>五个区域</span>
        </div>
        <div class="place-grid">
          ${data.categories
            .map(
              (item) => `
                <a class="place tone-${item.id}" href="#/c/${item.id}" data-nav>
                  ${mark(item.id)}
                  <strong>${escapeHtml(item.name)}</strong>
                  <small>${escapeHtml(item.blurb)}</small>
                </a>`
            )
            .join("")}
        </div>
      </section>
      ${
        recent.length
          ? `<section class="section"><div class="section-head"><h2>最近看过</h2></div><div class="card-grid">${recent.map(guideCard).join("")}</div></section>`
          : ""
      }
      <section class="section notice">
        <h2>动手前先看安全</h2>
        <p>燃气、强电、漏电和反复跳闸不要硬修。</p>
        <p><a class="text-link" href="#/safety" data-nav>查看安全须知</a></p>
      </section>
    `;
    document.title = "修一下";
  }

  function renderSearch(query) {
    const results = searchGuides(query);
    main.innerHTML = `
      <a class="back-link" href="#/" data-nav>返回首页</a>
      <h1 class="page-title">查询结果</h1>
      <p class="lede">${query ? `正在查“${escapeHtml(query)}”` : "输入故障后再查"}</p>
      ${searchForm(query)}
      <section class="section">
        <div class="section-head"><h2>${results.length ? `找到 ${results.length} 条` : "没有直接匹配"}</h2></div>
        ${
          results.length
            ? `<div class="card-grid">${results.map(guideCard).join("")}</div>`
            : `<div class="empty"><p>试试更短的说法，比如“马桶流水”“冰箱不冷”“插座没电”。</p></div>`
        }
      </section>
    `;
    document.title = query ? `${query} | 修一下` : "查询 | 修一下";
  }

  function renderBrowse(categoryId) {
    const current = categoryId && categoryMap[categoryId] ? categoryId : "";
    const guides = current ? data.guides.filter((item) => item.category === current) : data.guides;
    const banner = current
      ? `<div class="category-banner tone-${current}">${mark(current)}<div><h1 class="page-title">${escapeHtml(categoryMap[current].name)}</h1><p>${escapeHtml(categoryMap[current].blurb)}</p></div></div>`
      : `<h1 class="page-title">按位置找</h1><p class="lede">先选家里哪一块出了问题。</p>`;
    main.innerHTML = `
      ${banner}
      <div class="chip-row">
        <a class="chip" href="#/browse" data-nav ${current ? "" : 'aria-current="true"'}>全部</a>
        ${data.categories
          .map(
            (item) =>
              `<a class="chip" href="#/c/${item.id}" data-nav ${item.id === current ? 'aria-current="true"' : ""}>${escapeHtml(item.name)}</a>`
          )
          .join("")}
      </div>
      <section class="section">
        <div class="section-head"><h2>${guides.length} 篇指南</h2></div>
        <div class="card-grid">${guides.map(guideCard).join("")}</div>
      </section>
    `;
    document.title = current ? `${categoryMap[current].name} | 修一下` : "分类 | 修一下";
  }

  function renderGuide(id) {
    const guide = guideMap[id];
    if (!guide) {
      renderMissing();
      return;
    }
    rememberRecent(id);
    const saved = readList(savedKey).includes(id);
    const category = categoryMap[guide.category];
    main.innerHTML = `
      <article class="guide-hero">
        <a class="back-link" href="#/c/${guide.category}" data-nav>返回${escapeHtml(category.name)}</a>
        <h1 class="page-title">${escapeHtml(guide.title)}</h1>
        <p class="lede">${escapeHtml(guide.summary)}</p>
        <div class="meta-row">
          <span class="pill">${escapeHtml(category.name)}</span>
          <span class="pill">${escapeHtml(guide.difficulty)}</span>
          <span class="pill">${guide.minutes} 分钟</span>
        </div>
        <div class="toolbar">
          <button class="btn secondary" type="button" data-save="${guide.id}">${saved ? "已收藏" : "收藏这篇"}</button>
        </div>
      </article>
      <section class="section notice">
        <h2>安全提醒</h2>
        <ul class="plain-list">${guide.safety.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
      </section>
      <section class="section panel">
        <h2>先判断</h2>
        <ul class="plain-list">${guide.diagnose.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
      </section>
      <section class="section panel">
        <h2>准备工具</h2>
        <div class="tool-list">${
          guide.tools.length
            ? guide.tools.map((item) => `<span class="pill">${escapeHtml(item)}</span>`).join("")
            : "<p class='muted'>这篇以观察和设置检查为主，通常不需要额外工具。</p>"
        }</div>
      </section>
      <section class="section panel">
        <h2>处理步骤</h2>
        <ol class="steps">
          ${guide.steps
            .map(
              (step) =>
                `<li><h3>${escapeHtml(step.title)}</h3><p>${escapeHtml(step.detail)}</p></li>`
            )
            .join("")}
        </ol>
      </section>
      <section class="section notice stop">
        <h2>这些情况请停手</h2>
        <ul class="plain-list">${guide.stopIf.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
      </section>
      <section class="section">
        <div class="section-head"><h2>相关问题</h2></div>
        <div class="card-grid">${guide.related.map((relatedId) => guideMap[relatedId]).filter(Boolean).map(guideCard).join("")}</div>
      </section>
    `;
    document.title = `${guide.title} | 修一下`;
  }

  function renderSaved() {
    const saved = readList(savedKey).map((id) => guideMap[id]).filter(Boolean);
    main.innerHTML = `
      <h1 class="page-title">收藏</h1>
      <p class="lede">只保存在这台手机的浏览器里，方便下次直接打开。</p>
      <section class="section">
        ${
          saved.length
            ? `<div class="card-grid">${saved.map(guideCard).join("")}</div>`
            : `<div class="empty"><p>还没有收藏。打开一篇指南后，可以点“收藏这篇”。</p></div>`
        }
      </section>
    `;
    document.title = "收藏 | 修一下";
  }

  function renderSafety() {
    main.innerHTML = `
      <a class="back-link" href="#/" data-nav>返回首页</a>
      <h1 class="page-title">安全须知</h1>
      <section class="section notice stop">
        <h2>这些情况不要自己拆</h2>
        <ul class="plain-list">
          <li>闻到燃气味：不要开关电器和灯，关闭灶前阀，开窗，到室外联系燃气公司。</li>
          <li>配电箱、插座内部、灯具接线：只做外部观察和断电，不拆面板。</li>
          <li>微波炉、燃气热水器、空调制冷管路：不打开外壳，不自行补氟。</li>
          <li>反复跳闸、漏电、焦味、冒烟：保持断电，联系专业人员。</li>
        </ul>
      </section>
      <section class="section panel">
        <h2>使用说明</h2>
        <ul class="plain-list">
          <li>本应用内容为原创整理，供家庭自助排查参考，不能替代持证维修。</li>
          <li>不同品牌结构会有差异，动手前先看自家说明书。</li>
          <li>涉及高处、重物、污水和化学品时，先做好防护。</li>
        </ul>
      </section>
    `;
    document.title = "安全须知 | 修一下";
  }

  function renderMissing() {
    main.innerHTML = `
      <h1 class="page-title">没有找到这篇指南</h1>
      <p class="lede">链接可能已经失效。可以回到首页重新查询。</p>
      <p><a class="btn" href="#/" data-nav>回到首页</a></p>
    `;
    document.title = "未找到 | 修一下";
  }

  function setActiveTab(route) {
    const tab = route.parts[0] === "saved"
      ? "saved"
      : ["browse", "c", "g"].includes(route.parts[0])
        ? "browse"
        : "home";
    document.querySelectorAll("[data-tab]").forEach((link) => {
      if (link.getAttribute("data-tab") === tab) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  function render() {
    const route = parseRoute();
    if (route.path === "/" && route.params.get("q")) {
      renderSearch(route.params.get("q"));
    } else if (route.path === "/") {
      renderHome();
    } else if (route.parts[0] === "search") {
      renderSearch(route.params.get("q") || "");
    } else if (route.path === "/browse") {
      renderBrowse("");
    } else if (route.parts[0] === "c") {
      renderBrowse(route.parts[1] || "");
    } else if (route.parts[0] === "g") {
      renderGuide(route.parts[1] || "");
    } else if (route.path === "/saved") {
      renderSaved();
    } else if (route.path === "/safety") {
      renderSafety();
    } else {
      renderMissing();
    }
    setActiveTab(route);
    window.scrollTo(0, 0);
  }

  document.addEventListener("submit", (event) => {
    const form = event.target.closest("[data-search]");
    if (!form) return;
    event.preventDefault();
    const query = new FormData(form).get("q") || "";
    navigate(`#/search?q=${encodeURIComponent(String(query).trim())}`);
  });

  document.addEventListener("click", (event) => {
    const saveButton = event.target.closest("[data-save]");
    if (saveButton) {
      const id = saveButton.getAttribute("data-save");
      const saved = toggleSaved(id);
      saveButton.textContent = saved ? "已收藏" : "收藏这篇";
    }
  });

  window.addEventListener("hashchange", render);
  if (!location.hash) {
    location.replace("#/");
  } else {
    render();
  }
})();
