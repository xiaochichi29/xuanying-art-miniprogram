// pages/admin/teacher-edit.js
const util = require('../../utils/util.js')
const config = require('../../config.js')
const app = getApp()

Page({
  data: {
    isEdit: false,
    teacherId: '',
    name: '',
    phone: '',
    subject: '',
    className: '',
    openid: '',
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
      this.setData({ isEdit: true, teacherId: id })
      this.loadTeacherDetail(id)
    } else {
      this.setData({ loading: false })
    }
  },

  // 加载老师详情
  loadTeacherDetail: async function (id) {
    util.showLoading()
    try {
      const result = await util.callFunction('teacher', {
        action: 'getTeacherDetail',
        teacherId: id
      })
      
      const teacher = result.data || {}
      this.setData({
        name: teacher.name || '',
        phone: teacher.phone || '',
        subject: teacher.subject || '',
        className: teacher.className || '',
        openid: teacher.openid || '',
        loading: false
      })
    } catch (err) {
      util.showError('加载老师信息失败')
      this.setData({ loading: false })
    } finally {
      util.hideLoading()
    }
  },

  // 输入框变化
  onNameInput: function (e) {
    this.setData({ name: e.detail.value })
  },
  onPhoneInput: function (e) {
    this.setData({ phone: e.detail.value })
  },
  onSubjectInput: function (e) {
    this.setData({ subject: e.detail.value })
  },
  onClassNameInput: function (e) {
    this.setData({ className: e.detail.value })
  },
  onOpenidInput: function (e) {
    this.setData({ openid: e.detail.value })
  },

  // 提交保存
  submit: async function () {
    if (!this.data.name) {
      util.showError('请填写老师姓名')
      return
    }

    this.setData({ submitting: true })
    try {
      const teacherData = {
        name: this.data.name,
        phone: this.data.phone,
        subject: this.data.subject,
        className: this.data.className,
        openid: this.data.openid
      }

      if (this.data.isEdit) {
        await util.callFunction('teacher', {
          action: 'updateTeacher',
          teacherId: this.data.teacherId,
          teacherData
        })
        util.showSuccess('更新成功')
      } else {
        await util.callFunction('teacher', {
          action: 'addTeacher',
          teacherData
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
