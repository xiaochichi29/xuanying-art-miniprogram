const util = require('../../utils/util.js')
const config = require('../../config.js')
const app = getApp()

Page({
  data: {
    isEdit: false,
    classId: '',
    name: '',
    subject: '',
    level: '',
    teacherId: '',
    teacherName: '',
    maxStudents: '',
    classroom: '',
    status: 'active',
    remark: '',
    teachers: [],
    levels: ['启蒙', '初级', '中级', '高级'],
    statusOptions: ['启用', '停用'],
    statusIndex: 0,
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
      this.setData({ isEdit: true, classId: id })
      this.loadClassDetail(id)
    } else {
      this.loadTeachers()
    }
  },

  loadTeachers: async function () {
    try {
      const result = await util.callFunction('teacher', { action: 'getAllTeachers' })
      this.setData({
        teachers: result.data || [],
        loading: false
      })
    } catch (err) {
      util.showError('加载老师列表失败')
      this.setData({ loading: false })
    }
  },

  loadClassDetail: async function (id) {
    util.showLoading()
    try {
      await this.loadTeachers()

      const result = await util.callFunction('class', {
        action: 'getClassDetail',
        classId: id
      })

      const cls = result.data || {}
      const statusIndex = cls.status === 'inactive' ? 1 : 0

      this.setData({
        name: cls.name || '',
        subject: cls.subject || '',
        level: cls.level || '',
        teacherId: cls.teacherId || '',
        teacherName: cls.teacherName || '',
        maxStudents: cls.maxStudents ? String(cls.maxStudents) : '',
        classroom: cls.classroom || '',
        status: cls.status || 'active',
        statusIndex,
        remark: cls.remark || '',
        loading: false
      })
    } catch (err) {
      util.showError('加载班级信息失败')
      this.setData({ loading: false })
    } finally {
      util.hideLoading()
    }
  },

  onNameInput: function (e) {
    this.setData({ name: e.detail.value })
  },

  onSubjectInput: function (e) {
    this.setData({ subject: e.detail.value })
  },

  onLevelChange: function (e) {
    const index = parseInt(e.detail.value)
    this.setData({ level: this.data.levels[index] })
  },

  onTeacherChange: function (e) {
    const index = parseInt(e.detail.value)
    const teacher = this.data.teachers[index]
    this.setData({
      teacherId: teacher?._id || '',
      teacherName: teacher?.name || ''
    })
  },

  onMaxStudentsInput: function (e) {
    this.setData({ maxStudents: e.detail.value })
  },

  onClassroomInput: function (e) {
    this.setData({ classroom: e.detail.value })
  },

  onStatusChange: function (e) {
    const index = parseInt(e.detail.value)
    this.setData({
      statusIndex: index,
      status: index === 1 ? 'inactive' : 'active'
    })
  },

  onRemarkInput: function (e) {
    this.setData({ remark: e.detail.value })
  },

  submit: async function () {
    if (!this.data.name) {
      util.showError('请填写班级名称')
      return
    }

    this.setData({ submitting: true })
    try {
      const classData = {
        name: this.data.name,
        subject: this.data.subject,
        level: this.data.level,
        teacherId: this.data.teacherId,
        teacherName: this.data.teacherName,
        maxStudents: this.data.maxStudents ? parseInt(this.data.maxStudents) : undefined,
        classroom: this.data.classroom,
        status: this.data.status,
        remark: this.data.remark
      }

      if (classData.maxStudents === undefined) {
        delete classData.maxStudents
      }

      if (this.data.isEdit) {
        await util.callFunction('class', {
          action: 'updateClass',
          classId: this.data.classId,
          classData
        })
        util.showSuccess('更新成功')
      } else {
        await util.callFunction('class', {
          action: 'addClass',
          classData
        })
        util.showSuccess('添加成功')
      }

      setTimeout(() => wx.navigateBack(), 1500)
    } catch (err) {
      util.showError(err && err.message ? err.message : '保存失败')
    } finally {
      this.setData({ submitting: false })
    }
  }
})
