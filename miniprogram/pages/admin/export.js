// pages/admin/export.js
const util = require('../../utils/util.js')
const app = getApp()

Page({
  data: {
    currentTab: 'students',
    startDate: '',
    endDate: '',
    previewData: [],
    totalCount: 0,
    loading: false,
    exporting: false
  },

  onLoad: function () {
    const today = util.formatDate(new Date())
    this.setData({
      endDate: today,
      startDate: util.formatDate(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000))
    })
    this.loadPreview()
  },

  switchTab: function (e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({ currentTab: tab })
    this.loadPreview()
  },

  bindStartDateChange: function (e) {
    this.setData({ startDate: e.detail.value })
    this.loadPreview()
  },

  bindEndDateChange: function (e) {
    this.setData({ endDate: e.detail.value })
    this.loadPreview()
  },

  loadPreview: async function () {
    this.setData({ loading: true })
    try {
      const result = await util.callFunction('export', {
        action: 'getExportPreview',
        type: this.data.currentTab,
        startDate: this.data.startDate,
        endDate: this.data.endDate
      })
      this.setData({
        previewData: result.data.preview || [],
        totalCount: result.data.totalCount || 0,
        loading: false
      })
    } catch (err) {
      util.showError('加载预览失败')
      this.setData({ loading: false })
    }
  },

  doExport: async function () {
    if (this.data.exporting) return
    this.setData({ exporting: true })
    util.showLoading('导出中...')

    try {
      const action = this.data.currentTab === 'students' ? 'exportStudents' : 'exportAttendance'
      const result = await util.callFunction('export', {
        action,
        startDate: this.data.startDate,
        endDate: this.data.endDate
      })

      if (result.success) {
        util.showSuccess('导出成功')
        // 微信小程序不支持直接下载文件到本地，提示用户复制
        this.showExportResult(result.data)
      } else {
        util.showError(result.error || '导出失败')
      }
    } catch (err) {
      util.showError('导出失败')
    } finally {
      this.setData({ exporting: false })
      util.hideLoading()
    }
  },

  showExportResult: function (data) {
    wx.showModal({
      title: '导出成功',
      content: `已导出 ${data.count} 条数据\n\n小程序暂不支持直接下载文件，请复制以下内容保存为 ${data.fileName}`,
      showCancel: true,
      confirmText: '复制内容',
      success: (res) => {
        if (res.confirm) {
          wx.setClipboardData({
            data: data.csvContent,
            success: () => {
              util.showSuccess('已复制到剪贴板')
            }
          })
        }
      }
    })
  }
})
