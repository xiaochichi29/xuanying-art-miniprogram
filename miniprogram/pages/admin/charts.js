// pages/admin/charts.js
const util = require('../../utils/util.js')
const app = getApp()

Page({
  data: {
    studentGrowthData: [],
    attendanceData: [],
    subjectDistribution: [],
    loading: true
  },

  onLoad: function () {
    this.loadChartsData()
  },

  loadChartsData: async function () {
    this.setData({ loading: true })
    try {
      // 生成模拟数据用于展示
      const studentGrowth = this.generateStudentGrowthData()
      const attendance = this.generateAttendanceData()
      const subjectDist = this.generateSubjectDistribution()

      this.setData({
        studentGrowthData: studentGrowth,
        attendanceData: attendance,
        subjectDistribution: subjectDist,
        loading: false
      })
    } catch (err) {
      util.showError('加载数据失败')
      this.setData({ loading: false })
    }
  },

  // 生成学员增长数据（过去6个月）
  generateStudentGrowthData: function () {
    const months = []
    const now = new Date()
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
      months.push({
        month: `${date.getMonth() + 1}月`,
        count: Math.floor(Math.random() * 30) + 20,
        newCount: Math.floor(Math.random() * 10) + 3
      })
    }
    return months
  },

  // 生成考勤数据（过去7天）
  generateAttendanceData: function () {
    const days = []
    const now = new Date()
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000)
      days.push({
        date: `${date.getMonth() + 1}/${date.getDate()}`,
        present: Math.floor(Math.random() * 30) + 15,
        absent: Math.floor(Math.random() * 5) + 1
      })
    }
    return days
  },

  // 生成科目分布数据
  generateSubjectDistribution: function () {
    return [
      { name: '舞蹈', count: 45, color: '#4A90E2' },
      { name: '美术', count: 30, color: '#52c41a' },
      { name: '书法', count: 20, color: '#faad14' },
      { name: '音乐', count: 15, color: '#722ed1' }
    ]
  },

  // 简单的图表渲染计算
  getMaxValue: function (data, key) {
    let max = 0
    data.forEach(item => {
      if (item[key] > max) max = item[key]
    })
    return max || 1
  }
})
