const lookup = require("../../utils/search");
const store = require("../../utils/store");
const nav = require("../../utils/nav");

Page({
  data: {
    large: false,
    category: "",
    level: "",
    categories: [],
    guides: []
  },
  onShow() {
    this.refresh();
  },
  refresh() {
    const category = this.data.category;
    const level = this.data.level;
    const guides = lookup.data.guides
      .filter((guide) => {
        if (category && guide.category !== category) return false;
        if (level && guide.difficulty !== level) return false;
        return true;
      })
      .map((guide) => lookup.decorateGuide(guide, store));
    this.setData({
      large: store.isLarge(),
      categories: lookup.data.categories,
      guides
    });
  },
  openCategory(event) {
    const id = event.currentTarget.dataset.id || "";
    if (!id) {
      this.setData({ category: "" });
      this.refresh();
      return;
    }
    nav.openCategory(id, this.data.level);
  },
  setLevel(event) {
    this.setData({ level: event.currentTarget.dataset.level || "" });
    this.refresh();
  },
  openGuide(event) {
    nav.openGuide(event.currentTarget.dataset.id);
  },
  onShareAppMessage() {
    return {
      title: "修一下分类",
      path: "/pages/browse/browse"
    };
  }
});
