const util = require('../../utils/util.js')
const app = getApp()

Page({
  data: {
    currentTab: 0,
    tabs: ['全部', '已签到', '缺勤', '请假'],
    records: [],
    filteredRecords: [],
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
      // 先获取老师信息
      let teacherId = ''
      const teacherResult = await util.callFunction('teacher', {
        action: 'getMyInfo'
      })
      
      if (teacherResult.success && teacherResult.data) {
        teacherId = teacherResult.data._id
      }
      
      // 获取考勤记录（这里简单起见，获取全部，实际可以按老师筛选）
      const result = await util.callFunction('checkin', {
        action: 'getAllRecords',
        teacherId: teacherId
      })
      
      const records = result.data || []
      this.setData({
        records,
        loading: false
      })
      
      this.filterRecords()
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
    this.filterRecords()
  },

  filterRecords() {
    const { currentTab, records } = this.data
    let filtered = records
    
    switch (currentTab) {
      case 1: // 已签到
        filtered = records.filter(r => r.status === 'checked')
        break
      case 2: // 缺勤
        filtered = records.filter(r => r.status === 'absent')
        break
      case 3: // 请假
        filtered = records.filter(r => r.status === 'leave')
        break
    }
    
    this.setData({ filteredRecords: filtered })
  },

  // 查看学员详情
  goStudentDetail: function (e) {
    const studentId = e.currentTarget.dataset.studentId
    wx.navigateTo({
      url: `/pages/admin/student-detail?id=${studentId}`
    })
  },

  onPullDownRefresh() {
    this.loadData().then(() => wx.stopPullDownRefresh())
  }
})
