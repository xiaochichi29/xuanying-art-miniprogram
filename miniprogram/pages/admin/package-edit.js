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
      hours: '',
      price: '',
      originalPrice: '',
      description: '',
      sort: 0,
      status: 'active'
    }
  },

  lifetimes: {
    attached() {
      if (this.properties.editData) {
        this.setData({
          formData: { ...this.properties.editData }
        })
      }
    }
  },

  methods: {
    onClose() {
      this.triggerEvent('close')
    },

    onInput(e) {
      const { field } = e.currentTarget.dataset
      this.setData({
        [`formData.${field}`]: e.detail.value
      })
    },

    async onSave() {
      const { formData } = this.data
      
      if (!formData.name) {
        util.showError('请输入套餐名称')
        return
      }
      if (!formData.hours || formData.hours <= 0) {
        util.showError('请输入有效的课时数')
        return
      }
      if (!formData.price || formData.price <= 0) {
        util.showError('请输入有效的价格')
        return
      }

      util.showLoading('保存中...')
      try {
        const action = this.properties.editData ? 'updatePackage' : 'addPackage'
        const params = this.properties.editData
          ? { action, packageId: this.properties.editData._id, data: formData }
          : { action, data: formData }
        
        await util.callFunction('package', params)
        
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
