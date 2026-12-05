// pages/student/student.js
const util = require('../../utils/util.js')
const config = require('../../config.js')
const app = getApp()

const mockData = {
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
      cardType: 'times',
      totalHours: 48,
      usedHours: 12,
      remainingHours: 36,
      expireDate: '2027-06-01',
      price: 2880,
      status: 'active',
      createDate: '2026-06-01'
    },
    {
      _id: 'mock_card_002',
      cardName: '美术24课时卡',
      cardType: 'times',
      totalHours: 24,
      usedHours: 20,
      remainingHours: 4,
      expireDate: '2026-12-31',
      price: 1440,
      status: 'active',
      isExpiringSoon: true,
      createDate: '2026-01-01'
    }
  ],
  checkinRecords: [
    {
      _id: 'mock_record_001',
      courseName: '中国舞启蒙课',
      className: '舞蹈启蒙1班',
      teacherName: '王老师',
      classroom: '1号舞蹈教室',
      date: '2026-06-27',
      startTime: '16:00',
      endTime: '17:30',
      hours: 1,
      status: 'checked'
    },
    {
      _id: 'mock_record_002',
      courseName: '少儿美术基础班',
      className: '美术启蒙1班',
      teacherName: '李老师',
      classroom: '2号美术教室',
      date: '2026-06-25',
      startTime: '17:00',
      endTime: '18:30',
      hours: 1,
      status: 'checked'
    },
    {
      _id: 'mock_record_003',
      courseName: '中国舞启蒙课',
      className: '舞蹈启蒙1班',
      teacherName: '王老师',
      classroom: '1号舞蹈教室',
      date: '2026-06-24',
      startTime: '16:00',
      endTime: '17:30',
      hours: 1,
      status: 'checked'
    },
    {
      _id: 'mock_record_004',
      courseName: '中国舞启蒙课',
      className: '舞蹈启蒙1班',
      teacherName: '王老师',
      classroom: '1号舞蹈教室',
      date: '2026-06-21',
      startTime: '09:00',
      endTime: '10:30',
      hours: 1,
      status: 'absent'
    },
    {
      _id: 'mock_record_005',
      courseName: '少儿美术基础班',
      className: '美术启蒙1班',
      teacherName: '李老师',
      classroom: '2号美术教室',
      date: '2026-06-19',
      startTime: '14:00',
      endTime: '15:30',
      hours: 1,
      status: 'checked'
    }
  ]
}

