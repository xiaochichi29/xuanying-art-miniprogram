const util = require('../../utils/util.js')
const app = getApp()

Page({
  data: {
    users: [],
    loading: true,
    showEditDialog: false,
    currentUserId: null,
    editForm: {
      name: '',
      role: 'parent'
    }
  },

  onLoad() {
    this.loadData()
  },

  onShow() {
    if (app.globalData.openid) {
      this.loadData()
    }
  },

  async loadData() {
    util.showLoading()
    try {
      const result = await util.callFunction('users', {
        action: 'getUserList'
      })
      this.setData({
        users: result.data || [],
        loading: false
      })
    } catch (err) {
      util.showError('加载失败')
      this.setData({ loading: false })
    } finally {
      util.hideLoading()
    }
  },

  onEditTap(e) {
    const user = e.currentTarget.dataset.user
    this.setData({
      currentUserId: user._id,
      editForm: {
        name: user.nickName || user.name || '',
        role: user.role || 'parent'
      },
      showEditDialog: true
    })
  },

  onNameInput(e) {
    this.setData({
      'editForm.name': e.detail.value
    })
  },

  onSelectRole(e) {
    const role = e.currentTarget.dataset.role
    this.setData({
      'editForm.role': role
    })
  },

  onCloseDialog() {
    this.setData({
      showEditDialog: false,
      currentUserId: null,
      editForm: {
        name: '',
        role: 'parent'
      }
    })
  },

  async onSave() {
    if (!this.data.currentUserId) return
    
    util.showLoading('保存中...')
    try {
      await util.callFunction('users', {
        action: 'updateUserRole',
        userId: this.data.currentUserId,
        data: { 
          name: this.data.editForm.name,
          role: this.data.editForm.role 
        }
      })
      
      util.showSuccess('保存成功')
      this.onCloseDialog()
      this.loadData()
    } catch (err) {
      util.showError(err.error || '保存失败')
    } finally {
      util.hideLoading()
    }
  },

  // 获取角色显示文本
  getRoleText(role) {
    const roleMap = {
      'parent': '家长',
      'teacher': '老师',
      'admin': '管理员'
    }
    return roleMap[role] || '家长'
  },

  onPullDownRefresh() {
    this.loadData().then(() => wx.stopPullDownRefresh())
  },

  stopPropagation() {
    // 阻止冒泡
  }
})
