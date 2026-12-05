const util = require('../../utils/util.js')
const app = getApp()

Page({
  data: {
    currentTab: 0,
    tabs: ['可用', '已使用', '已过期'],
    myCoupons: [],
    filteredCoupons: [],
    loading: true
  },

  onLoad() {
    this.loadData()
  },

  onShow() {
    if (app.globalData.openid) {
      this.loadData()
    }
  },

  async loadData() {
    util.showLoading()
    try {
      const result = await util.callFunction('marketing', {
        action: 'getMyCoupons'
      })
      
      this.setData({
        myCoupons: result.data || [],
        loading: false
      })
      
      this.filterCoupons()
    } catch (err) {
      util.showError('加载失败')
      this.setData({ loading: false })
    } finally {
      util.hideLoading()
    }
  },

  switchTab(e) {
    const index = e.currentTarget.dataset.index
    this.setData({ currentTab: index })
    this.filterCoupons()
  },

  filterCoupons() {
    const { currentTab, myCoupons } = this.data
    let filtered = []
    
    switch (currentTab) {
      case 0:
        filtered = myCoupons.filter(c => c.status === 'unused')
        break
      case 1:
        filtered = myCoupons.filter(c => c.status === 'used')
        break
      case 2:
        filtered = myCoupons.filter(c => c.status === 'expired')
        break
    }
    
    this.setData({ filteredCoupons: filtered })
  },

  onGoBuy() {
    wx.navigateTo({ url: '/pages/package-buy/package-buy' })
  },

  onPullDownRefresh() {
    this.loadData().then(() => wx.stopPullDownRefresh())
  }
})