Page({
  data: {
    userRole: 'parent',
    studentInfo: null,
    courseCards: [],
    checkinRecords: [],
    currentTab: 0,
    loading: true,
    showSwitchRole: true
  },

  onLoad: function (options) {
    this.initPage()
  },

  initPage: function () {
    if (config.USE_MOCK) {
      this.loadMockData()
      return
    }

    const that = this
    if (app.globalData.openid) {
      this.loadData()
    } else {
      app.loginReadyCallback = function (res) {
        if (res && res.success) {
          that.loadData()
        } else {
          that.loadMockData()
        }
      }
    }
  },

  onShow: function () {
    // 每次显示都重新加载，确保角色正确
    if (!config.USE_MOCK && app.globalData.openid) {
      this.loadData()
    }
  },

  loadMockData: function () {
    const records = mockData.checkinRecords.map(item => {
      const dateObj = new Date(item.date)
      return {
        ...item,
        day: dateObj.getDate(),
        month: dateObj.getMonth() + 1,
        time: item.startTime + '-' + item.endTime
      }
    })

    this.setData({
      studentInfo: mockData.studentInfo,
      courseCards: mockData.courseCards,
      checkinRecords: records,
      loading: false
    })
  },

  loadData: async function () {
    util.showLoading()
    try {
      const currentRole = app.globalData.userRole || 'parent'
      
      // 先设置角色，清空旧数据
      this.setData({ 
        userRole: currentRole,
        showSwitchRole: true,
        studentInfo: null,
        courseCards: [],
        checkinRecords: [],
        loading: true
      })
      
      // 只有家长需要加载学员数据
      if (currentRole === 'parent') {
        console.log('开始加载学员数据...')
        const studentResult = await util.callFunction('student', {
          action: 'getMyStudents'
        })
        console.log('学员数据:', studentResult)
        const students = studentResult.data || []
        const studentInfo = students.length > 0 ? students[0] : null

        this.setData({ studentInfo })

        if (studentInfo) {
          console.log('学员ID:', studentInfo._id)
          await this.loadCourseCards(studentInfo._id)
          await this.loadCheckinRecords(studentInfo._id)
        }
      }
    } catch (err) {
      console.error('加载数据失败:', err)
      util.showError('加载数据失败')
    } finally {
      util.hideLoading()
      this.setData({ loading: false })
    }
  },

  loadCourseCards: async function (studentId) {
    try {
      console.log('开始加载课时卡...')
      const result = await util.callFunction('courseCard', {
        action: 'getStudentCards',
        studentId
      })
      console.log('课时卡数据:', result)
      this.setData({
        courseCards: result.data || []
      })
    } catch (err) {
      console.error('加载课时卡失败:', err)
      this.setData({ courseCards: [] })
    }
  },

  loadCheckinRecords: async function (studentId) {
    try {
      console.log('开始加载消课记录...')
      const result = await util.callFunction('checkin', {
        action: 'getStudentRecords',
        studentId
      })
      console.log('消课记录数据:', result)
      const records = (result.data || []).map(item => {
        const dateObj = new Date(item.date)
        return {
          ...item,
          day: dateObj.getDate(),
          month: dateObj.getMonth() + 1,
          time: item.startTime + '-' + item.endTime
        }
      })
      console.log('处理后的消课记录:', records)
      this.setData({
        checkinRecords: records
      })
    } catch (err) {
      console.error('加载消课记录失败:', err)
      this.setData({ checkinRecords: [] })
    }
  },

  switchTab: function (e) {
    const index = e.currentTarget.dataset.index
    console.log('切换tab到:', index)
    this.setData({ 
      currentTab: parseInt(index) 
    })
  },

  viewCardDetail: function (e) {
    const { id } = e.currentTarget.dataset;
    wx.navigateTo({
      url: `/pages/card-detail/card-detail?id=${id}`
    });
  },

  goToReviewList: function () {
    if (this.data.studentInfo) {
      wx.navigateTo({
        url: `/pages/review-list?studentId=${this.data.studentInfo._id}&studentName=${this.data.studentInfo.name}`
      })
    }
  },

  onPullDownRefresh: function () {
    if (config.USE_MOCK) {
      wx.stopPullDownRefresh()
      return
    }
    this.loadData().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  // 老师端跳转
  goToCheckin: function () {
    wx.switchTab({ url: '/pages/schedule/schedule' })
  },
  goToSchedule: function () {
    wx.switchTab({ url: '/pages/schedule/schedule' })
  },
  goToReview: function () {
    wx.switchTab({ url: '/pages/schedule/schedule' })
  },

  // 管理员端跳转
  goToStudentManage: function () {
    wx.navigateTo({ url: '/pages/admin/student-list' })
  },
  goToTeacherManage: function () {
    wx.navigateTo({ url: '/pages/admin/teacher-list' })
  },
  goToClassManage: function () {
    wx.navigateTo({ url: '/pages/admin/class-list' })
  },
  goToScheduleManage: function () {
    wx.navigateTo({ url: '/pages/admin/schedule-list' })
  },
  goToFinance: function () {
    wx.navigateTo({ url: '/pages/admin/finance' })
  },
  goToCharts: function () {
    wx.navigateTo({ url: '/pages/admin/charts' })
  },
  goToShowcaseManage: function () {
    wx.navigateTo({ url: '/pages/admin/showcase-manage' })
  },
  goToUserManage: function () {
    wx.navigateTo({ url: '/pages/admin/user-manage' })
  },
  
  // 通用跳转
  goToMyStudents: function () {
    wx.navigateTo({ url: '/pages/my-students/my-students' })
  },
  goToShowcase: function () {
    wx.navigateTo({ url: '/pages/showcase/showcase' })
  },
  goToNotification: function () {
    wx.navigateTo({ url: '/pages/notification/notification' })
  },
  goToSettings: function () {
    wx.navigateTo({ url: '/pages/profile/profile' })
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