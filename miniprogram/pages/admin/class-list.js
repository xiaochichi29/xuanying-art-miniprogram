// pages/admin/class-list.js
const util = require('../../utils/util.js')
const config = require('../../config.js')
const app = getApp()

Page({
  data: {
    classes: [],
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
      const result = await util.callFunction('class', {
        action: 'getAllClasses'
      })

      this.setData({
        classes: result.data || [],
        loading: false
      })
    } catch (err) {
      util.showError('加载数据失败')
    } finally {
      util.hideLoading()
      this.setData({ loading: false })
    }
  },

  // 添加班级
  goAdd: function () {
    wx.navigateTo({
      url: '/pages/admin/class-edit'
    })
  },

  // 编辑班级
  goEdit: function (e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: '/pages/admin/class-edit?id=' + id
    })
  },

  // 删除班级
  deleteClass: function (e) {
    const id = e.currentTarget.dataset.id
    const that = this
    wx.showModal({
      title: '确认删除',
      content: '确定要删除该班级吗？',
      confirmColor: '#ff4d4f',
      success: async (res) => {
        if (res.confirm) {
          util.showLoading('删除中...')
          try {
            await util.callFunction('class', {
              action: 'deleteClass',
              classId: id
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
