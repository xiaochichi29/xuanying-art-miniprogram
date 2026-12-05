// pages/admin/student-list.js
const util = require('../../utils/util.js')
const config = require('../../config.js')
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
    if (app.globalData.userRole !== 'admin') {
      util.showError('您没有管理员权限')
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

  // 添加学员
  goAdd: function () {
    wx.navigateTo({
      url: '/pages/admin/student-edit'
    })
  },

  // 编辑学员
  goEdit: function (e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: '/pages/admin/student-edit?id=' + id
    })
  },

  // 查看详情
  goDetail: function (e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/admin/student-detail?id=${id}`
    })
  },

  // 删除学员
  deleteStudent: function (e) {
    const id = e.currentTarget.dataset.id
    const that = this
    wx.showModal({
      title: '确认删除',
      content: '确定要删除该学员吗？删除后相关课时卡也会失效。',
      confirmColor: '#ff4d4f',
      success: async (res) => {
        if (res.confirm) {
          util.showLoading('删除中...')
          try {
            await util.callFunction('student', {
              action: 'deleteStudent',
              studentId: id
            })
            util.showSuccess('删除成功')
            that.loadData()
          } catch (err) {
            util.showError('删除失败')
          } finally {
            util.hideLoading()
          }
        }
      }
    })
  },

  // 下拉刷新
  onPullDownRefresh: function () {
    this.loadData().then(() => wx.stopPullDownRefresh())
  }
})
