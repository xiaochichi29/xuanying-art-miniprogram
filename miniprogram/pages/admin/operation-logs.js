const util = require('../../utils/util.js')
const app = getApp()

Page({
  data: {
    logs: [],
    loading: true,
    currentType: 'all',
    currentTypeIndex: 0,
    currentTypeLabel: '全部',
    typeOptions: [
      { label: '全部', value: 'all' },
      { label: '系统', value: 'system' },
      { label: '学员', value: 'student' },
      { label: '老师', value: 'teacher' },
      { label: '财务', value: 'finance' },
      { label: '其他', value: 'other' }
    ],
    startDate: '',
    endDate: ''
  },

  onLoad: function () {
    this.loadData()
  },

  async loadData() {
    util.showLoading()
    try {
      const { currentType, startDate, endDate } = this.data
      
      const result = await util.callFunction('system', {
        action: 'getLogs',
        type: currentType,
        limit: 100,
        startDate: startDate || null,
        endDate: endDate || null
      })
      
      const logs = (result.data || []).map(log => {
        return {
          ...log,
          formatTime: this.formatTime(log.createTime),
          typeIcon: this.getTypeIcon(log.type)
        }
      })
      
      this.setData({
        logs,
        loading: false
      })
    } catch (err) {
      util.showError('加载日志失败')
      this.setData({ loading: false })
    } finally {
      util.hideLoading()
    }
  },

  formatTime(timeStr) {
    if (!timeStr) return ''
    const date = new Date(timeStr)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const hour = String(date.getHours()).padStart(2, '0')
    const minute = String(date.getMinutes()).padStart(2, '0')
    return `${year}-${month}-${day} ${hour}:${minute}`
  },

  getTypeIcon(type) {
    const iconMap = {
      'system': '⚙️',
      'student': '👶',
      'teacher': '👨‍🏫',
      'finance': '💰',
      'other': '📝'
    }
    return iconMap[type] || '📝'
  },

  onTypeChange(e) {
    const index = e.detail.value
    this.setData({
      currentType: this.data.typeOptions[index].value,
      currentTypeIndex: index,
      currentTypeLabel: this.data.typeOptions[index].label
    })
    this.loadData()
  },

  onStartDateChange(e) {
    this.setData({ startDate: e.detail.value })
  },

  onEndDateChange(e) {
    this.setData({ endDate: e.detail.value })
  },

  onFilter() {
    this.loadData()
  },

  onReset() {
    this.setData({
      currentType: 'all',
      currentTypeIndex: 0,
      currentTypeLabel: '全部',
      startDate: '',
      endDate: ''
    })
    this.loadData()
  },

  async onClearOldLogs() {
    const confirmed = await util.showModal('确认清理', '确定要清理30天前的旧日志吗？此操作不可恢复。')
    
    if (!confirmed) return
    
    util.showLoading('清理中...')
    try {
      const result = await util.callFunction('system', {
        action: 'clearOldLogs'
      })
      
      await util.callFunction('system', {
        action: 'addLog',
        data: {
          type: 'system',
          module: '日志管理',
          action: '清理旧日志',
          detail: `清理了${result.data?.removed || 0}条旧日志`,
          operatorName: app.globalData.userInfo?.nickName || '管理员'
        }
      })
      
      util.showSuccess(`已清理${result.data?.removed || 0}条旧日志`)
      this.loadData()
    } catch (err) {
      util.showError('清理失败')
    } finally {
      util.hideLoading()
    }
  },

  onPullDownRefresh() {
    this.loadData().then(() => wx.stopPullDownRefresh())
  }
})
