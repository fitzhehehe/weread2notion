const store = require("../../utils/store");

Page({
  data: {
    large: false
  },
  onShow() {
    this.setData({ large: store.isLarge() });
  },
  onShareAppMessage() {
    return {
      title: "修一下安全须知",
      path: "/pages/safety/safety"
    };
  }
});
