// pages/admin/card-edit.js
const util = require('../../utils/util.js')
const config = require('../../config.js')
const app = getApp()

Page({
  data: {
    isEdit: false,
    cardId: '',
    cardName: '',
    totalHours: '',
    studentId: '',
    studentName: '',
    expireDate: '',
    status: 'active',
    students: [],
    loading: true,
    submitting: false
  },

  onLoad: function (options) {
    if (app.globalData.userRole !== 'admin') {
      util.showError('您没有管理员权限')
      setTimeout(() => wx.navigateBack(), 1500)
      return
    }
    
    const id = options.id
    if (id) {
      this.setData({ isEdit: true, cardId: id })
      this.loadCardDetail(id)
    } else {
      this.loadStudents()
    }
  },

  // 加载学员列表
  loadStudents: async function () {
    try {
      const result = await util.callFunction('student', {
        action: 'getAllStudents'
      })
      
      this.setData({
        students: result.data || [],
        loading: false
      })
    } catch (err) {
      util.showError('加载学员列表失败')
      this.setData({ loading: false })
    }
  },

  // 加载课时卡详情
  loadCardDetail: async function (id) {
    util.showLoading()
    try {
      // 先加载学员列表
      await this.loadStudents()
      
      // 加载课时卡详情
      const result = await util.callFunction('courseCard', {
        action: 'getCardDetail',
        cardId: id
      })
      
      const card = result.data || {}
      this.setData({
        cardName: card.cardName || '',
        totalHours: card.totalHours || '',
        studentId: card.studentId || '',
        studentName: card.studentName || '',
        expireDate: card.expireDate || '',
        status: card.status || 'active',
        loading: false
      })
    } catch (err) {
      util.showError('加载课时卡信息失败')
      this.setData({ loading: false })
    } finally {
      util.hideLoading()
    }
  },

  // 输入框变化
  onCardNameInput: function (e) {
    this.setData({ cardName: e.detail.value })
  },
  onTotalHoursInput: function (e) {
    this.setData({ totalHours: e.detail.value })
  },
  onExpireDateChange: function (e) {
    this.setData({ expireDate: e.detail.value })
  },

  // 学员选择
  onStudentChange: function (e) {
    const index = parseInt(e.detail.value)
    const student = this.data.students[index]
    this.setData({
      studentId: student?._id || '',
      studentName: student?.name || ''
    })
  },

  // 提交保存
  submit: async function () {
    if (!this.data.cardName) {
      util.showError('请填写课时卡名称')
      return
    }
    if (!this.data.totalHours) {
      util.showError('请填写总课时数')
      return
    }

    this.setData({ submitting: true })
    try {
      const cardData = {
        cardName: this.data.cardName,
        totalHours: parseInt(this.data.totalHours) || 0,
        studentId: this.data.studentId,
        expireDate: this.data.expireDate,
        status: this.data.status
      }

      if (this.data.isEdit) {
        await util.callFunction('courseCard', {
          action: 'updateCard',
          cardId: this.data.cardId,
          cardData
        })
        util.showSuccess('更新成功')
      } else {
        await util.callFunction('courseCard', {
          action: 'addCard',
          cardData
        })
        util.showSuccess('添加成功')
      }
      
      setTimeout(() => wx.navigateBack(), 1500)
    } catch (err) {
      util.showError('保存失败')
    } finally {
      this.setData({ submitting: false })
    }
  }
})
