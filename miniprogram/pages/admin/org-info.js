const util = require('../../utils/util.js')
const app = getApp()

Page({
  data: {
    orgInfo: {
      name: '艺培教育',
      logo: '',
      address: '',
      phone: '',
      email: '',
      description: '',
      businessHours: '09:00-21:00',
      wechat: ''
    },
    loading: true,
    uploading: false
  },

  onLoad: function () {
    this.loadData()
  },

  async loadData() {
    util.showLoading()
    try {
      const result = await util.callFunction('system', {
        action: 'getOrgInfo'
      })
      this.setData({
        orgInfo: result.data || this.data.orgInfo,
        loading: false
      })
    } catch (err) {
      util.showError('加载机构信息失败')
      this.setData({ loading: false })
    } finally {
      util.hideLoading()
    }
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field
    const value = e.detail.value
    this.setData({
      [`orgInfo.${field}`]: value
    })
  },

  async onUploadLogo() {
    try {
      const result = await util.chooseAndUploadImage({
        cloudPathPrefix: 'org'
      })
      
      if (result.success) {
        this.setData({
          'orgInfo.logo': result.fileID
        })
        util.showSuccess('Logo上传成功')
      }
    } catch (err) {
      util.showError('上传失败')
    }
  },

  async onSave() {
    const { orgInfo } = this.data
    
    if (!orgInfo.name) {
      util.showError('请输入机构名称')
      return
    }

    util.showLoading('保存中...')
    try {
      await util.callFunction('system', {
        action: 'setOrgInfo',
        data: orgInfo
      })
      
      await util.callFunction('system', {
        action: 'addLog',
        data: {
          type: 'system',
          module: '机构管理',
          action: '修改机构信息',
          detail: '更新了机构基本信息',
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
