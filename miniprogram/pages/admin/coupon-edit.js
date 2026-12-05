const util = require('../../utils/util.js')
const app = getApp()

Component({
  properties: {
    editData: {
      type: Object,
      value: null
    }
  },

  data: {
    formData: {
      name: '',
      type: 'fixed',
      value: '',
      minAmount: '',
      totalCount: '',
      startTime: '',
      endTime: '',
      sort: 0
    },
    typeOptions: [
      { label: '直减券', value: 'fixed' },
      { label: '满减券', value: 'threshold' },
      { label: '折扣券', value: 'discount' }
    ],
    typeIndex: 0,
    currentTypeLabel: '直减券'
  },

  lifetimes: {
    attached() {
      if (this.properties.editData) {
        const editData = this.properties.editData
        const typeIndex = this.data.typeOptions.findIndex(t => t.value === editData.type)
        this.setData({
          formData: { ...editData },
          typeIndex: typeIndex >= 0 ? typeIndex : 0,
          currentTypeLabel: this.data.typeOptions[typeIndex >= 0 ? typeIndex : 0].label
        })
      } else {
        // 设置默认时间
        const today = new Date()
        const endDate = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000)
        this.setData({
          'formData.startTime': this.formatDate(today),
          'formData.endTime': this.formatDate(endDate)
        })
      }
    }
  },

  methods: {
    formatDate(date) {
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      return `${year}-${month}-${day}`
    },

    onClose() {
      this.triggerEvent('close')
    },

    onInput(e) {
      const { field } = e.currentTarget.dataset
      this.setData({
        [`formData.${field}`]: e.detail.value
      })
    },

    onTypeChange(e) {
      const index = e.detail.value
      this.setData({
        typeIndex: index,
        'formData.type': this.data.typeOptions[index].value,
        currentTypeLabel: this.data.typeOptions[index].label
      })
    },

    async onSave() {
      const { formData } = this.data
      
      if (!formData.name) {
        util.showError('请输入优惠券名称')
        return
      }
      if (!formData.value) {
        util.showError('请输入优惠金额/折扣')
        return
      }
      if (formData.type === 'threshold' && !formData.minAmount) {
        util.showError('请输入满减门槛')
        return
      }
      if (!formData.totalCount) {
        util.showError('请输入发放数量')
        return
      }
      if (!formData.startTime || !formData.endTime) {
        util.showError('请选择有效期')
        return
      }

      util.showLoading('保存中...')
      try {
        const action = this.properties.editData ? 'updateCoupon' : 'addCoupon'
        const params = { action, data: formData }
        
        await util.callFunction('marketing', params)
        
        util.showSuccess('保存成功')
        this.triggerEvent('success')
      } catch (err) {
        util.showError(err.error || '保存失败')
      } finally {
        util.hideLoading()
      }
    }
  }
})
