const lookup = require("../../utils/search");
const store = require("../../utils/store");
const nav = require("../../utils/nav");

Page({
  data: {
    large: false,
    guide: null,
    saved: false,
    fixed: false,
    tools: [],
    steps: [],
    doneCount: 0,
    plans: [],
    related: []
  },
  onLoad(options) {
    this.guideId = options.id || "";
    this.refresh();
  },
  onShow() {
    if (this.guideId) this.refresh();
  },
  refresh() {
    const guide = lookup.guideMap[this.guideId];
    if (!guide) {
      this.setData({ guide: null, large: store.isLarge() });
      wx.setNavigationBarTitle({ title: "未找到" });
      return;
    }
    store.rememberRecent(guide.id);
    const done = store.doneSteps(guide.id);
    const doneSet = {};
    done.forEach((index) => {
      doneSet[index] = true;
    });
    let nextIndex = -1;
    for (let index = 0; index < guide.steps.length; index += 1) {
      if (!doneSet[index]) {
        nextIndex = index;
        break;
      }
    }
    const checked = store.checkedTools(guide.id);
    const category = lookup.categoryMap[guide.category] || { name: "" };
    wx.setNavigationBarTitle({ title: guide.title });
    this.setData({
      large: store.isLarge(),
      guide: {
        id: guide.id,
        title: guide.title,
        summary: guide.summary,
        categoryName: category.name,
        difficulty: guide.difficulty,
        minutes: guide.minutes,
        safety: guide.safety,
        diagnose: guide.diagnose,
        stopIf: guide.stopIf
      },
      saved: store.readList(store.KEYS.saved).indexOf(guide.id) >= 0,
      fixed: store.readList(store.KEYS.fixed).indexOf(guide.id) >= 0,
      tools: (guide.tools || []).map((name) => ({
        name,
        checked: checked.indexOf(name) >= 0
      })),
      steps: guide.steps.map((step, index) => ({
        index,
        title: step.title,
        detail: step.detail,
        done: !!doneSet[index],
        next: index === nextIndex
      })),
      doneCount: done.filter((index) => index >= 0 && index < guide.steps.length).length,
      plans: (lookup.data.strategies || [])
        .filter((plan) => (plan.guides || []).indexOf(guide.id) >= 0)
        .map((plan) => ({ id: plan.id, title: plan.title, when: plan.when })),
      related: (guide.related || []).map((id) => lookup.guideMap[id]).filter(Boolean).map((item) => lookup.decorateGuide(item, store))
    });
  },
  toggleSave() {
    store.toggleSaved(this.guideId);
    this.refresh();
  },
  toggleFixed() {
    store.toggleFixed(this.guideId);
    this.refresh();
  },
  resetSteps() {
    store.writeDoneSteps(this.guideId, []);
    this.refresh();
  },
  toggleTool(event) {
    const name = event.currentTarget.dataset.name;
    const current = store.checkedTools(this.guideId);
    const next = current.indexOf(name) >= 0 ? current.filter((item) => item !== name) : current.concat([name]);
    store.writeCheckedTools(this.guideId, next);
    this.refresh();
  },
  toggleStep(event) {
    const index = Number(event.currentTarget.dataset.index);
    const guide = lookup.guideMap[this.guideId];
    if (!guide || Number.isNaN(index)) return;
    const current = store.doneSteps(this.guideId);
    const next = current.indexOf(index) >= 0 ? current.filter((item) => item !== index) : current.concat([index]);
    next.sort((a, b) => a - b);
    store.writeDoneSteps(this.guideId, next);
    this.refresh();
  },
  jump(event) {
    const id = event.currentTarget.dataset.id;
    wx.pageScrollTo({
      selector: "#" + id,
      duration: 240
    });
  },
  openPlan(event) {
    nav.openPlan(event.currentTarget.dataset.id);
  },
  openGuide(event) {
    nav.openGuide(event.currentTarget.dataset.id);
  },
  goHome() {
    wx.switchTab({ url: "/pages/home/home" });
  },
  onShareAppMessage() {
    const guide = this.data.guide;
    return {
      title: guide ? guide.title : "修一下",
      path: guide ? "/pages/guide/guide?id=" + guide.id : "/pages/home/home"
    };
  }
});
