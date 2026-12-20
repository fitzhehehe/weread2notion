const lookup = require("../../utils/search");
const store = require("../../utils/store");
const nav = require("../../utils/nav");

Page({
  data: {
    large: false,
    query: "",
    guides: [],
    plans: [],
    symptoms: []
  },
  onLoad(options) {
    const query = decodeURIComponent(options.q || "");
    this.runSearch(query);
  },
  onShow() {
    this.setData({ large: store.isLarge() });
  },
  runSearch(query) {
    const guides = lookup.searchGuides(query).map((guide) => lookup.decorateGuide(guide, store));
    const plans = lookup.searchStrategies(query).map((plan) => ({
      id: plan.id,
      title: plan.title,
      when: plan.when
    }));
    this.setData({
      large: store.isLarge(),
      query,
      guides,
      plans,
      symptoms: lookup.data.symptoms
    });
    wx.setNavigationBarTitle({ title: query ? query : "查询" });
  },
  onQuery(event) {
    this.setData({ query: event.detail.value });
  },
  onSearch() {
    const query = String(this.data.query || "").trim();
    if (!query) {
      wx.switchTab({ url: "/pages/home/home" });
      return;
    }
    store.rememberQuery(query);
    this.runSearch(query);
  },
  openQuery(event) {
    const query = event.currentTarget.dataset.q;
    store.rememberQuery(query);
    this.runSearch(query);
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
  onShareAppMessage() {
    const query = this.data.query;
    return {
      title: query ? "修一下：" + query : "修一下查询",
      path: "/pages/search/search?q=" + encodeURIComponent(query || "")
    };
  }
});
