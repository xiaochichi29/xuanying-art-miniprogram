// pages/schedule/schedule.js
const util = require('../../utils/util.js')
const config = require('../../config.js')
const app = getApp()

// 模拟课表数据（按周偏移组织）
const mockScheduleData = {
  parent: {
    0: { // 本周
      '周一': [
        { _id: 'mock_s1', courseName: '中国舞启蒙课', startTime: '16:00', endTime: '17:30', className: '舞蹈启蒙1班', teacherName: '王老师', classroom: '1号舞蹈教室' }
      ],
      '周二': [],
      '周三': [
        { _id: 'mock_s2', courseName: '少儿美术基础班', startTime: '17:00', endTime: '18:30', className: '美术启蒙1班', teacherName: '李老师', classroom: '2号美术教室' }
      ],
      '周四': [],
      '周五': [
        { _id: 'mock_s3', courseName: '中国舞启蒙课', startTime: '16:00', endTime: '17:30', className: '舞蹈启蒙1班', teacherName: '王老师', classroom: '1号舞蹈教室' }
      ],
      '周六': [
        { _id: 'mock_s4', courseName: '中国舞进阶课', startTime: '09:00', endTime: '10:30', className: '舞蹈进阶1班', teacherName: '王老师', classroom: '1号舞蹈教室' },
        { _id: 'mock_s5', courseName: '少儿美术基础班', startTime: '14:00', endTime: '15:30', className: '美术启蒙1班', teacherName: '李老师', classroom: '2号美术教室' }
      ],
      '周日': []
    },
    1: { // 下周
      '周一': [
        { _id: 'mock_s6', courseName: '中国舞启蒙课', startTime: '16:00', endTime: '17:30', className: '舞蹈启蒙1班', teacherName: '王老师', classroom: '1号舞蹈教室' },
        { _id: 'mock_s7', courseName: '少儿舞蹈考级班', startTime: '18:00', endTime: '19:30', className: '考级1班', teacherName: '张老师', classroom: '2号舞蹈教室' }
      ],
      '周三': [
        { _id: 'mock_s8', courseName: '少儿美术基础班', startTime: '17:00', endTime: '18:30', className: '美术启蒙1班', teacherName: '李老师', classroom: '2号美术教室' }
      ],
      '周六': [
        { _id: 'mock_s9', courseName: '中国舞进阶课', startTime: '09:00', endTime: '10:30', className: '舞蹈进阶1班', teacherName: '王老师', classroom: '1号舞蹈教室' }
      ]
    },
    '-1': { // 上周
      '周一': [
        { _id: 'mock_s10', courseName: '中国舞启蒙课', startTime: '16:00', endTime: '17:30', className: '舞蹈启蒙1班', teacherName: '王老师', classroom: '1号舞蹈教室' }
      ],
      '周五': [
        { _id: 'mock_s11', courseName: '中国舞启蒙课', startTime: '16:00', endTime: '17:30', className: '舞蹈启蒙1班', teacherName: '王老师', classroom: '1号舞蹈教室' }
      ]
    }
  },
  teacher: {
    0: {
      '周一': [
        { _id: 'mock_t1', courseName: '中国舞启蒙课', startTime: '09:00', endTime: '10:30', className: '舞蹈启蒙1班', studentCount: 12, classroom: '1号舞蹈教室', checkinStatus: 'completed' },
        { _id: 'mock_t2', courseName: '中国舞进阶课', startTime: '14:00', endTime: '15:30', className: '舞蹈进阶2班', studentCount: 15, classroom: '1号舞蹈教室', checkinStatus: 'pending' },
        { _id: 'mock_t3', courseName: '少儿舞蹈考级班', startTime: '16:00', endTime: '17:30', className: '考级1班', studentCount: 10, classroom: '2号舞蹈教室', checkinStatus: 'pending' }
      ],
      '周二': [
        { _id: 'mock_t4', courseName: '中国舞启蒙课', startTime: '16:00', endTime: '17:30', className: '舞蹈启蒙2班', studentCount: 14, classroom: '1号舞蹈教室', checkinStatus: 'pending' }
      ],
      '周三': [
        { _id: 'mock_t5', courseName: '中国舞进阶课', startTime: '09:00', endTime: '10:30', className: '舞蹈进阶1班', studentCount: 16, classroom: '1号舞蹈教室', checkinStatus: 'pending' }
      ],
      '周四': [
        { _id: 'mock_t6', courseName: '中国舞启蒙课', startTime: '16:00', endTime: '17:30', className: '舞蹈启蒙1班', studentCount: 12, classroom: '1号舞蹈教室', checkinStatus: 'pending' }
      ],
      '周五': [
        { _id: 'mock_t7', courseName: '少儿舞蹈考级班', startTime: '16:00', endTime: '17:30', className: '考级1班', studentCount: 10, classroom: '2号舞蹈教室', checkinStatus: 'pending' }
      ],
      '周六': [
        { _id: 'mock_t8', courseName: '中国舞启蒙课', startTime: '09:00', endTime: '10:30', className: '舞蹈启蒙1班', studentCount: 12, classroom: '1号舞蹈教室', checkinStatus: 'pending' },
        { _id: 'mock_t9', courseName: '中国舞进阶课', startTime: '14:00', endTime: '15:30', className: '舞蹈进阶2班', studentCount: 15, classroom: '1号舞蹈教室', checkinStatus: 'pending' }
      ],
      '周日': []
    }
  }
}

