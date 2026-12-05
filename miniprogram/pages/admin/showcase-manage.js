const util = require('../../utils/util.js')
const app = getApp()

Page({
  data: {
    showcaseList: [],
    loading: true,
    filterType: 'all',
    filterIndex: 0,
    typeOptions: [
      { label: '全部', value: 'all' },
      { label: '轮播图', value: 'banner' },
      { label: '校区环境', value: 'environment' },
      { label: '学员活动', value: 'activity' },
      { label: '获奖荣誉', value: 'award' },
      { label: '名师风采', value: 'teacher' },
      { label: '学员作品', value: 'work' }
    ],
    showAddDialog: false,
    editData: null
  },

  onLoad: function () {
    this.loadData()
  },

  async loadData() {
    util.showLoading()
    try {
      const result = await util.callFunction('showcase', {
        action: 'getAllShowcase'
      })
      
      let data = result.data || []
      if (this.data.filterType !== 'all') {
        data = data.filter(item => item.type === this.data.filterType)
      }
      
      // 添加 typeLabel 字段
      data = data.map(item => {
        const typeOption = this.data.typeOptions.find(t => t.value === item.type)
        return {
          ...item,
          typeLabel: typeOption ? typeOption.label : item.type
        }
      })
      
      this.setData({
        showcaseList: data,
        loading: false
      })
    } catch (err) {
      util.showError('加载失败')
      this.setData({ loading: false })
    } finally {
      util.hideLoading()
    }
  },

  onFilterChange(e) {
    const index = e.detail.value
    const filterType = this.data.typeOptions[index].value
    this.setData({ filterType, filterIndex: index })
    this.loadData()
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
    const confirmed = await util.showModal('提示', '确定删除这条内容吗？')
    
    if (!confirmed) return
    
    util.showLoading()
    try {
      await util.callFunction('showcase', {
        action: 'deleteShowcase',
        itemId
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

  onPullDownRefresh: function () {
    this.loadData().then(() => wx.stopPullDownRefresh())
  }
})
