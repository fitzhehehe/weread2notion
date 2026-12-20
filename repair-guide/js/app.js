(function () {
  const data = window.REPAIR_DATA;
  const main = document.getElementById("content");
  const savedKey = "xiuyixia.saved";
  const recentKey = "xiuyixia.recent";
  const queryKey = "xiuyixia.queries";
  const stepsKey = "xiuyixia.steps";

  const categoryMap = Object.fromEntries(data.categories.map((item) => [item.id, item]));
  const guideMap = Object.fromEntries(data.guides.map((item) => [item.id, item]));
  const strategyMap = Object.fromEntries((data.strategies || []).map((item) => [item.id, item]));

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

  function readSteps() {
    try {
      const value = JSON.parse(localStorage.getItem(stepsKey) || "{}");
      return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    } catch {
      return {};
    }
  }

  function doneSteps(id) {
    const current = readSteps()[id];
    return Array.isArray(current) ? current : [];
  }

  function writeDoneSteps(id, indexes) {
    const all = readSteps();
    all[id] = indexes;
    localStorage.setItem(stepsKey, JSON.stringify(all));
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

  function rememberQuery(query) {
    const next = [query, ...readList(queryKey).filter((item) => item !== query)].slice(0, 6);
    writeList(queryKey, next);
  }

  function toggleSaved(id) {
    const saved = readList(savedKey);
    const next = saved.includes(id) ? saved.filter((item) => item !== id) : [id, ...saved];
    writeList(savedKey, next);
    return next.includes(id);
  }

  function scoreText(needle, fields) {
    const haystack = fields.join(" ").toLowerCase();
    let score = 0;
    if (fields[0] && fields[0].toLowerCase().includes(needle)) score += 5;
    if (haystack.includes(needle)) score += 1;
    needle.split(/\s+/).forEach((part) => {
      if (part && haystack.includes(part)) score += 1;
    });
    return score;
  }

  function searchGuides(query) {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    return data.guides
      .map((guide) => {
        const aliases = guide.aliases || [];
        let score = scoreText(needle, [
          guide.title,
          guide.summary,
          categoryMap[guide.category].name,
          ...aliases
        ]);
        if (aliases.some((alias) => alias.toLowerCase().includes(needle))) score += 4;
        return { guide, score };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((item) => item.guide);
  }

  function searchStrategies(query) {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    return (data.strategies || [])
      .map((plan) => ({
        plan,
        score: scoreText(needle, [plan.title, plan.when, ...(plan.aliases || []), ...(plan.order || []), ...(plan.avoid || [])])
      }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((item) => item.plan);
  }

  const categoryIcons = {
    bathroom: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v3H7zm-1 5h12v2.2c0 3.4-2.2 6.2-5.2 7.1V21H11.2v-3.7C8.2 16.4 6 13.6 6 10.2z"/></svg>',
    kitchen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10h16v2H4zm2 3h12v6.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19.5zm3-8h6v3H9z"/></svg>',
    appliance: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3h8v4H8zm-2 5h12v13H6zm3 3v2h6v-2zm0 4v2h6v-2z"/></svg>',
    electric: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 6 13h5l-1 9 8-12h-5z"/></svg>',
    home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h9a2 2 0 0 1 2 2v14H5zm9 6h2v2h-2zM18 8h2v12h-2z"/></svg>'
  };

  function mark(categoryId) {
    return `<span class="mark">${categoryIcons[categoryId] || ""}</span>`;
  }

  function browseHref(categoryId, level) {
    const path = categoryId ? `#/c/${categoryId}` : "#/browse";
    return level ? `${path}?level=${encodeURIComponent(level)}` : path;
  }

  function progressCount(guide) {
    return doneSteps(guide.id).filter((index) => index >= 0 && index < guide.steps.length).length;
  }

  function inProgressGuides() {
    return data.guides
      .map((guide) => ({ guide, done: progressCount(guide), total: guide.steps.length }))
      .filter((item) => item.done > 0 && item.done < item.total);
  }

  function difficultyPill(guide) {
    const tone = guide.difficulty === "中等" ? "mid" : "easy";
    return `<span class="pill ${tone}">${escapeHtml(guide.difficulty)}</span>`;
  }

  function guideCard(guide) {
    const category = categoryMap[guide.category];
    const done = progressCount(guide);
    return `
      <article class="guide-card">
        <a class="card-link" href="#/g/${guide.id}" data-nav>
          <h3>${escapeHtml(guide.title)}</h3>
          <p class="muted">${escapeHtml(guide.summary)}</p>
          <div class="meta-row">
            <span class="pill">${escapeHtml(category.name)}</span>
            ${difficultyPill(guide)}
            <span class="pill">${guide.minutes} 分钟</span>
            ${done ? `<span class="pill progress">已做 ${done}/${guide.steps.length}</span>` : ""}
          </div>
        </a>
      </article>
    `;
  }

  function planCard(plan, compact) {
    const count = (plan.guides || []).length;
    return `
      <a class="plan-card" href="#/p/${plan.id}" data-nav>
        <strong>${escapeHtml(plan.title)}</strong>
        ${compact ? "" : `<small>${escapeHtml(plan.when)}</small>`}
        <small>${count} 篇相关指南</small>
      </a>
    `;
  }

  function searchForm(query) {
    return `
      <search class="search">
        <form action="#/search" method="get" data-search>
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
    const queries = readList(queryKey);
    const resume = inProgressGuides();
    const plans = (data.strategies || []).slice(0, 4);
    main.innerHTML = `
      <section class="guide-hero">
        <p class="kicker">家里出了状况</p>
        <h1 class="page-title">先查原因，再动手</h1>
        <p class="lede">马桶、水管、家电都能查。下面是原创排查步骤，只做家庭自助。</p>
        ${searchForm("")}
      </section>
      ${
        resume.length
          ? `<section class="section"><div class="section-head"><h2>接着修</h2><span>未做完的步骤</span></div><div class="card-grid">${resume
              .map(
                (item) =>
                  `<a class="resume-card" href="#/g/${item.guide.id}" data-nav><strong>${escapeHtml(item.guide.title)}</strong><small>已完成 ${item.done} / ${item.total} 步，点这里继续</small></a>`
              )
              .join("")}</div></section>`
          : ""
      }
      ${
        queries.length
          ? `<section class="section"><div class="section-head"><h2>最近查过</h2><button class="btn secondary" type="button" data-clear-queries>清除</button></div><div class="chip-row">${queries
              .map((item) => `<a class="chip" href="#/search?q=${encodeURIComponent(item)}" data-nav>${escapeHtml(item)}</a>`)
              .join("")}</div></section>`
          : ""
      }
      <section class="section">
        <div class="section-head">
          <h2>先看方略</h2>
          <a href="#/plans" data-nav>全部方略</a>
        </div>
        <div class="plan-grid compact">${plans.map((plan) => planCard(plan, true)).join("")}</div>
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
                <a class="place" href="#/c/${item.id}" data-nav>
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
    const plans = searchStrategies(query);
    main.innerHTML = `
      <a class="back-link" href="#/" data-nav>返回首页</a>
      <h1 class="page-title">查询结果</h1>
      <p class="lede">${query ? `正在查“${escapeHtml(query)}”` : "输入故障后再查"}</p>
      ${searchForm(query)}
      ${
        plans.length
          ? `<section class="section"><div class="section-head"><h2>相关方略</h2></div><div class="plan-grid">${plans.map(planCard).join("")}</div></section>`
          : ""
      }
      <section class="section">
        <div class="section-head"><h2>${results.length ? `找到 ${results.length} 条指南` : "没有直接匹配的指南"}</h2></div>
        ${
          results.length
            ? `<div class="card-grid">${results.map(guideCard).join("")}</div>`
            : `<div class="empty"><p>试试更短的说法，比如“马桶流水”“冰箱不冷”“插座没电”。也可以先打开方略，按顺序排查。</p><p><a class="text-link" href="#/plans" data-nav>查看方略</a></p></div>`
        }
      </section>
    `;
    document.title = query ? `${query} | 修一下` : "查询 | 修一下";
  }

  function renderBrowse(categoryId, level) {
    const current = categoryId && categoryMap[categoryId] ? categoryId : "";
    const difficulty = level === "简单" || level === "中等" ? level : "";
    const guides = data.guides.filter((item) => {
      if (current && item.category !== current) return false;
      if (difficulty && item.difficulty !== difficulty) return false;
      return true;
    });
    const banner = current
      ? `<div class="category-banner">${mark(current)}<div><h1 class="page-title">${escapeHtml(categoryMap[current].name)}</h1><p>${escapeHtml(categoryMap[current].blurb)}</p></div></div>`
      : `<h1 class="page-title">按位置找</h1><p class="lede">先选家里哪一块出了问题。</p>`;
    main.innerHTML = `
      ${banner}
      <div class="chip-row">
        <a class="chip" href="${browseHref("", difficulty)}" data-nav ${current ? "" : 'aria-current="true"'}>全部</a>
        ${data.categories
          .map(
            (item) =>
              `<a class="chip" href="${browseHref(item.id, difficulty)}" data-nav ${item.id === current ? 'aria-current="true"' : ""}>${escapeHtml(item.name)}</a>`
          )
          .join("")}
      </div>
      <div class="chip-row" aria-label="按难度筛选">
        <a class="chip" href="${browseHref(current, "")}" data-nav ${difficulty ? "" : 'aria-current="true"'}>全部难度</a>
        <a class="chip" href="${browseHref(current, "简单")}" data-nav ${difficulty === "简单" ? 'aria-current="true"' : ""}>简单</a>
        <a class="chip" href="${browseHref(current, "中等")}" data-nav ${difficulty === "中等" ? 'aria-current="true"' : ""}>中等</a>
      </div>
      <section class="section">
        <div class="section-head"><h2>${guides.length} 篇指南</h2></div>
        ${
          guides.length
            ? `<div class="card-grid">${guides.map(guideCard).join("")}</div>`
            : `<div class="empty"><p>这个难度下暂时没有指南。可以换一个难度，或回到全部分类。</p></div>`
        }
      </section>
    `;
    document.title = current ? `${categoryMap[current].name} | 修一下` : "分类 | 修一下";
  }

  function updateStepProgress(guideId, total) {
    const done = doneSteps(guideId).filter((index) => index >= 0 && index < total).length;
    const label = document.getElementById("step-progress-label");
    const bar = document.getElementById("step-progress");
    if (label) label.textContent = `已完成 ${done} / ${total} 步`;
    if (bar) {
      bar.max = total;
      bar.value = done;
      bar.textContent = `${done} / ${total}`;
    }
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
    const done = new Set(doneSteps(id));
    const relatedPlans = (data.strategies || []).filter((plan) => (plan.guides || []).includes(id));
    main.innerHTML = `
      <article class="guide-hero">
        <a class="back-link" href="#/c/${guide.category}" data-nav>返回${escapeHtml(category.name)}</a>
        <h1 class="page-title">${escapeHtml(guide.title)}</h1>
        <p class="lede">${escapeHtml(guide.summary)}</p>
        <div class="meta-row">
          <span class="pill">${escapeHtml(category.name)}</span>
          ${difficultyPill(guide)}
          <span class="pill">${guide.minutes} 分钟</span>
        </div>
        <div class="toolbar">
          <button class="btn" type="button" data-save="${guide.id}">${saved ? "已收藏" : "收藏这篇"}</button>
          <button class="btn secondary" type="button" data-reset-steps="${guide.id}">清除步骤进度</button>
        </div>
        <nav class="jump-row" aria-label="本页段落">
          <button type="button" data-jump="sec-judge">先判断</button>
          <button type="button" data-jump="sec-tools">准备工具</button>
          <button type="button" data-jump="sec-steps">处理步骤</button>
          <button type="button" data-jump="sec-stop">停手条件</button>
        </nav>
      </article>
      <section class="section notice">
        <h2>安全提醒</h2>
        <ul class="plain-list">${guide.safety.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
      </section>
      <section class="section panel" id="sec-judge">
        <h2>先判断</h2>
        <ul class="plain-list">${guide.diagnose.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
      </section>
      <section class="section panel" id="sec-tools">
        <h2>准备工具</h2>
        <div class="tool-list">${
          guide.tools.length
            ? guide.tools.map((item) => `<span class="pill">${escapeHtml(item)}</span>`).join("")
            : "<p class='muted'>这篇以观察和设置检查为主，通常不需要额外工具。</p>"
        }</div>
      </section>
      <section class="section panel" id="sec-steps">
        <h2>处理步骤</h2>
        <div class="progress-block">
          <p id="step-progress-label">已完成 ${done.size} / ${guide.steps.length} 步</p>
          <progress id="step-progress" max="${guide.steps.length}" value="${done.size}">${done.size} / ${guide.steps.length}</progress>
        </div>
        ${
          done.size === guide.steps.length
            ? `<p class="done-banner">步骤已勾完。若仍异常，先看下面的停手条件。</p>`
            : ""
        }
        <ol class="steps">
          ${guide.steps
            .map((step, index) => {
              const checked = done.has(index);
              const inputId = `step-${guide.id}-${index}`;
              return `<li class="${checked ? "is-done" : ""}">
                <h3>${escapeHtml(step.title)}</h3>
                <p>${escapeHtml(step.detail)}</p>
                <label class="step-check" for="${inputId}">
                  <input id="${inputId}" type="checkbox" data-step-guide="${guide.id}" data-step-index="${index}" ${checked ? "checked" : ""}>
                  这一步做完了
                </label>
              </li>`;
            })
            .join("")}
        </ol>
      </section>
      <section class="section notice stop" id="sec-stop">
        <h2>这些情况请停手</h2>
        <ul class="plain-list">${guide.stopIf.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
      </section>
      ${
        relatedPlans.length
          ? `<section class="section"><div class="section-head"><h2>相关方略</h2></div><div class="plan-grid">${relatedPlans.map(planCard).join("")}</div></section>`
          : ""
      }
      <section class="section">
        <div class="section-head"><h2>相关问题</h2></div>
        <div class="card-grid">${guide.related.map((relatedId) => guideMap[relatedId]).filter(Boolean).map(guideCard).join("")}</div>
      </section>
    `;
    document.title = `${guide.title} | 修一下`;
  }

  function renderPlans(query) {
    const needle = String(query || "").trim().toLowerCase();
    const plans = (data.strategies || []).filter((plan) => {
      if (!needle) return true;
      const haystack = [plan.title, plan.when, ...(plan.aliases || [])].join(" ").toLowerCase();
      return haystack.includes(needle);
    });
    main.innerHTML = `
      <h1 class="page-title">方略</h1>
      <p class="lede">先按顺序判断，再打开对应指南。方略只写排查次序，具体动手步骤在指南里。</p>
      <search class="search">
        <form action="#/plans" method="get" data-plan-search>
          <label for="plan-q">筛选方略，例如“漏水”</label>
          <div class="search-row">
            <input id="plan-q" name="q" type="search" value="${escapeHtml(query || "")}" autocomplete="off" enterkeyhint="search">
            <button class="btn" type="submit">筛选</button>
          </div>
        </form>
      </search>
      <section class="section">
        <div class="section-head"><h2>${plans.length} 条方略</h2></div>
        ${
          plans.length
            ? `<div class="plan-grid">${plans.map(planCard).join("")}</div>`
            : `<div class="empty"><p>没有匹配的方略。可以换一个更短的词，比如“漏水”“没电”。</p></div>`
        }
      </section>
    `;
    document.title = "方略 | 修一下";
  }

  function renderPlan(id) {
    const plan = strategyMap[id];
    if (!plan) {
      renderMissing();
      return;
    }
    const guides = (plan.guides || []).map((guideId) => guideMap[guideId]).filter(Boolean);
    main.innerHTML = `
      <article class="plan-hero">
        <a class="back-link" href="#/plans" data-nav>返回方略</a>
        <p class="kicker">排查次序</p>
        <h1 class="page-title">${escapeHtml(plan.title)}</h1>
        <p class="lede">${escapeHtml(plan.when)}</p>
      </article>
      <section class="section">
        <div class="section-head"><h2>按这个顺序做</h2></div>
        <ol class="order-list">${plan.order.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ol>
      </section>
      <section class="section notice">
        <h2>不要这样做</h2>
        <ul class="plain-list">${plan.avoid.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
      </section>
      <section class="section">
        <div class="section-head"><h2>接着看这些指南</h2></div>
        <div class="card-grid">${guides.map(guideCard).join("")}</div>
      </section>
    `;
    document.title = `${plan.title} | 修一下`;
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
            : `<div class="empty"><p>还没有收藏。打开一篇指南后，可以点“收藏这篇”。</p><p><a class="btn" href="#/browse" data-nav>去分类看看</a></p></div>`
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
      <h1 class="page-title">没有找到这篇内容</h1>
      <p class="lede">链接可能已经失效。可以回到首页重新查询。</p>
      <p><a class="btn" href="#/" data-nav>回到首页</a></p>
    `;
    document.title = "未找到 | 修一下";
  }

  function setActiveTab(route) {
    const tab = route.parts[0] === "saved"
      ? "saved"
      : route.parts[0] === "plans" || route.parts[0] === "p"
        ? "plans"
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
      renderBrowse("", route.params.get("level") || "");
    } else if (route.parts[0] === "c") {
      renderBrowse(route.parts[1] || "", route.params.get("level") || "");
    } else if (route.parts[0] === "g") {
      renderGuide(route.parts[1] || "");
    } else if (route.path === "/plans") {
      renderPlans(route.params.get("q") || "");
    } else if (route.parts[0] === "p") {
      renderPlan(route.parts[1] || "");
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
    const planForm = event.target.closest("[data-plan-search]");
    if (planForm) {
      event.preventDefault();
      const query = String(new FormData(planForm).get("q") || "").trim();
      navigate(query ? `#/plans?q=${encodeURIComponent(query)}` : "#/plans");
      return;
    }
    const form = event.target.closest("[data-search]");
    if (!form) return;
    event.preventDefault();
    const query = String(new FormData(form).get("q") || "").trim();
    if (!query) {
      navigate("#/");
      return;
    }
    rememberQuery(query);
    navigate(`#/search?q=${encodeURIComponent(query)}`);
  });

  document.addEventListener("click", (event) => {
    const saveButton = event.target.closest("[data-save]");
    if (saveButton) {
      const id = saveButton.getAttribute("data-save");
      const saved = toggleSaved(id);
      saveButton.textContent = saved ? "已收藏" : "收藏这篇";
      return;
    }
    const resetButton = event.target.closest("[data-reset-steps]");
    if (resetButton) {
      const id = resetButton.getAttribute("data-reset-steps");
      writeDoneSteps(id, []);
      renderGuide(id);
      return;
    }
    const clearQueries = event.target.closest("[data-clear-queries]");
    if (clearQueries) {
      writeList(queryKey, []);
      renderHome();
      return;
    }
    const jump = event.target.closest("[data-jump]");
    if (jump) {
      const target = document.getElementById(jump.getAttribute("data-jump"));
      if (target) {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      }
    }
  });

  document.addEventListener("change", (event) => {
    const box = event.target.closest("[data-step-guide]");
    if (!box) return;
    const id = box.getAttribute("data-step-guide");
    const index = Number(box.getAttribute("data-step-index"));
    const guide = guideMap[id];
    if (!guide || Number.isNaN(index)) return;
    const next = new Set(doneSteps(id));
    if (box.checked) next.add(index);
    else next.delete(index);
    writeDoneSteps(id, [...next].sort((a, b) => a - b));
    const item = box.closest("li");
    if (item) item.classList.toggle("is-done", box.checked);
    updateStepProgress(id, guide.steps.length);
    const bannerHost = document.getElementById("sec-steps");
    const existing = bannerHost && bannerHost.querySelector(".done-banner");
    const finished = next.size === guide.steps.length;
    if (bannerHost && finished && !existing) {
      const banner = document.createElement("p");
      banner.className = "done-banner";
      banner.textContent = "步骤已勾完。若仍异常，先看下面的停手条件。";
      const list = bannerHost.querySelector(".steps");
      bannerHost.insertBefore(banner, list);
    } else if (existing && !finished) {
      existing.remove();
    }
  });

  window.addEventListener("hashchange", render);
  if (!location.hash) {
    location.replace("#/");
  } else {
    render();
  }
})();