Page({
  data: {
    userRole: 'parent',
    currentWeek: [],
    currentDateIndex: 0,
    scheduleList: [],
    weekStart: '',
    weekEnd: '',
    weekOffset: 0,
    loading: true,
    weekSchedules: {} // 存储整周每天的课表
  },

  onLoad: function () {
    // 检查角色：管理员没有课表权限
    const role = app.globalData.userRole || 'parent'
    if (role === 'admin') {
      util.showError('管理员没有课表权限')
      setTimeout(() => {
        wx.switchTab({ url: '/pages/index/index' })
      }, 1500)
      return
    }
    
    this.initWeekDays()
    if (config.USE_MOCK) {
      this.loadMockSchedule()
    } else {
      this.loadSchedule()
    }
  },

  onShow: function () {
    // 检查角色：管理员没有课表权限
    const role = app.globalData.userRole || 'parent'
    if (role === 'admin') {
      util.showError('管理员没有课表权限')
      setTimeout(() => {
        wx.switchTab({ url: '/pages/index/index' })
      }, 1500)
      return
    }
    
    if (config.USE_MOCK) {
      this.loadMockSchedule()
    } else if (app.globalData.openid) {
      this.loadSchedule()
    }
  },

  // 初始化本周日期
  initWeekDays: function (offset = 0) {
    const now = new Date()
    const dayOfWeek = now.getDay() || 7
    const diff = dayOfWeek - 1
    
    const monday = new Date(now)
    monday.setDate(now.getDate() - diff + offset * 7)
    
    const weekDays = []
    for (let i = 0; i < 7; i++) {
      const date = new Date(monday)
      date.setDate(monday.getDate() + i)
      const dateStr = util.formatDate(date)
      const today = util.formatDate(new Date())
      
      weekDays.push({
        date: dateStr,
        day: date.getDate(),
        weekDay: util.getWeekDayCN(date),
        isToday: dateStr === today,
        isSelected: i === 0
      })
    }

    const sunday = new Date(monday)
    sunday.setDate(monday.getDate() + 6)

    this.setData({
      currentWeek: weekDays,
      currentDateIndex: 0,
      weekStart: util.formatDate(monday),
      weekEnd: util.formatDate(sunday),
      weekOffset: offset
    })
  },

  // 加载模拟课表
  loadMockSchedule: function () {
    const role = app.globalData.userRole || 'parent'
    const offset = this.data.weekOffset
    const selectedDay = this.data.currentWeek[this.data.currentDateIndex]?.weekDay || '周一'
    
    const weekData = mockScheduleData[role]?.[offset] || mockScheduleData[role]?.[0] || {}
    const schedule = weekData[selectedDay] || []
    
    // 更新日期，标记有课的日期
    const weekDays = this.data.currentWeek
    const updatedWeekDays = weekDays.map(day => {
      const dayClasses = weekData[day.weekDay] || []
      return {
        ...day,
        hasClass: dayClasses.length > 0
      }
    })
    
    this.setData({
      userRole: role,
      currentWeek: updatedWeekDays,
      scheduleList: schedule,
      loading: false
    })
  },

  // 加载整周课表
  loadSchedule: async function () {
    util.showLoading()
    try {
      const role = app.globalData.userRole || 'parent'
      this.setData({ userRole: role })
      
      const weekDays = this.data.currentWeek
      if (!weekDays || weekDays.length === 0) return
      
      // 获取整周的课表
      const weekSchedules = {}
      
      if (role === 'teacher') {
        // 老师：逐天加载
        for (const day of weekDays) {
          const result = await util.callFunction('schedule', {
            action: 'getTeacherSchedule',
            date: day.date
          })
          weekSchedules[day.date] = result.data || []
        }
      } else {
        // 家长：逐天加载
        const studentResult = await util.callFunction('student', {
          action: 'getMyStudents'
        })
        const students = studentResult.data || []
        const studentId = students.length > 0 ? students[0]._id : ''
        
        if (studentId) {
          for (const day of weekDays) {
            const result = await util.callFunction('schedule', {
              action: 'getStudentSchedule',
              studentId,
              date: day.date
            })
            weekSchedules[day.date] = result.data || []
          }
        }
      }
      
      // 更新日期，标记有课的日期
      const updatedWeekDays = weekDays.map(day => ({
        ...day,
        hasClass: (weekSchedules[day.date] && weekSchedules[day.date].length > 0)
      }))
      
      // 获取当前选中日期的课表
      const selectedDate = weekDays[this.data.currentDateIndex]?.date
      const scheduleList = weekSchedules[selectedDate] || []
      
      this.setData({
        currentWeek: updatedWeekDays,
        weekSchedules,
        scheduleList
      })
    } catch (err) {
      console.error('加载课表出错:', err)
      util.showError('加载课表失败: ' + (err.error || err.message))
    } finally {
      util.hideLoading()
      this.setData({ loading: false })
    }
  },

  // 切换日期
  onDateChange: function (e) {
    const index = e.currentTarget.dataset.index
    const weekDays = this.data.currentWeek.map((d, i) => ({
      ...d,
      isSelected: i === index
    }))
    
    // 直接从已加载的 weekSchedules 中获取当天的课表
    const selectedDate = weekDays[index]?.date
    const scheduleList = this.data.weekSchedules[selectedDate] || []
    
    this.setData({
      currentWeek: weekDays,
      currentDateIndex: index,
      scheduleList
    })
  },

  // 上一周
  prevWeek: function () {
    const newOffset = this.data.weekOffset - 1
    this.initWeekDays(newOffset)
    if (config.USE_MOCK) {
      this.loadMockSchedule()
    } else {
      this.loadSchedule()
    }
  },

  // 下一周
  nextWeek: function () {
    const newOffset = this.data.weekOffset + 1
    this.initWeekDays(newOffset)
    if (config.USE_MOCK) {
      this.loadMockSchedule()
    } else {
      this.loadSchedule()
    }
  },

  // 回到本周
  goToCurrentWeek: function () {
    this.initWeekDays(0)
    if (config.USE_MOCK) {
      this.loadMockSchedule()
    } else {
      this.loadSchedule()
    }
  },

  // 跳转到签到页面
  goCheckin: function (e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/checkin/checkin?scheduleId=${id}`
    })
  },

  // 下拉刷新
  onPullDownRefresh: function () {
    if (config.USE_MOCK) {
      wx.stopPullDownRefresh()
      return
    }
    this.loadSchedule().then(() => {
      wx.stopPullDownRefresh()
    })
  }
})