const lookup = require("../../utils/search");
const store = require("../../utils/store");
const nav = require("../../utils/nav");

Page({
  data: {
    large: false,
    plan: null,
    guides: []
  },
  onLoad(options) {
    this.planId = options.id || "";
    this.refresh();
  },
  onShow() {
    if (this.planId) this.refresh();
  },
  refresh() {
    const plan = lookup.strategyMap[this.planId];
    if (!plan) {
      this.setData({ plan: null, guides: [], large: store.isLarge() });
      return;
    }
    wx.setNavigationBarTitle({ title: plan.title });
    this.setData({
      large: store.isLarge(),
      plan: {
        id: plan.id,
        title: plan.title,
        when: plan.when,
        order: plan.order,
        avoid: plan.avoid
      },
      guides: (plan.guides || []).map((id) => lookup.guideMap[id]).filter(Boolean).map((guide) => lookup.decorateGuide(guide, store))
    });
  },
  openGuide(event) {
    nav.openGuide(event.currentTarget.dataset.id);
  },
  goPlans() {
    wx.switchTab({ url: "/pages/plans/plans" });
  },
  onShareAppMessage() {
    const plan = this.data.plan;
    return {
      title: plan ? plan.title : "修一下方略",
      path: plan ? "/pages/plan/plan?id=" + plan.id : "/pages/plans/plans"
    };
  }
});
