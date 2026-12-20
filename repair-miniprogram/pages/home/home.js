const lookup = require("../../utils/search");
const store = require("../../utils/store");
const nav = require("../../utils/nav");

Page({
  data: {
    large: false,
    query: "",
    guideCount: 0,
    resume: [],
    queries: [],
    plans: [],
    symptoms: [],
    categories: [],
    recent: []
  },
  onShow() {
    this.refresh();
  },
  refresh() {
    const data = lookup.data;
    const resume = data.guides
      .map((guide) => lookup.decorateGuide(guide, store))
      .filter((item) => item.done > 0 && item.done < item.total);
    const recent = store.readList(store.KEYS.recent).map((id) => lookup.guideMap[id]).filter(Boolean).map((guide) => lookup.decorateGuide(guide, store));
    this.setData({
      large: store.isLarge(),
      guideCount: data.guides.length,
      resume,
      queries: store.readList(store.KEYS.queries),
      plans: (data.strategies || []).slice(0, 4).map((plan) => ({
        id: plan.id,
        title: plan.title,
        count: (plan.guides || []).length
      })),
      symptoms: data.symptoms,
      categories: data.categories,
      recent
    });
  },
  onQuery(event) {
    this.setData({ query: event.detail.value });
  },
  onSearch() {
    const query = String(this.data.query || "").trim();
    if (!query) return;
    store.rememberQuery(query);
    nav.openSearch(query);
  },
  openQuery(event) {
    const query = event.currentTarget.dataset.q;
    store.rememberQuery(query);
    nav.openSearch(query);
  },
  clearQueries() {
    store.writeList(store.KEYS.queries, []);
    this.refresh();
  },
  openAsk() {
    nav.go("#/ask");
  },
  openPlans() {
    nav.go("#/plans");
  },
  openPlan(event) {
    nav.openPlan(event.currentTarget.dataset.id);
  },
  openGuide(event) {
    nav.openGuide(event.currentTarget.dataset.id);
  },
  openCategory(event) {
    nav.openCategory(event.currentTarget.dataset.id);
  },
  openSafety() {
    nav.go("#/safety");
  },
  onShareAppMessage() {
    return {
      title: "修一下：先查原因，再动手",
      path: "/pages/home/home"
    };
  }
});
