const lookup = require("../../utils/search");
const store = require("../../utils/store");
const nav = require("../../utils/nav");

Page({
  data: {
    large: false,
    query: "",
    plans: []
  },
  onShow() {
    this.refresh(this.data.query);
  },
  refresh(query) {
    const needle = String(query || "").trim().toLowerCase();
    const plans = (lookup.data.strategies || [])
      .filter((plan) => {
        if (!needle) return true;
        const haystack = [plan.title, plan.when].concat(plan.aliases || []).join(" ").toLowerCase();
        return haystack.indexOf(needle) >= 0;
      })
      .map((plan) => ({
        id: plan.id,
        title: plan.title,
        when: plan.when,
        count: (plan.guides || []).length
      }));
    this.setData({
      large: store.isLarge(),
      query: query || "",
      plans
    });
  },
  onQuery(event) {
    this.setData({ query: event.detail.value });
  },
  onFilter() {
    this.refresh(this.data.query);
  },
  openPlan(event) {
    nav.openPlan(event.currentTarget.dataset.id);
  },
  onShareAppMessage() {
    return {
      title: "修一下方略",
      path: "/pages/plans/plans"
    };
  }
});
