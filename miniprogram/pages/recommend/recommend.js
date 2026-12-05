const util = require('../../utils/util.js')
const app = getApp()

Page({
  data: {
    recommendCode: '',
    recommendCount: 0,
    recommendRecords: [],
    loading: true
  },

  onLoad() {
    this.loadData()
  },

  async loadData() {
    util.showLoading()
    try {
      // 获取推荐码
      const codeResult = await util.callFunction('marketing', {
        action: 'getMyRecommendCode'
      })
      
      // 获取推荐记录
      const recordsResult = await util.callFunction('marketing', {
        action: 'getRecommendRecords'
      })
      
      this.setData({
        recommendCode: codeResult.data?.code || '',
        recommendCount: codeResult.data?.recommendCount || 0,
        recommendRecords: recordsResult.data || [],
        loading: false
      })
    } catch (err) {
      util.showError('加载失败')
      this.setData({ loading: false })
    } finally {
      util.hideLoading()
    }
  },

  copyCode() {
    const code = this.data.recommendCode
    if (!code) {
      util.showInfo('暂无推荐码')
      return
    }
    
    wx.setClipboardData({
      data: code,
      success: () => {
        util.showSuccess('已复制推荐码')
      }
    })
  },

  shareCode() {
    // 分享推荐码给好友
    wx.showShareMenu({
      withShareTicket: true
    })
  },

  onShareAppMessage() {
    return {
      title: '推荐你来这个培训机构，用我的推荐码有优惠！',
      path: `/pages/index/index?recommendCode=${this.data.recommendCode}`,
      imageUrl: ''
    }
  },

  onPullDownRefresh() {
    this.loadData().then(() => wx.stopPullDownRefresh())
  }
})