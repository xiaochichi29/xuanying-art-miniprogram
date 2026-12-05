const util = require('../../utils/util.js')
const app = getApp()

Page({
  data: {
    students: [],
    classes: [],
    classPickerRange: ['全部班级'],
    selectedClassId: '',
    selectedClassIndex: 0,
    keyword: '',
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

  // 加载数据
  loadData: async function () {
    util.showLoading()
    try {
      // 加载班级列表
      const classesResult = await util.callFunction('schedule', {
        action: 'getAllClasses'
      })

      const classes = classesResult.data || []
      const classPickerRange = ['全部班级', ...classes.map(c => c.name)]

      // 加载学员列表
      const studentsResult = await util.callFunction('student', {
        action: 'getAllStudents',
        classId: this.data.selectedClassId,
        keyword: this.data.keyword
      })

      this.setData({
        classes,
        classPickerRange,
        students: studentsResult.data || [],
        loading: false
      })
    } catch (err) {
      util.showError('加载数据失败')
    } finally {
      util.hideLoading()
      this.setData({ loading: false })
    }
  },

  // 搜索
  onSearch: function (e) {
    this.setData({ keyword: e.detail.value })
    this.loadData()
  },

  // 班级筛选
  onClassChange: function (e) {
    const index = parseInt(e.detail.value)
    const classId = index === 0 ? '' : this.data.classes[index - 1]?._id
    this.setData({
      selectedClassId: classId,
      selectedClassIndex: index
    })
    this.loadData()
  },

  // 查看详情
  goDetail: function (e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/admin/student-detail?id=${id}`
    })
  },

  // 跳转到写点评
  goReview: function (e) {
    const student = e.currentTarget.dataset.student
    wx.navigateTo({
      url: `/pages/review-edit?studentId=${student._id}&studentName=${student.name}`
    })
  },

  // 下拉刷新
  onPullDownRefresh: function () {
    this.loadData().then(() => wx.stopPullDownRefresh())
  }
})
