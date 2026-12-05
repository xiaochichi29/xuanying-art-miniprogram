const util = require('../../utils/util.js')
const app = getApp()

Page({
  data: {
    reviews: [],
    loading: true
  },

  onLoad: function () {
    if (app.globalData.userRole !== 'teacher' && app.globalData.userRole !== 'admin') {
      util.showError('您没有老师权限')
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

  async loadData() {
    util.showLoading()
    try {
      const result = await util.callFunction('review', {
        action: 'getTeacherReviews'
      })
      
      const reviews = result.data || []
      // 格式化日期
      const formattedReviews = reviews.map(r => {
        const date = r.createTime ? new Date(r.createTime) : null
        return {
          ...r,
          formatDate: date ? this.formatDate(date) : '',
          stars: this.getStars(r.rating)
        }
      })
      
      this.setData({
        reviews: formattedReviews,
        loading: false
      })
    } catch (err) {
      util.showError('加载失败')
      this.setData({ loading: false })
    } finally {
      util.hideLoading()
    }
  },

  formatDate(date) {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const hour = String(date.getHours()).padStart(2, '0')
    const minute = String(date.getMinutes()).padStart(2, '0')
    return `${year}-${month}-${day} ${hour}:${minute}`
  },

  getStars(rating) {
    let stars = ''
    for (let i = 0; i < 5; i++) {
      stars += i < rating ? '★' : '☆'
    }
    return stars
  },

  // 查看学员详情
  goStudentDetail: function (e) {
    const studentId = e.currentTarget.dataset.studentId
    wx.navigateTo({
      url: `/pages/admin/student-detail?id=${studentId}`
    })
  },

  // 编辑点评
  goEdit: function (e) {
    const review = e.currentTarget.dataset.review
    wx.navigateTo({
      url: `/pages/review-edit?reviewId=${review._id}&studentId=${review.studentId}&studentName=${review.studentName}`
    })
  },

  // 写点评
  goAdd: function () {
    wx.navigateTo({
      url: '/pages/teacher/students'
    })
  },

  // 预览图片
  previewImage: function (e) {
    const url = e.currentTarget.dataset.url
    wx.previewImage({
      urls: [url]
    })
  },

  onPullDownRefresh() {
    this.loadData().then(() => wx.stopPullDownRefresh())
  }
})
