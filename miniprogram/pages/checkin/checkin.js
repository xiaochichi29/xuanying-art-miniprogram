// pages/checkin/checkin.js
const util = require('../../utils/util.js')
const config = require('../../config.js')
const app = getApp()

// 模拟学生数据
const mockStudents = [
  { _id: 'stu_001', name: '李雨桐', cardName: '舞蹈48课时卡', status: 'present' },
  { _id: 'stu_002', name: '张子萱', cardName: '舞蹈48课时卡', status: 'present' },
  { _id: 'stu_003', name: '王思涵', cardName: '舞蹈24课时卡', status: 'leave' },
  { _id: 'stu_004', name: '刘一诺', cardName: '舞蹈48课时卡', status: 'absent' },
  { _id: 'stu_005', name: '陈子墨', cardName: '舞蹈24课时卡', status: 'present' },
  { _id: 'stu_006', name: '赵雨桐', cardName: '舞蹈48课时卡', status: 'present' },
  { _id: 'stu_007', name: '孙艺昕', cardName: '舞蹈24课时卡', status: 'present' },
  { _id: 'stu_008', name: '周若曦', cardName: '舞蹈48课时卡', status: 'present' },
]

Page({
  data: {
    courseInfo: {},
    studentList: [],
    presentCount: 0,
    absentCount: 0,
    leaveCount: 0,
    hasChanged: false,
    checkinCompleted: false
  },

  onLoad: function (options) {
    const { scheduleId } = options

    if (config.USE_MOCK) {
      const mockCourseInfo = {
        _id: scheduleId || 'mock_schedule_001',
        courseName: '中国舞启蒙课',
        className: '舞蹈启蒙1班',
        teacherName: '王老师',
        classroom: '1号舞蹈教室',
        date: '2026-06-29',
        startTime: '16:00',
        endTime: '17:30'
      }

      this.setData({
        courseInfo: mockCourseInfo,
        studentList: JSON.parse(JSON.stringify(mockStudents))
      })
      this.updateStats()
    } else {
      this.loadCheckinData(scheduleId)
    }
  },

  loadCheckinData: async function (scheduleId) {
    util.showLoading()
    try {
      const result = await util.callFunction('checkin', {
        action: 'getClassStudents',
        scheduleId
      })
      this.setData({
        courseInfo: result.courseInfo || {},
        studentList: result.students || []
      })
      this.updateStats()
    } catch (err) {
      util.showError('加载签到数据失败')
    } finally {
      util.hideLoading()
    }
  },

  toggleStatus: function (e) {
    const index = e.currentTarget.dataset.index
    const key = `studentList[${index}]`
    const student = this.data.studentList[index]

    const statusMap = { 'present': 'absent', 'absent': 'leave', 'leave': 'present' }
    const newStatus = statusMap[student.status] || 'present'

    this.setData({
      [key + '.status']: newStatus,
      hasChanged: true
    })
    this.updateStats()
  },

  // 全选/取消全选出席
  selectAllPresent: function () {
    const studentList = this.data.studentList.map(student => ({
      ...student,
      status: 'present'
    }))
    this.setData({
      studentList,
      hasChanged: true
    })
    this.updateStats()
  },

  // 全选缺勤
  selectAllAbsent: function () {
    const studentList = this.data.studentList.map(student => ({
      ...student,
      status: 'absent'
    }))
    this.setData({
      studentList,
      hasChanged: true
    })
    this.updateStats()
  },

  // 全选请假
  selectAllLeave: function () {
    const studentList = this.data.studentList.map(student => ({
      ...student,
      status: 'leave'
    }))
    this.setData({
      studentList,
      hasChanged: true
    })
    this.updateStats()
  },

  updateStats: function () {
    const list = this.data.studentList
    this.setData({
      presentCount: list.filter(s => s.status === 'present').length,
      absentCount: list.filter(s => s.status === 'absent').length,
      leaveCount: list.filter(s => s.status === 'leave').length
    })
  },

  confirmCheckin: function () {
    const that = this
    const presentStudents = this.data.studentList.filter(s => s.status === 'present')

    wx.showModal({
      title: '确认签到',
      content: `将有 ${presentStudents.length} 名学员完成消课，确认提交？`,
      confirmColor: '#4A90E2',
      success: (res) => {
        if (res.confirm) {
          if (config.USE_MOCK) {
            util.showSuccess(`签到成功！已为 ${presentStudents.length} 名学员消课`)
            setTimeout(() => {
              wx.navigateBack()
            }, 1500)
          } else {
            that.submitCheckin(presentStudents)
          }
        }
      }
    })
  },

  submitCheckin: async function (presentStudents) {
    util.showLoading('提交中...')
    try {
      await util.callFunction('checkin', {
        action: 'submitCheckin',
        scheduleId: this.data.courseInfo._id,
        presentIds: presentStudents.map(s => s._id),
        allStudents: this.data.studentList
      })
      
      this.setData({
        checkinCompleted: true
      })
      
      util.showSuccess('签到成功')
    } catch (err) {
      util.showError('提交签到失败')
    } finally {
      util.hideLoading()
    }
  },

  // 去写点评
  goToReviews: function () {
    const presentStudents = this.data.studentList.filter(s => s.status === 'present')
    if (presentStudents.length === 0) {
      wx.showToast({ title: '没有可点评的学员', icon: 'none' })
      return
    }
    
    // 先去第一个学员的点评页
    const firstStudent = presentStudents[0]
    wx.navigateTo({
      url: `/pages/review-edit?studentId=${firstStudent._id}&studentName=${firstStudent.name}&scheduleId=${this.data.courseInfo._id}&className=${this.data.courseInfo.className}&date=${this.data.courseInfo.date}`
    })
  },

  // 返回首页
  goBack: function () {
    wx.navigateBack()
  },

  // 跳转到点评页面
  goToReview: function (e) {
    const student = e.currentTarget.dataset.student
    wx.navigateTo({
      url: `/pages/review-edit?studentId=${student._id}&studentName=${student.name}&scheduleId=${this.data.courseInfo._id}&className=${this.data.courseInfo.className}&date=${this.data.courseInfo.date}`
    })
  }
})