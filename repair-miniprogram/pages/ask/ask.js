const lookup = require("../../utils/search");
const store = require("../../utils/store");
const nav = require("../../utils/nav");

Page({
  data: {
    large: false,
    node: null
  },
  onLoad(options) {
    this.nodeId = options.id || "start";
    this.refresh();
  },
  onShow() {
    this.setData({ large: store.isLarge() });
  },
  refresh() {
    const node = lookup.triageMap[this.nodeId] || lookup.triageMap.start;
    if (!node) {
      this.setData({ node: null, large: store.isLarge() });
      return;
    }
    wx.setNavigationBarTitle({ title: node.title });
    this.setData({
      large: store.isLarge(),
      node: {
        id: node.id,
        title: node.title,
        hint: node.hint,
        choices: node.choices
      }
    });
  },
  choose(event) {
    const choice = this.data.node.choices[event.currentTarget.dataset.index];
    if (!choice) return;
    if (choice.next) {
      wx.navigateTo({ url: "/pages/ask/ask?id=" + choice.next });
      return;
    }
    nav.go(choice.href);
  },
  openStop() {
    nav.go("#/p/stop");
  },
  goHome() {
    wx.switchTab({ url: "/pages/home/home" });
  },
  onShareAppMessage() {
    return {
      title: "修一下：说不清故障时先问答",
      path: "/pages/ask/ask?id=start"
    };
  }
});
