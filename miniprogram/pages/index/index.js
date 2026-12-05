// pages/index/index.js
const util = require('../../utils/util.js')
const config = require('../../config.js')
const app = getApp()

const mockData = {
  parent: {
    studentInfo: {
      _id: 'mock_student_001',
      name: '李雨桐',
      gender: 'female',
      subject: '中国舞',
      className: '舞蹈启蒙1班',
      status: 'active'
    },
    courseCards: [
      {
        _id: 'mock_card_001',
        cardName: '舞蹈48课时卡',
        totalHours: 48,
        usedHours: 12,
        remainingHours: 36,
        expireDate: '2027-06-01',
        status: 'active'
      },
      {
        _id: 'mock_card_002',
        cardName: '美术24课时卡',
        totalHours: 24,
        usedHours: 20,
        remainingHours: 4,
        expireDate: '2026-12-31',
        status: 'active',
        isExpiringSoon: true
      }
    ],
    todayClasses: [
      {
        _id: 'mock_schedule_001',
        courseName: '中国舞启蒙课',
        startTime: '16:00',
        endTime: '17:30',
        className: '舞蹈启蒙1班',
        teacherName: '王老师',
        classroom: '1号舞蹈教室'
      }
    ]
  },
  teacher: {
    todayClasses: [
      {
        _id: 'mock_schedule_001',
        courseName: '中国舞启蒙课',
        startTime: '09:00',
        endTime: '10:30',
        className: '舞蹈启蒙1班',
        studentCount: 12,
        classroom: '1号舞蹈教室',
        checkinStatus: 'pending'
      },
      {
        _id: 'mock_schedule_002',
        courseName: '中国舞进阶课',
        startTime: '14:00',
        endTime: '15:30',
        className: '舞蹈进阶2班',
        studentCount: 15,
        classroom: '1号舞蹈教室',
        checkinStatus: 'pending'
      },
      {
        _id: 'mock_schedule_003',
        courseName: '少儿舞蹈考级班',
        startTime: '16:00',
        endTime: '17:30',
        className: '考级1班',
        studentCount: 10,
        classroom: '2号舞蹈教室',
        checkinStatus: 'completed'
      }
    ]
  },
  admin: {
    stats: {
      totalStudents: 128,
      totalTeachers: 8,
      todayCheckin: 36,
      lowHours: 12
    },
    recentStudents: [
      { name: '李雨桐', subject: '舞蹈', createDate: '06-25' },
      { name: '张子轩', subject: '美术', createDate: '06-24' },
      { name: '王诗涵', subject: '书法', createDate: '06-23' },
      { name: '陈一诺', subject: '舞蹈', createDate: '06-22' },
      { name: '刘子墨', subject: '美术', createDate: '06-21' }
    ]
  }
}

