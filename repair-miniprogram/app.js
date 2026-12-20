App({
  globalData: {
    large: false
  },
  onLaunch() {
    try {
      this.globalData.large = wx.getStorageSync("xiuyixia.text") === "large";
    } catch (error) {
      this.globalData.large = false;
    }
  }
});
