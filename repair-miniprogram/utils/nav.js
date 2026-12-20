const TABS = {
  home: "/pages/home/home",
  plans: "/pages/plans/plans",
  browse: "/pages/browse/browse",
  mine: "/pages/mine/mine"
};

function fromHash(href) {
  const raw = String(href || "").replace(/^#/, "");
  const partsAndQuery = raw.split("?");
  const path = partsAndQuery[0] || "/";
  const query = partsAndQuery[1] || "";
  const parts = path.split("/").filter(Boolean);
  if (!parts.length) return { tab: TABS.home };
  if (parts[0] === "g" && parts[1]) return { page: "/pages/guide/guide?id=" + parts[1] };
  if (parts[0] === "p" && parts[1]) return { page: "/pages/plan/plan?id=" + parts[1] };
  if (parts[0] === "ask") return { page: "/pages/ask/ask?id=" + (parts[1] || "start") };
  if (parts[0] === "c" && parts[1]) {
    return { page: "/pages/category/category?id=" + parts[1] + (query ? "&" + query : "") };
  }
  if (parts[0] === "search") return { page: "/pages/search/search" + (query ? "?" + query : "") };
  if (parts[0] === "plans") return { tab: TABS.plans };
  if (parts[0] === "browse") return { tab: TABS.browse };
  if (parts[0] === "saved") return { tab: TABS.mine };
  if (parts[0] === "safety") return { page: "/pages/safety/safety" };
  return { tab: TABS.home };
}

function go(href) {
  const target = fromHash(href);
  if (target.tab) {
    wx.switchTab({ url: target.tab });
    return;
  }
  wx.navigateTo({ url: target.page });
}

function openGuide(id) {
  wx.navigateTo({ url: "/pages/guide/guide?id=" + id });
}

function openPlan(id) {
  wx.navigateTo({ url: "/pages/plan/plan?id=" + id });
}

function openSearch(query) {
  wx.navigateTo({ url: "/pages/search/search?q=" + encodeURIComponent(query || "") });
}

function openCategory(id, level) {
  const extra = level ? "&level=" + encodeURIComponent(level) : "";
  wx.navigateTo({ url: "/pages/category/category?id=" + (id || "") + extra });
}

module.exports = {
  TABS,
  fromHash,
  go,
  openGuide,
  openPlan,
  openSearch,
  openCategory
};
