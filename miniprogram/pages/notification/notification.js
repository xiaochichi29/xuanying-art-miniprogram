// pages/notification/notification.js
const util = require('../../utils/util.js')
const app = getApp()

Page({
  data: {
    notifications: [],
    loading: true,
    typeList: ['全部', '系统通知', '上课提醒', '考勤通知'],
    currentType: 0,
    filteredNotifications: []
  },

  onLoad: function () {
    this.loadData()
  },

  onShow: function () {
    if (app.globalData.openid) {
      this.loadData()
    }
  },

  loadData: async function () {
    util.showLoading()
    try {
      const result = await util.callFunction('notification', {
        action: 'getMyNotifications'
      })
      this.setData({
        notifications: result.data || [],
        loading: false
      })
      this.filterNotifications()
    } catch (err) {
      util.showError('加载通知失败')
      this.setData({ loading: false })
    } finally {
      util.hideLoading()
    }
  },

  filterNotifications: function () {
    const typeMap = {
      0: null,
      1: 'system',
      2: 'class',
      3: 'attendance'
    }
    const filterType = typeMap[this.data.currentType]
    const filtered = filterType 
      ? this.data.notifications.filter(n => n.type === filterType)
      : this.data.notifications
    this.setData({ filteredNotifications: filtered })
  },

  switchType: function (e) {
    const typeIndex = parseInt(e.currentTarget.dataset.index)
    this.setData({ currentType: typeIndex })
    this.filterNotifications()
  },

  goToDetail: function (e) {
    const notification = e.currentTarget.dataset.item
    if (!notification.read) {
      this.markAsRead(notification._id)
    }
    util.showInfo('查看详情')
  },

  markAsRead: async function (notificationId) {
    try {
      await util.callFunction('notification', {
        action: 'markAsRead',
        notificationId
      })
      // 更新本地数据
      const updatedList = this.data.notifications.map(n => {
        if (n._id === notificationId) {
          return { ...n, read: true }
        }
        return n
      })
      this.setData({ notifications: updatedList })
      this.filterNotifications()
    } catch (err) {
      console.error('标记已读失败:', err)
    }
  },

  onPullDownRefresh: function () {
    this.loadData().then(() => wx.stopPullDownRefresh())
  }
})
