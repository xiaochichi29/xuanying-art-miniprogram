// pages/review-list.js
const util = require('../utils/util.js')
const config = require('../config.js')
const app = getApp()

Page({
  data: {
    studentId: '',
    studentName: '',
    reviews: [],
    loading: true
  },

  onLoad: function (options) {
    const { studentId, studentName } = options
    this.setData({ studentId, studentName })
    this.loadData()
  },

  onShow: function () {
    if (this.data.studentId) {
      this.loadData()
    }
  },

  // 加载点评数据
  loadData: async function () {
    util.showLoading()
    try {
      const result = await util.callFunction('review', {
        action: 'getStudentReviews',
        studentId: this.data.studentId
      })
      
      // 格式化日期
      const reviews = (result.data || []).map(r => {
        const date = r.createTime ? new Date(r.createTime) : null
        return {
          ...r,
          formatDate: date ? this.formatDate(date) : '',
          stars: this.getStars(r.rating)
        }
      })
      
      this.setData({
        reviews,
        loading: false
      })
    } catch (err) {
      util.showError('加载失败')
      this.setData({ loading: false })
    } finally {
      util.hideLoading()
    }
  },

  // 格式化日期
  formatDate: function (date) {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const hour = String(date.getHours()).padStart(2, '0')
    const minute = String(date.getMinutes()).padStart(2, '0')
    return `${year}-${month}-${day} ${hour}:${minute}`
  },

  // 获取星星字符串
  getStars: function (rating) {
    let stars = ''
    for (let i = 0; i < 5; i++) {
      stars += i < rating ? '★' : '☆'
    }
    return stars
  },

  // 预览图片
  previewImage: function (e) {
    const { url } = e.currentTarget.dataset
    wx.previewImage({
      urls: [url]
    })
  },

  // 下拉刷新
  onPullDownRefresh: function () {
    this.loadData().then(() => wx.stopPullDownRefresh())
  }
})
