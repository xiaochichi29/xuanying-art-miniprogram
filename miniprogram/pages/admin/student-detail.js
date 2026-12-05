// pages/admin/student-detail.js
const util = require('../../utils/util.js')
const app = getApp()

Page({
  data: {
    loading: true,
    studentId: '',
    student: {},
    remainingHours: 0,
    totalHours: 0,
    totalAmount: 0,
    leaveCount: 0,
    courseCards: [],
    classSchedules: [],
    className: '',
    age: 0
  },

  onLoad: function (options) {
    const id = options.id
    if (id) {
      this.setData({ studentId: id })
      this.loadStudentDetail(id)
    } else {
      util.showError('学员ID不存在')
      setTimeout(() => wx.navigateBack(), 1000)
    }
  },

  // 加载学员详情
  loadStudentDetail: async function (id) {
    util.showLoading()
    try {
      // 1. 先获取学员基本信息
      const studentResult = await util.callFunction('student', {
        action: 'getStudentDetail',
        studentId: id
      })
      
      const student = studentResult.data?.student || {}
      
      // 2. 计算年龄
      let age = 0
      if (student.birthday) {
        const birth = new Date(student.birthday)
        const now = new Date()
        age = now.getFullYear() - birth.getFullYear()
      }
      
      // 3. 获取课时卡信息
      let courseCards = []
      let remainingHours = 0
      let totalHours = 0
      let totalAmount = 0
      
      try {
        const cardResult = await util.callFunction('courseCard', {
          action: 'getStudentCards',
          studentId: id
        })
        courseCards = cardResult.data || []
        
        // 计算统计
        for (let card of courseCards) {
          remainingHours += card.remainingHours || 0
          totalHours += card.totalHours || 0
          totalAmount += card.price || 0
        }
      } catch (e) {
        console.log('获取课时卡失败', e)
      }
      
      // 4. 获取班级排课
      let classSchedules = []
      let className = ''
      
      if (student.classId) {
        try {
          className = student.className || ''
          
          // 获取这个班级的排课
          const scheduleResult = await util.callFunction('schedule', {
            action: 'getClassSchedules',
            classId: student.classId
          })
          
          classSchedules = (scheduleResult.data || []).map(s => {
            // 解析日期得到周几
            const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
            let weekDay = '未知'
            if (s.date) {
              const d = new Date(s.date)
              weekDay = weekDays[d.getDay()]
            }
            return {
              ...s,
              weekDay: weekDay
            }
          })
        } catch (e) {
          console.log('获取班级排课失败', e)
        }
      }
      
      this.setData({
        student,
        age,
        courseCards,
        remainingHours,
        totalHours,
        totalAmount: totalAmount.toFixed(2),
        classSchedules,
        className,
        loading: false
      })
      
    } catch (err) {
      util.showError('加载学员信息失败')
      console.error(err)
    } finally {
      util.hideLoading()
    }
  },

  // 跳转到编辑
  goEdit: function () {
    wx.navigateTo({
      url: `/pages/admin/student-edit?id=${this.data.studentId}`
    })
  },

  // 返回
  goBack: function () {
    wx.navigateBack()
  },

  onShow: function () {
    if (this.data.studentId) {
      this.loadStudentDetail(this.data.studentId)
    }
  }
})