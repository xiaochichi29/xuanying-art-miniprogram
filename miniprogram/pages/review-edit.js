// pages/review-edit.js
const util = require('../utils/util.js')
const config = require('../config.js')
const app = getApp()

Page({
  data: {
    reviewId: '',
    studentId: '',
    studentName: '',
    scheduleId: '',
    className: '',
    date: '',
    content: '',
    rating: 3, // 1-5
    images: [],
    submitting: false,
    loading: true
  },

  onLoad: function (options) {
    const { studentId, studentName, scheduleId, className, date, reviewId } = options
    
    this.setData({
      studentId,
      studentName,
      scheduleId,
      className,
      date,
      reviewId
    })
    
    if (reviewId) {
      this.loadReview(reviewId)
    } else {
      this.setData({ loading: false })
    }
  },

  // 加载已有点评
  loadReview: async function (reviewId) {
    try {
      const result = await util.callFunction('review', {
        action: 'getStudentReviews',
        studentId: this.data.studentId
      })
      
      const reviews = result.data || []
      const review = reviews.find(r => r._id === reviewId)
      
      if (review) {
        this.setData({
          content: review.content || '',
          rating: review.rating || 3,
          images: review.images || [],
          loading: false
        })
      } else {
        this.setData({ loading: false })
      }
    } catch (err) {
      util.showError('加载点评失败')
      this.setData({ loading: false })
    }
  },

  // 内容输入
  onContentInput: function (e) {
    this.setData({ content: e.detail.value })
  },

  // 评分选择
  onRatingChange: function (e) {
    const rating = parseInt(e.currentTarget.dataset.rating)
    this.setData({ rating })
  },

  // 选择并上传图片
  chooseImage: async function () {
    const that = this
    wx.chooseImage({
      count: 9 - that.data.images.length,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: async function (res) {
        const tempFilePaths = res.tempFilePaths
        
        util.showLoading('上传中...')
        try {
          // 批量上传图片
          const uploadResults = await util.uploadFiles(tempFilePaths, {
            cloudPathPrefix: 'reviews'
          })
          
          // 获取成功上传的fileID
          const newFileIDs = uploadResults
            .filter(result => result.success)
            .map(result => result.fileID)
          
          that.setData({
            images: [...that.data.images, ...newFileIDs]
          })
          
          util.showSuccess(`成功上传${newFileIDs.length}张图片`)
        } catch (err) {
          util.showError('上传失败，请重试')
        } finally {
          util.hideLoading()
        }
      }
    })
  },

  // 删除图片
  removeImage: function (e) {
    const index = e.currentTarget.dataset.index
    const images = [...this.data.images]
    images.splice(index, 1)
    this.setData({ images })
  },

  // 提交
  submit: async function () {
    if (!this.data.content.trim()) {
      util.showError('请填写点评内容')
      return
    }

    this.setData({ submitting: true })
    try {
      const reviewData = {
        studentId: this.data.studentId,
        studentName: this.data.studentName,
        scheduleId: this.data.scheduleId,
        className: this.data.className,
        date: this.data.date,
        content: this.data.content,
        rating: this.data.rating,
        images: this.data.images // 简化版，实际项目需要上传云存储
      }

      if (this.data.reviewId) {
        await util.callFunction('review', {
          action: 'updateReview',
          reviewId: this.data.reviewId,
          reviewData
        })
      } else {
        await util.callFunction('review', {
          action: 'addReview',
          reviewData
        })
      }

      util.showSuccess('保存成功')
      setTimeout(() => wx.navigateBack(), 1500)
    } catch (err) {
      util.showError('保存失败')
    } finally {
      this.setData({ submitting: false })
    }
  }
})
