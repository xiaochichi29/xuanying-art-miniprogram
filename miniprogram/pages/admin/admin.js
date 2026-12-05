// pages/admin/admin.js
const util = require('../../utils/util.js')
const config = require('../../config.js')
const app = getApp()

const mockData = {
  stats: {
    totalStudents: 128,
    totalTeachers: 8,
    todayCheckin: 36,
    lowHoursCount: 12
  },
  recentStudents: [
    { _id: 'r001', name: '李雨桐', subject: '舞蹈', createTime: '2026-06-25' },
    { _id: 'r002', name: '张子轩', subject: '美术', createTime: '2026-06-24' },
    { _id: 'r003', name: '王诗涵', subject: '书法', createTime: '2026-06-23' },
    { _id: 'r004', name: '陈一诺', subject: '舞蹈', createTime: '2026-06-22' },
    { _id: 'r005', name: '刘子墨', subject: '美术', createTime: '2026-06-21' }
  ]
}

Page({
  data: {
    stats: {},
    recentStudents: [],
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
      stats: mockData.stats,
      recentStudents: mockData.recentStudents,
      loading: false
    })
  },

  // 检查权限
  checkRole: function () {
    const role = app.globalData.userRole
    if (role !== 'admin') {
      util.showError('您没有管理员权限')
      setTimeout(() => { wx.navigateBack() }, 1500)
    }
  },

  // 加载真实数据
  loadData: async function () {
    util.showLoading()
    try {
      const statsResult = await util.callFunction('stats', {
        action: 'getOverview'
      })

      const studentResult = await util.callFunction('student', {
        action: 'getRecentStudents',
        limit: 5
      })

      this.setData({
        stats: statsResult.data || {},
        recentStudents: studentResult.data || []
      })
    } catch (err) {
      util.showError('加载管理数据失败')
    } finally {
      util.hideLoading()
      this.setData({ loading: false })
    }
  },

  // 学员管理
  goStudentManage: function () {
    wx.navigateTo({
      url: '/pages/admin/student-list'
    })
  },

  // 班级管理
  goClassManage: function () {
    wx.navigateTo({ url: '/pages/admin/class-list' })
  },

  // 老师管理
  goTeacherManage: function () {
    wx.navigateTo({ url: '/pages/admin/teacher-list' })
  },

  // 课时卡管理
  goCardManage: function () {
    wx.navigateTo({ url: '/pages/admin/card-list' })
  },

  // 排课管理
  goScheduleManage: function () {
    wx.navigateTo({ url: '/pages/admin/schedule-list' })
  },

  // 套餐管理
  goPackageManage: function () {
    wx.navigateTo({ url: '/pages/admin/package-manage' })
  },

  // 优惠券管理
  goCouponManage: function () {
    wx.navigateTo({ url: '/pages/admin/coupon-manage' })
  },

  // 财务统计
  goFinance: function () {
    wx.navigateTo({ url: '/pages/admin/finance' })
  },

  // 校区展示管理
  goShowcaseManage: function () {
    wx.navigateTo({ url: '/pages/admin/showcase-manage' })
  },

  // 用户角色管理
  goUserManage: function () {
    wx.navigateTo({ url: '/pages/admin/user-manage' })
  },

  // 机构信息
  goOrgInfo: function () {
    wx.navigateTo({ url: '/pages/admin/org-info' })
  },

  // 系统参数
  goSystemConfig: function () {
    wx.navigateTo({ url: '/pages/admin/system-config' })
  },

  // 操作日志
  goOperationLogs: function () {
    wx.navigateTo({ url: '/pages/admin/operation-logs' })
  },

  // 系统工具
  goToSettings: function () {
    wx.navigateTo({ url: '/pages/profile/profile' })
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
