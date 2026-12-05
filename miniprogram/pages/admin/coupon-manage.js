const util = require('../../utils/util.js')
const app = getApp()

Page({
  data: {
    coupons: [],
    loading: true,
    showAddDialog: false,
    showIssueDialog: false,
    editData: null,
    currentCoupon: null,
    myStudents: []
  },

  onLoad() {
    this.loadData()
  },

  async loadData() {
    util.showLoading()
    try {
      const result = await util.callFunction('marketing', {
        action: 'getAllCoupons'
      })
      this.setData({
        coupons: result.data || [],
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

  async onIssueTap(e) {
    const coupon = e.currentTarget.dataset.item
    
    // 加载学员列表用于发放
    try {
      const studentResult = await util.callFunction('student', {
        action: 'getAllStudents'
      })
      
      this.setData({
        showIssueDialog: true,
        currentCoupon: coupon,
        myStudents: studentResult.data || []
      })
    } catch (err) {
      util.showError('加载学员失败')
    }
  },

  onCloseAddDialog() {
    this.setData({ showAddDialog: false })
  },

  onCloseIssueDialog() {
    this.setData({ showIssueDialog: false })
  },

  onSaveSuccess() {
    this.onCloseAddDialog()
    this.loadData()
  },

  async onConfirmIssue(e) {
    const { couponId, studentId, studentName } = e.detail
    
    util.showLoading('发放中...')
    try {
      await util.callFunction('marketing', {
        action: 'issueCoupon',
        data: { couponId, studentId, studentName }
      })
      
      util.showSuccess('发放成功')
      this.onCloseIssueDialog()
      this.loadData()
    } catch (err) {
      util.showError(err.error || '发放失败')
    } finally {
      util.hideLoading()
    }
  },

  onPullDownRefresh() {
    this.loadData().then(() => wx.stopPullDownRefresh())
  }
})
