const lookup = require("../../utils/search");
const store = require("../../utils/store");
const nav = require("../../utils/nav");

Page({
  data: {
    large: false,
    empty: true,
    resume: [],
    saved: [],
    fixed: []
  },
  onShow() {
    this.refresh();
  },
  refresh() {
    const resume = lookup.data.guides
      .map((guide) => lookup.decorateGuide(guide, store))
      .filter((item) => item.done > 0 && item.done < item.total);
    const saved = store.readList(store.KEYS.saved).map((id) => lookup.guideMap[id]).filter(Boolean).map((guide) => lookup.decorateGuide(guide, store));
    const fixed = store.readList(store.KEYS.fixed).map((id) => lookup.guideMap[id]).filter(Boolean).map((guide) => lookup.decorateGuide(guide, store));
    this.setData({
      large: store.isLarge(),
      resume,
      saved,
      fixed,
      empty: !resume.length && !saved.length && !fixed.length
    });
  },
  toggleText() {
    store.setLarge(!store.isLarge());
    this.refresh();
  },
  openSafety() {
    nav.go("#/safety");
  },
  openBrowse() {
    nav.go("#/browse");
  },
  openGuide(event) {
    nav.openGuide(event.currentTarget.dataset.id);
  },
  onShareAppMessage() {
    return {
      title: "修一下",
      path: "/pages/home/home"
    };
  }
});