Page({
  data: {
    userRole: 'parent',
    studentInfo: null,
    studentInfoName: '宝',
    courseCards: [],
    todayClasses: [],
    stats: {},
    recentStudents: [],
    loading: true,
    unreadCount: 0,
    currentDate: '',
    greetingText: '', // 欢迎语文本
    totalLessons: 0,
    remainingLessons: 0,
    lowBalance: false,
    showSwitchRole: true,
    quickActions: [
      { icon: '👶', name: '我的宝贝', path: '/pages/my-students/my-students', isTab: false },
      { icon: '🏛️', name: '校区展示', path: '/pages/showcase/showcase', isTab: false },
      { icon: '🛒', name: '在线购课', path: '/pages/package-buy/package-buy', isTab: false },
      { icon: '🎫', name: '优惠券', path: '/pages/my-coupons/my-coupons', isTab: false },
      { icon: '🎁', name: '推荐有礼', path: '/pages/recommend/recommend', isTab: false },
      { icon: '📅', name: '本周课表', path: '/pages/schedule/schedule', isTab: true },
      { icon: '💳', name: '课时卡', path: '/pages/student/student', isTab: true },
    ],
    adminActions: [
      { icon: '👥', name: '用户管理', color: '#722ed1' },
      { icon: '👦', name: '学员管理', color: '#4A90E2' },
      { icon: '🏫', name: '班级管理', color: '#13c2c2' },
      { icon: '👨‍🏫', name: '老师管理', color: '#52c41a' },
      { icon: '💳', name: '课时卡管理', color: '#faad16' },
      { icon: '📦', name: '套餐管理', color: '#ff6b6b' },
      { icon: '🎫', name: '优惠券管理', color: '#722ed1' },
      { icon: '📅', name: '排课管理', color: '#1890ff' },
      { icon: '💰', name: '财务统计', color: '#eb2f96' },
      { icon: '📊', name: '数据可视化', color: '#13c2c2' },
      { icon: '📤', name: '数据导出', color: '#ff4757' },
      { icon: '🎨', name: '内容管理', color: '#8c8c8c' }
    ]
  },

  onLoad: function () {
    this.checkRoleAndRedirect()
    this.initPage()
    this.setCurrentDate()
  },

  onShow: function () {
    this.checkRoleAndRedirect()
    if (config.USE_MOCK) {
      this.loadMockData()
    } else if (app.globalData.openid) {
      this.loadData()
    }
  },

  // 检查角色并重定向
  checkRoleAndRedirect: function() {
    const role = app.globalData.userRole
    if (role === 'teacher') {
      // 老师角色跳转到老师工作台
      wx.reLaunch({
        url: '/pages/teacher/teacher'
      })
    } else if (role === 'admin') {
        // 管理员角色跳转到管理后台
        wx.reLaunch({
          url: '/pages/admin/admin'
        })
    }
  },

  // 设置当前日期显示
  setCurrentDate: function() {
    const now = new Date()
    const year = now.getFullYear()
    const month = now.getMonth() + 1
    const day = now.getDate()
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    const weekday = weekdays[now.getDay()]
    
    this.setData({
      currentDate: `${year}年${month}月${day}日 ${weekday}`
    })
    
    // 同时设置欢迎语
    this.setGreetingText()
  },

  // 设置温暖的欢迎语
  setGreetingText: function() {
    const now = new Date()
    const hour = now.getHours()
    const greetings = [
      '✨ 今天的宝贝，又比昨天成长了一点',
      '🎨 每一次坚持，都在靠近梦想',
      '💃 艺术之路，我们一同前行',
      '🌟 每一份努力，都值得被看见',
      '🎵 今天也要加油呀，宝贝们',
      '🌈 用艺术点亮每一天',
      '🌺 美好的一天，从艺术开始',
      '✨ 成长的脚步，从未停止'
    ]
    
    // 根据时间段选择合适的欢迎语
    let selectedGreeting
    if (hour < 12) {
      selectedGreeting = '🌅 早安！今天的宝贝，又比昨天成长了一点'
    } else if (hour < 18) {
      selectedGreeting = '☀️ 下午好！每一次坚持，都在靠近梦想'
    } else {
      selectedGreeting = '🌙 晚上好！今天的努力，都是明天的光芒'
    }
    
    // 随机添加一些变化
    if (Math.random() > 0.5) {
      const randomIndex = Math.floor(Math.random() * greetings.length)
      selectedGreeting = greetings[randomIndex]
    }
    
    this.setData({
      greetingText: selectedGreeting
    })
  },

  initPage: function () {
    if (config.USE_MOCK) {
      this.loadMockData()
      return
    }

    const that = this

    // 安全兜底：8秒后如果还在加载，自动降级为 mock 数据，避免白屏
    const fallbackTimer = setTimeout(() => {
      if (that.data.loading) {
        that.loadMockData()
      }
    }, 8000)

    if (app.globalData.openid) {
      clearTimeout(fallbackTimer)
      this.loadData()
    } else {
      app.loginReadyCallback = function (res) {
        clearTimeout(fallbackTimer)
        if (res && res.success) {
          that.setData({
            userRole: res.role || 'parent'
          })
          that.loadData()
        } else {
          // 登录失败，降级为 mock
          that.loadMockData()
        }
      }
    }
  },

  // 计算宝贝姓名缩写
  getStudentInitials: function(studentInfo) {
    if (!studentInfo || !studentInfo.name) {
      return '宝'
    }
    const name = studentInfo.name
    return name.slice(0, 2)
  },

  loadMockData: function () {
    const role = this.data.userRole
    const mock = mockData[role] || mockData.parent
    const studentInfo = mock.studentInfo || null

    setTimeout(() => {
      this.setData({
        studentInfo: studentInfo,
        studentInfoName: this.getStudentInitials(studentInfo),
        courseCards: mock.courseCards || [],
        todayClasses: mock.todayClasses || [],
        stats: mock.stats || {},
        recentStudents: mock.recentStudents || [],
        loading: false
      })
    }, 300)
  },

  switchRole: function () {
    const roles = ['parent', 'teacher', 'admin']
    const currentIndex = roles.indexOf(this.data.userRole)
    const nextRole = roles[(currentIndex + 1) % roles.length]

    // 更新全局数据
    app.globalData.userRole = nextRole

    // 直接跳转到对应角色的首页
    app.redirectToRoleHome()

    const roleNames = { parent: '家长端', teacher: '老师端', admin: '管理员端' }
    util.showSuccess(`已切换到${roleNames[nextRole]}`)
  },

  loadData: async function () {
    util.showLoading()
    try {
      const role = app.globalData.userRole
      this.setData({ userRole: role })
      if (role === 'parent') {
        await this.loadParentData()
      } else if (role === 'teacher') {
        await this.loadTeacherData()
      } else if (role === 'admin') {
        await this.loadAdminData()
      }
      // 加载未读通知数
      await this.loadUnreadCount()
    } catch (err) {
      util.log.error('首页加载失败:', err)
      util.showError('加载首页数据失败')
      // 尝试从缓存恢复数据
      this.tryLoadFromCache()
    } finally {
      util.hideLoading()
      this.setData({ loading: false })
    }
  },

  loadUnreadCount: async function () {
    try {
      const result = await util.callFunction('notification', { action: 'getMyNotifications' })
      const unread = (result.data || []).filter(n => !n.read).length
      this.setData({ unreadCount: unread })
    } catch (err) {
      console.error('加载未读通知数失败:', err)
    }
  },

  goToNotification: function () {
    wx.navigateTo({ url: '/pages/notification/notification' })
  },

  tryLoadFromCache: function () {
    const cachedHomeData = util.getCache('home_data_' + this.data.userRole)
    if (cachedHomeData) {
      util.showInfo('已显示缓存数据，下拉刷新')
      this.setData({ ...cachedHomeData })
    }
  },

  saveToCache: function () {
    const cacheKey = 'home_data_' + this.data.userRole
    const cacheData = {
      studentInfo: this.data.studentInfo,
      courseCards: this.data.courseCards,
      todayClasses: this.data.todayClasses,
      stats: this.data.stats,
      recentStudents: this.data.recentStudents
    }
    util.setCache(cacheKey, cacheData, 3 * 60 * 1000) // 缓存3分钟
  },

  loadParentData: async function () {
    const result = await util.callFunction('student', { action: 'getMyStudents' }, 
      { useCache: true, cacheKey: 'my_students', cacheTime: 60000 })
    const students = result.data || []
    const studentInfo = students.length > 0 ? students[0] : null

    let courseCards = []
    let totalLessons = 0
    let remainingLessons = 0
    if (studentInfo) {
      const cardResult = await util.callFunction('courseCard', {
        action: 'getStudentCards',
        studentId: studentInfo._id
      }, { useCache: true, cacheKey: 'cards_' + studentInfo._id, cacheTime: 60000 })
      courseCards = cardResult.data || []
      
      // 计算总课时和剩余课时
      courseCards.forEach(card => {
        totalLessons += card.totalHours || 0
        remainingLessons += card.remainingHours || 0
      })
    }

    let todayClasses = []
    if (studentInfo) {
      const today = util.formatDate(new Date())
      const scheduleResult = await util.callFunction('schedule', {
        action: 'getStudentSchedule',
        studentId: studentInfo._id,
        date: today
      }, { useCache: true, cacheKey: 'schedule_' + today + '_' + studentInfo._id, cacheTime: 300000 })
      todayClasses = scheduleResult.data || []
    }

    this.setData({ 
      studentInfo, 
      studentInfoName: this.getStudentInitials(studentInfo),
      courseCards, 
      todayClasses,
      totalLessons,
      remainingLessons,
      lowBalance: remainingLessons <= 5
    })
    this.saveToCache()
  },

  // 头像点击 - 上传头像
  onAvatarTap: function() {
    const that = this
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: function(res) {
        const tempFilePath = res.tempFiles[0].tempFilePath
        that.uploadAvatar(tempFilePath)
      }
    })
  },

  // 上传头像
  uploadAvatar: function(filePath) {
    const that = this
    wx.showLoading({ title: '上传中...' })
    
    // 这里简化处理，实际应该上传到云存储
    // 先使用临时图片路径
    that.setData({
      'studentInfo.avatar': filePath
    })
    
    setTimeout(() => {
      wx.hideLoading()
      wx.showToast({ title: '头像更新成功', icon: 'success' })
    }, 500)
  },

  // 跳转到添加宝贝
  goToAddBaby: function() {
    wx.navigateTo({ url: '/pages/my-students/my-students' })
  },

  // 快捷功能跳转
  goToSchedule: function() {
    wx.switchTab({ url: '/pages/schedule/schedule' })
  },

  goToMyStudents: function() {
    wx.navigateTo({ url: '/pages/my-students/my-students' })
  },

  goToShowcase: function() {
    wx.navigateTo({ url: '/pages/showcase/showcase' })
  },

  goToPackageBuy: function() {
    wx.navigateTo({ url: '/pages/package-buy/package-buy' })
  },

  goToCoupons: function() {
    wx.navigateTo({ url: '/pages/my-coupons/my-coupons' })
  },

  goToRecommend: function() {
    wx.navigateTo({ url: '/pages/recommend/recommend' })
  },

  loadTeacherData: async function () {
    const today = util.formatDate(new Date())
    const result = await util.callFunction('schedule', {
      action: 'getTeacherSchedule',
      date: today
    }, { useCache: true, cacheKey: 'teacher_schedule_' + today, cacheTime: 300000 })
    this.setData({ todayClasses: result.data || [] })
    this.saveToCache()
  },

  loadAdminData: async function () {
    const result = await util.callFunction('stats', { action: 'getOverview' },
      { useCache: true, cacheKey: 'admin_stats', cacheTime: 60000 })
    this.setData({ stats: result.data || {} })
    this.saveToCache()
  },

  // 快捷操作
  onQuickAction: function (e) {
    const { path, role } = e.currentTarget.dataset

    if (role && app.globalData.userRole !== role && !config.USE_MOCK) {
      util.showError(`您没有${role === 'teacher' ? '老师' : '管理员'}权限`)
      return
    }

    // 所有 tabBar 页面都直接跳转
    const tabBarPages = ['/pages/index/index', '/pages/schedule/schedule', '/pages/student/student', '/pages/profile/profile']
    if (tabBarPages.includes(path)) {
      wx.switchTab({ url: path })
    } else {
      wx.navigateTo({ url: path })
    }
  },

  // 管理员功能跳转
  goToAdmin: function (e) {
    const { name } = e.currentTarget.dataset
    
    switch (name) {
      case '用户管理':
        wx.navigateTo({ url: '/pages/admin/user-manage' })
        break
      case '学员管理':
        wx.navigateTo({ url: '/pages/admin/student-list' })
        break
      case '班级管理':
        wx.navigateTo({ url: '/pages/admin/class-list' })
        break
      case '老师管理':
        wx.navigateTo({ url: '/pages/admin/teacher-list' })
        break
      case '课时卡管理':
        wx.navigateTo({ url: '/pages/admin/card-list' })
        break
      case '套餐管理':
        wx.navigateTo({ url: '/pages/admin/package-manage' })
        break
      case '优惠券管理':
        wx.navigateTo({ url: '/pages/admin/coupon-manage' })
        break
      case '排课管理':
        wx.navigateTo({ url: '/pages/admin/schedule-list' })
        break
      case '财务统计':
        wx.navigateTo({ url: '/pages/admin/finance' })
        break
      case '数据可视化':
        wx.navigateTo({ url: '/pages/admin/charts' })
        break
      case '数据导出':
        wx.navigateTo({ url: '/pages/admin/export' })
        break
      case '内容管理':
        wx.navigateTo({ url: '/pages/admin/showcase-manage' })
        break
      default:
        // 默认跳转到管理首页
        wx.navigateTo({ url: '/pages/admin/admin' })
    }
  },

  goCheckin: function (e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({ url: '/pages/checkin/checkin?scheduleId=' + id })
  },

  goToSchedule: function () {
    wx.switchTab({ url: '/pages/schedule/schedule' })
  },

  goToStudent: function () {
    wx.switchTab({ url: '/pages/student/student' })
  },

  onPullDownRefresh: function () {
    if (config.USE_MOCK) {
      wx.stopPullDownRefresh()
      return
    }

    // 下拉刷新时清除相关缓存，获取最新数据
    const role = app.globalData.userRole
    util.removeCache('home_data_' + role)
    util.removeCache('my_students')
    util.removeCache('admin_stats')
    const today = util.formatDate(new Date())
    util.removeCache('schedule_' + today)
    util.removeCache('teacher_schedule_' + today)

    this.loadData().then(() => wx.stopPullDownRefresh())
  }
})
