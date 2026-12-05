// pages/card-detail/card-detail.js
const util = require('../../utils/util.js')
const app = getApp()

Page({
  data: {
    cardId: '',
    cardInfo: null,
    transactions: [],
    loading: true,
    progressWidth: 0,
    usedHours: 0,
    progressStyle: ''
  },

  onLoad(options) {
    const { id } = options
    this.setData({ cardId: id })
    this.loadData()
  },

  onShow() {
    if (this.data.cardId) {
      this.loadData()
    }
  },

  async loadData() {
    util.showLoading()
    try {
      const cardResult = await util.callFunction('courseCard', {
        action: 'getCardDetail',
        cardId: this.data.cardId
      })

      const transResult = await util.callFunction('courseCard', {
        action: 'getCardTransactions',
        cardId: this.data.cardId
      })

      const cardInfo = cardResult.data || null
      let progressWidth = 0
      let usedHours = 0

      if (cardInfo && cardInfo.totalHours > 0) {
        usedHours = cardInfo.totalHours - cardInfo.remainingHours
        progressWidth = (cardInfo.remainingHours / cardInfo.totalHours) * 100
      }
      
      // 构建进度条样式字符串
      const progressStyle = `width: ${progressWidth}%`

      // 处理课时卡状态文本
      if (cardInfo) {
        cardInfo.statusText = cardInfo.status === 'active' ? '有效' : '已过期'
      }

      // 处理交易记录
      const transactions = (transResult.data || []).map(t => {
        return {
          ...t,
          formatDate: this.formatDate(t.createTime),
          typeText: this.getTransactionTypeText(t.type),
          hoursText: this.getHoursText(t)
        }
      })

      this.setData({
        cardInfo,
        transactions,
        loading: false,
        progressWidth,
        usedHours,
        progressStyle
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

  getTransactionTypeText(type) {
    const typeMap = {
      'create': '开卡',
      'consume': '消课',
      'refund': '退款',
      'adjust': '调整'
    }
    return typeMap[type] || type
  },

  getHoursText(item) {
    if (!item.hours) return ''
    if (item.type === 'consume') {
      return `-${item.hours} 课时`
    } else {
      return `+${item.hours} 课时`
    }
  },

  onPullDownRefresh() {
    this.loadData().then(() => wx.stopPullDownRefresh())
  }
})
