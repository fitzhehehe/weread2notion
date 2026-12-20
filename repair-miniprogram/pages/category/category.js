const lookup = require("../../utils/search");
const store = require("../../utils/store");
const nav = require("../../utils/nav");

Page({
  data: {
    large: false,
    id: "",
    name: "",
    blurb: "",
    level: "",
    guides: []
  },
  onLoad(options) {
    this.categoryId = options.id || "";
    this.level = options.level ? decodeURIComponent(options.level) : "";
    this.refresh();
  },
  onShow() {
    if (this.categoryId) this.refresh();
  },
  refresh() {
    const category = lookup.categoryMap[this.categoryId];
    if (!category) {
      this.setData({ name: "没有找到这个分类", blurb: "", guides: [], large: store.isLarge() });
      return;
    }
    const level = this.level === "简单" || this.level === "中等" ? this.level : "";
    const guides = lookup.data.guides
      .filter((guide) => guide.category === category.id && (!level || guide.difficulty === level))
      .map((guide) => lookup.decorateGuide(guide, store));
    wx.setNavigationBarTitle({ title: category.name });
    this.setData({
      large: store.isLarge(),
      id: category.id,
      name: category.name,
      blurb: category.blurb,
      level,
      guides
    });
  },
  setLevel(event) {
    this.level = event.currentTarget.dataset.level || "";
    this.refresh();
  },
  openGuide(event) {
    nav.openGuide(event.currentTarget.dataset.id);
  },
  onShareAppMessage() {
    return {
      title: this.data.name || "修一下分类",
      path: "/pages/category/category?id=" + (this.data.id || "")
    };
  }
});
