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

  function guideCard(guide) {
    const category = categoryMap[guide.category];
    return `
      <article class="guide-card">
        <a class="card-link" href="#/g/${guide.id}" data-nav>
          <h3>${escapeHtml(guide.title)}</h3>
          <p class="muted">${escapeHtml(guide.summary)}</p>
          <div class="meta-row">
            <span>${escapeHtml(category.name)}</span>
            <span>${escapeHtml(guide.difficulty)}</span>
            <span>${guide.minutes} 分钟</span>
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
      <section class="hero">
        <h1>先查原因，再动手</h1>
        <p class="lede">查询马桶、水管、家电和家里常见故障。步骤是原创整理，只做家庭自助排查。</p>
        ${searchForm("")}
      </section>
      <section class="section">
        <h2>常见问题</h2>
        <div class="symptom-grid">
          ${data.symptoms
            .map(
              (item) =>
                `<a class="symptom" href="#/search?q=${encodeURIComponent(item.q)}" data-nav>${escapeHtml(item.label)}</a>`
            )
            .join("")}
        </div>
      </section>
      <section class="section">
        <h2>按位置查找</h2>
        <div class="chip-row">
          ${data.categories
            .map((item) => `<a class="chip" href="#/c/${item.id}" data-nav>${escapeHtml(item.name)}</a>`)
            .join("")}
        </div>
      </section>
      ${
        recent.length
          ? `<section class="section"><h2>最近看过</h2><div class="card-grid">${recent.map(guideCard).join("")}</div></section>`
          : ""
      }
      <section class="section notice">
        <h2>动手前先看安全须知</h2>
        <p>燃气、强电、漏电和反复跳闸不要硬修。完整说明见 <a href="#/safety" data-nav>安全须知</a>。</p>
      </section>
    `;
    document.title = "修一下";
  }

  function renderSearch(query) {
    const results = searchGuides(query);
    main.innerHTML = `
      <a class="back-link" href="#/" data-nav>返回首页</a>
      <h1 class="page-title">查询结果</h1>
      ${searchForm(query)}
      <section class="section">
        <h2>${results.length ? `找到 ${results.length} 条` : "没有直接匹配"}</h2>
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
    main.innerHTML = `
      <h1 class="page-title">${current ? escapeHtml(categoryMap[current].name) : "全部分类"}</h1>
      <p class="lede">${current ? escapeHtml(categoryMap[current].blurb) : "按位置查看原创排查步骤。"}</p>
      <div class="chip-row section">
        <a class="chip" href="#/browse" data-nav ${current ? "" : 'aria-current="true"'}>全部</a>
        ${data.categories
          .map(
            (item) =>
              `<a class="chip" href="#/c/${item.id}" data-nav ${item.id === current ? 'aria-current="true"' : ""}>${escapeHtml(item.name)}</a>`
          )
          .join("")}
      </div>
      <section class="section">
        <h2>${guides.length} 篇指南</h2>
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
      <section class="section notice">
        <h2>这些情况请停手</h2>
        <ul class="plain-list">${guide.stopIf.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
      </section>
      <section class="section">
        <h2>相关问题</h2>
        <div class="card-grid">${guide.related.map((relatedId) => guideMap[relatedId]).filter(Boolean).map(guideCard).join("")}</div>
      </section>
    `;
    document.title = `${guide.title} | 修一下`;
  }

  function renderSaved() {
    const saved = readList(savedKey).map((id) => guideMap[id]).filter(Boolean);
    main.innerHTML = `
      <h1 class="page-title">收藏</h1>
      <p class="lede">收藏只保存在这台设备的浏览器里。</p>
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
      <section class="section notice">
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
    const tab = route.parts[0] === "saved" ? "saved" : route.parts[0] === "browse" || route.parts[0] === "c" ? "browse" : "home";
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
