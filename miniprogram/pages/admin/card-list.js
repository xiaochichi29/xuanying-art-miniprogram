// pages/admin/card-list.js
const util = require('../../utils/util.js')
const config = require('../../config.js')
const app = getApp()

Page({
  data: {
    cards: [],
    students: [],
    selectedStudentId: '',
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
      // 先加载学员列表，用于筛选
      const studentsResult = await util.callFunction('student', {
        action: 'getAllStudents'
      })
      
      // 加载课时卡列表
      const cardsResult = await util.callFunction('courseCard', {
        action: 'getAllCards'
      })

      this.setData({
        students: studentsResult.data || [],
        cards: cardsResult.data || [],
        loading: false
      })
    } catch (err) {
      util.showError('加载数据失败')
    } finally {
      util.hideLoading()
      this.setData({ loading: false })
    }
  },

  // 添加课时卡
  goAdd: function () {
    wx.navigateTo({
      url: '/pages/admin/card-edit'
    })
  },

  // 编辑课时卡
  goEdit: function (e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: '/pages/admin/card-edit?id=' + id
    })
  },

  // 删除课时卡
  deleteCard: function (e) {
    const id = e.currentTarget.dataset.id
    const that = this
    wx.showModal({
      title: '确认删除',
      content: '确定要删除该课时卡吗？',
      confirmColor: '#ff4d4f',
      success: async (res) => {
        if (res.confirm) {
          util.showLoading('删除中...')
          try {
            await util.callFunction('courseCard', {
              action: 'deleteCard',
              cardId: id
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
