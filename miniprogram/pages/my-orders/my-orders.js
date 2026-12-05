// pages/my-orders/my-orders.js
const util = require('../../utils/util.js')
const app = getApp()

Page({
  data: {
    orders: [],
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
      const result = await util.callFunction('package', {
        action: 'getMyOrders'
      })

      const orders = (result.data || []).map(o => ({
        ...o,
        formatDate: this.formatDate(o.createTime),
        statusText: this.getStatusText(o.status)
      }))

      this.setData({
        orders,
        loading: false
      })
    } catch (err) {
      console.error('加载失败:', err)
      util.showError('加载失败')
      this.setData({ loading: false })
    } finally {
      util.hideLoading()
    }
  },

  formatDate(dateStr) {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const hour = String(date.getHours()).padStart(2, '0')
    const minute = String(date.getMinutes()).padStart(2, '0')
    return `${year}-${month}-${day} ${hour}:${minute}`
  },

  getStatusText(status) {
    const statusMap = {
      'pending': '待支付',
      'paid': '已支付',
      'cancelled': '已取消',
      'refunded': '已退款'
    }
    return statusMap[status] || status
  },

  onPullDownRefresh() {
    this.loadData().then(() => wx.stopPullDownRefresh())
  }
})
