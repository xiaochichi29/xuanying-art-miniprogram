const util = require('../../utils/util.js')
const app = getApp()

Page({
  data: {
    currentTab: 0,
    tabs: ['推荐', '环境', '活动', '获奖', '名师', '作品'],
    tabTypes: ['recommend', 'environment', 'activity', 'award', 'teacher', 'work'],
    showcaseList: [],
    banners: [],
    loading: true,
    swiperCurrent: 0
  },

  onLoad: function () {
    this.loadData()
  },

  onShow: function () {
    if (app.globalData.openid) {
      this.loadData()
    }
  },

  async loadData() {
    util.showLoading()
    try {
      const result = await util.callFunction('showcase', {
        action: 'getShowcase',
        type: 'all'
      })
      
      const allData = result.data || []
      const banners = allData.filter(item => item.type === 'banner' && item.isBanner)
      const currentType = this.data.tabTypes[this.data.currentTab]
      const showcaseList = this.filterDataByType(allData, currentType)
      
      this.setData({
        banners,
        showcaseList,
        loading: false
      })
    } catch (err) {
      util.showError('加载失败')
      this.setData({ loading: false })
    } finally {
      util.hideLoading()
    }
  },

  filterDataByType(data, type) {
    if (type === 'recommend') {
      return data.filter(item => item.isRecommend)
    }
    return data.filter(item => item.type === type)
  },

  switchTab(e) {
    const index = e.currentTarget.dataset.index
    const type = this.data.tabTypes[index]
    
    this.setData({ currentTab: index })
    this.filterShowcase(type)
  },

  async filterShowcase(type) {
    util.showLoading()
    try {
      const result = await util.callFunction('showcase', {
        action: 'getShowcase',
        type: type === 'recommend' ? 'all' : type
      })
      
      const allData = result.data || []
      const showcaseList = this.filterDataByType(allData, type)
      
      this.setData({ showcaseList })
    } catch (err) {
      util.showError('加载失败')
    } finally {
      util.hideLoading()
    }
  },

  onSwiperChange(e) {
    this.setData({ swiperCurrent: e.detail.current })
  },

  onItemTap(e) {
    const item = e.currentTarget.dataset.item
    wx.previewImage({
      urls: item.images || [item.image]
    })
  },

  onPullDownRefresh: function () {
    this.loadData().then(() => wx.stopPullDownRefresh())
  }
})
