const util = require('../../utils/util.js')
const app = getApp()

Page({
  data: {
    packages: [],
    loading: true,
    showAddDialog: false,
    editData: null
  },

  onLoad() {
    this.loadData()
  },

  async loadData() {
    util.showLoading()
    try {
      const result = await util.callFunction('package', {
        action: 'getAllPackages'
      })
      this.setData({
        packages: result.data || [],
        loading: false
      })
    } catch (err) {
      util.showError('加载失败')
      this.setData({ loading: false })
    } finally {
      util.hideLoading()
    }
  },

  onAddTap() {
    this.setData({
      showAddDialog: true,
      editData: null
    })
  },

  onEditTap(e) {
    const item = e.currentTarget.dataset.item
    this.setData({
      showAddDialog: true,
      editData: item
    })
  },

  async onDeleteTap(e) {
    const itemId = e.currentTarget.dataset.id
    const confirmed = await util.showModal('提示', '确定删除这个套餐吗？')
    
    if (!confirmed) return
    
    util.showLoading()
    try {
      await util.callFunction('package', {
        action: 'deletePackage',
        packageId: itemId
      })
      util.showSuccess('删除成功')
      this.loadData()
    } catch (err) {
      util.showError('删除失败')
    } finally {
      util.hideLoading()
    }
  },

  onCloseDialog() {
    this.setData({ showAddDialog: false })
  },

  onSaveSuccess() {
    this.onCloseDialog()
    this.loadData()
  },

  onPullDownRefresh() {
    this.loadData().then(() => wx.stopPullDownRefresh())
  }
})
