// pages/admin/finance.js
const util = require('../../utils/util.js')
const config = require('../../config.js')
const app = getApp()

Page({
  data: {
    stats: {},
    startDate: '',
    endDate: '',
    loading: true
  },

  onLoad: function () {
    if (app.globalData.userRole !== 'admin') {
      util.showError('您没有管理员权限')
      setTimeout(() => wx.navigateBack(), 1500)
      return
    }
    this.loadData()
  },

  onShow: function () {
    if (app.globalData.openid) {
      this.loadData()
    }
  },

  // 加载数据
  loadData: async function (startDate, endDate) {
    util.showLoading()
    try {
      const result = await util.callFunction('stats', {
        action: 'getFinanceStats',
        startDate,
        endDate
      })

      this.setData({
        stats: result.data || {},
        startDate: result.data?.startDate || '',
        endDate: result.data?.endDate || '',
        loading: false
      })
    } catch (err) {
      util.showError('加载数据失败')
      this.setData({ loading: false })
    } finally {
      util.hideLoading()
    }
  },

  // 开始时间选择
  onStartDateChange: function (e) {
    this.setData({ startDate: e.detail.value })
  },

  // 结束时间选择
  onEndDateChange: function (e) {
    this.setData({ endDate: e.detail.value })
  },

  // 筛选数据
  onFilter: function () {
    this.loadData(this.data.startDate, this.data.endDate)
  },

  // 下拉刷新
  onPullDownRefresh: function () {
    this.loadData().then(() => wx.stopPullDownRefresh())
  }
})
