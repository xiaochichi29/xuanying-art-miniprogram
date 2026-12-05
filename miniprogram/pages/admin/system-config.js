const util = require('../../utils/util.js')
const app = getApp()

Page({
  data: {
    configs: {
      lowHoursWarning: 5,
      autoCheckin: false,
      enableCoupon: true,
      enableRecommend: true,
      maxRecommendReward: 100,
      classReminderHours: 24,
      enableClassReminder: true,
      maxLogDays: 30
    },
    loading: true
  },

  onLoad: function () {
    this.loadData()
  },

  async loadData() {
    util.showLoading()
    try {
      const result = await util.callFunction('system', {
        action: 'getAllConfig'
      })
      
      if (result.data) {
        this.setData({
          configs: { ...this.data.configs, ...result.data },
          loading: false
        })
      } else {
        this.setData({ loading: false })
      }
    } catch (err) {
      util.showError('加载配置失败')
      this.setData({ loading: false })
    } finally {
      util.hideLoading()
    }
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field
    let value = e.detail.value
    
    if (field === 'lowHoursWarning' || field === 'maxRecommendReward' || field === 'classReminderHours' || field === 'maxLogDays') {
      value = parseInt(value) || 0
    }
    
    this.setData({
      [`configs.${field}`]: value
    })
  },

  onSwitchChange(e) {
    const field = e.currentTarget.dataset.field
    this.setData({
      [`configs.${field}`]: e.detail.value
    })
  },

  async onSave() {
    util.showLoading('保存中...')
    try {
      await util.callFunction('system', {
        action: 'batchSetConfig',
        data: this.data.configs
      })
      
      await util.callFunction('system', {
        action: 'addLog',
        data: {
          type: 'system',
          module: '系统配置',
          action: '修改系统参数',
          detail: '更新了系统配置参数',
          operatorName: app.globalData.userInfo?.nickName || '管理员'
        }
      })
      
      util.showSuccess('保存成功')
    } catch (err) {
      util.showError(err.error || '保存失败')
    } finally {
      util.hideLoading()
    }
  },

  onPullDownRefresh() {
    this.loadData().then(() => wx.stopPullDownRefresh())
  }
})
