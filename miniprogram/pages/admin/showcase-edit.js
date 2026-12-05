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
      title: '',
      description: '',
      type: 'environment',
      image: '',
      images: [],
      date: '',
      tag: '',
      sort: 0,
      isBanner: false,
      isRecommend: false
    },
    typeIndex: 1,
    typeOptions: [
      { label: '轮播图', value: 'banner' },
      { label: '校区环境', value: 'environment' },
      { label: '学员活动', value: 'activity' },
      { label: '获奖荣誉', value: 'award' },
      { label: '名师风采', value: 'teacher' },
      { label: '学员作品', value: 'work' }
    ]
  },

  lifetimes: {
    attached() {
      if (this.properties.editData) {
        const typeIndex = this.data.typeOptions.findIndex(t => t.value === this.properties.editData.type)
        this.setData({
          formData: { ...this.properties.editData },
          typeIndex: typeIndex >= 0 ? typeIndex : 1
        })
      }
    }
  },

  methods: {
    onClose() {
      this.triggerEvent('close')
    },

    onInput(e) {
      const field = e.currentTarget.dataset.field
      this.setData({
        [`formData.${field}`]: e.detail.value
      })
    },

    onTypeChange(e) {
      const index = e.detail.value
      const type = this.data.typeOptions[index].value
      this.setData({
        'formData.type': type,
        typeIndex: index
      })
    },

    async onImageTap() {
      try {
        const uploadResult = await util.chooseAndUploadImage({
          count: 1,
          cloudPathPrefix: 'showcase'
        })
        
        if (uploadResult.success) {
          this.setData({
            'formData.image': uploadResult.fileID,
            'formData.images': [uploadResult.fileID]
          })
          util.showSuccess('上传成功')
        }
      } catch (err) {
        util.showError(err.error || '上传失败')
      }
    },

    onSwitchChange(e) {
      const field = e.currentTarget.dataset.field
      this.setData({
        [`formData.${field}`]: e.detail.value
      })
    },

    async onSave() {
      const { formData } = this.data
      
      if (!formData.title) {
        util.showError('请填写标题')
        return
      }
      if (!formData.image) {
        util.showError('请上传图片')
        return
      }

      util.showLoading('保存中...')
      try {
        const action = this.properties.editData ? 'updateShowcase' : 'addShowcase'
        const params = this.properties.editData 
          ? { 
              action, 
              itemId: this.properties.editData._id, 
              data: formData 
            }
          : { 
              action, 
              data: formData 
            }
        
        await util.callFunction('showcase', params)
        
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
