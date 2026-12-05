// pages/admin/schedule-list.js
const util = require('../../utils/util.js')
const config = require('../../config.js')
const app = getApp()

Page({
  data: {
    schedules: [],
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
      const result = await util.callFunction('schedule', {
        action: 'getAllSchedules'
      })
      
      console.log('加载排课数据:', result)

      this.setData({
        schedules: result.data || [],
        loading: false
      })
      
      console.log('schedules长度:', result.data?.length)
    } catch (err) {
      console.error('加载失败:', err)
      util.showError('加载数据失败: ' + (err.error || err.message || ''))
    } finally {
      util.hideLoading()
      this.setData({ loading: false })
    }
  },

  // 添加排课
  goAdd: function () {
    wx.navigateTo({
      url: '/pages/admin/schedule-edit'
    })
  },

  // 编辑排课
  goEdit: function (e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: '/pages/admin/schedule-edit?id=' + id
    })
  },

  // 删除排课
  deleteSchedule: function (e) {
    const id = e.currentTarget.dataset.id
    const that = this
    wx.showModal({
      title: '确认删除',
      content: '确定要删除该排课吗？',
      confirmColor: '#ff4d4f',
      success: async (res) => {
        if (res.confirm) {
          util.showLoading('删除中...')
          try {
            await util.callFunction('schedule', {
              action: 'deleteSchedule',
              scheduleId: id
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
