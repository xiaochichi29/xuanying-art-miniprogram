// pages/teacher/teacher.js
const util = require('../../utils/util.js')
const config = require('../../config.js')
const app = getApp()

const mockData = {
  teacherInfo: {
    name: '王老师',
    subject: '中国舞',
    phone: '138****8888'
  },
  weekStats: {
    totalClasses: 15,
    totalStudents: 45,
    attendanceRate: 92,
    absentCount: 4
  },
  todayClasses: [
    {
      _id: 'mock_t1',
      courseName: '中国舞启蒙课',
      startTime: '09:00',
      endTime: '10:30',
      className: '舞蹈启蒙1班',
      studentCount: 12,
      classroom: '1号舞蹈教室',
      checkinStatus: 'completed'
    },
    {
      _id: 'mock_t2',
      courseName: '中国舞进阶课',
      startTime: '14:00',
      endTime: '15:30',
      className: '舞蹈进阶2班',
      studentCount: 15,
      classroom: '1号舞蹈教室',
      checkinStatus: 'pending'
    },
    {
      _id: 'mock_t3',
      courseName: '少儿舞蹈考级班',
      startTime: '16:00',
      endTime: '17:30',
      className: '考级1班',
      studentCount: 10,
      classroom: '2号舞蹈教室',
      checkinStatus: 'pending'
    }
  ]
}

Page({
  data: {
    teacherInfo: null,
    todayClasses: [],
    weekStats: {},
    loading: true,
    showSwitchRole: true
  },

  onLoad: function () {
    if (config.USE_MOCK) {
      this.loadMockData()
    } else {
      this.checkRole()
    }
  },

  onShow: function () {
    if (config.USE_MOCK) {
      this.loadMockData()
    } else if (app.globalData.openid) {
      this.loadData()
    }
  },

  // 加载模拟数据
  loadMockData: function () {
    this.setData({
      teacherInfo: mockData.teacherInfo,
      todayClasses: mockData.todayClasses,
      weekStats: mockData.weekStats,
      loading: false
    })
  },

  // 检查权限
  checkRole: function () {
    const role = app.globalData.userRole
    if (role !== 'teacher' && role !== 'admin') {
      util.showError('您没有老师权限')
      setTimeout(() => { wx.navigateBack() }, 1500)
    }
  },

  // 加载真实数据
  loadData: async function () {
    util.showLoading()
    try {
      const today = util.formatDate(new Date())
      const scheduleResult = await util.callFunction('schedule', {
        action: 'getTeacherSchedule',
        date: today
      })

      const weekRange = util.getWeekRange()
      const statsResult = await util.callFunction('stats', {
        action: 'getTeacherWeekStats',
        startDate: weekRange.start,
        endDate: weekRange.end
      })

      this.setData({
        todayClasses: scheduleResult.data || [],
        weekStats: statsResult.data || {}
      })
    } catch (err) {
      util.showError('加载老师数据失败')
    } finally {
      util.hideLoading()
      this.setData({ loading: false })
    }
  },

  // 去点名
  goCheckin: function (e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({
      url: '/pages/checkin/checkin?scheduleId=' + id
    })
  },

  // 查看学员列表
  goStudents: function () {
    wx.navigateTo({ url: '/pages/teacher/students' })
  },

  // 查看课表
  goSchedule: function () {
    wx.switchTab({ url: '/pages/schedule/schedule' })
  },

  // 考勤记录
  goAttendance: function () {
    wx.navigateTo({ url: '/pages/teacher/attendance' })
  },

  // 课堂点评
  goReview: function () {
    wx.navigateTo({ url: '/pages/teacher/reviews' })
  },

  // 下拉刷新
  onPullDownRefresh: function () {
    if (config.USE_MOCK) {
      wx.stopPullDownRefresh()
      return
    }
    this.loadData().then(() => wx.stopPullDownRefresh())
  },
  
  // 切换角色
  switchRole: function () {
    const roles = ['parent', 'teacher', 'admin']
    const currentIndex = roles.indexOf(app.globalData.userRole)
    const nextRole = roles[(currentIndex + 1) % roles.length]

    // 更新全局数据
    app.globalData.userRole = nextRole

    // 直接跳转到对应角色的首页
    app.redirectToRoleHome()

    const roleNames = { parent: '家长端', teacher: '老师端', admin: '管理员端' }
    util.showSuccess(`已切换到${roleNames[nextRole]}`)
  }
})