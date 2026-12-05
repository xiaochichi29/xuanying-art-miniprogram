const util = require('../../utils/util.js')
const config = require('../../config.js')
const app = getApp()

Page({
  data: {
    students: [],
    loading: true,
    showAddDialog: false,
    editData: null,
    tempAvatar: '',
    classes: [], // 班级列表
    selectedClassIndex: '', // 选中的班级索引
    formData: {
      name: '',
      gender: 'female',
      birthday: '',
      phone: '',
      subject: '',
      classId: '',
      className: '',
      remark: '',
      avatar: ''
    }
  },

  onLoad() {
    wx.setNavigationBarTitle({ title: '我的宝贝' })
    this.loadData()
    this.loadClasses()
  },

  onShow() {
    if (app.globalData.openid) {
      this.loadData()
    }
  },

  // 加载班级列表
  async loadClasses() {
    try {
      const result = await util.callFunction('schedule', {
        action: 'getAllClasses'
      })
      this.setData({
        classes: result.data || []
      })
    } catch (err) {
      console.error('加载班级列表失败:', err)
    }
  },

  async loadData() {
    util.showLoading()
    try {
      const result = await util.callFunction('student', {
        action: 'getMyStudents'
      })
      
      this.setData({
        students: result.data || [],
        loading: false
      })
    } catch (err) {
      util.showError('加载失败')
      this.setData({ loading: false })
    } finally {
      util.hideLoading()
    }
  },

  onAddTap() {
    this.setData({
      showAddDialog: true,
      editData: null,
      tempAvatar: '',
      selectedClassIndex: '',
      formData: {
        name: '',
        gender: 'female',
        birthday: '',
        phone: '',
        subject: '',
        classId: '',
        className: '',
        remark: '',
        avatar: ''
      }
    })
  },

  onEditTap(e) {
    const student = e.currentTarget.dataset.student
    const selectedIndex = this.data.classes.findIndex(c => c._id === student.classId)
    this.setData({
      showAddDialog: true,
      editData: student,
      tempAvatar: student.avatar || '',
      selectedClassIndex: selectedIndex >= 0 ? selectedIndex : '',
      formData: {
        name: student.name || '',
        gender: student.gender || 'female',
        birthday: student.birthday || '',
        phone: student.phone || '',
        subject: student.subject || '',
        classId: student.classId || '',
        className: student.className || '',
        remark: student.remark || '',
        avatar: student.avatar || ''
      }
    })
  },

  onCloseDialog() {
    this.setData({ showAddDialog: false })
  },

  onInput(e) {
    const { field } = e.currentTarget.dataset
    const key = 'formData.' + field
    this.setData({
      [key]: e.detail.value
    })
  },

  // 班级选择
  onClassChange(e) {
    const index = e.detail.value
    const cls = this.data.classes[index]
    this.setData({
      selectedClassIndex: index,
      'formData.classId': cls?._id || '',
      'formData.className': cls?.name || ''
    })
  },

  // 头像点击上传
  onAvatarTap(e) {
    const id = e.currentTarget.dataset.id
    this.chooseImageAndUpload((avatarUrl) => {
      // 更新学生头像
      this.updateStudentAvatar(id, avatarUrl)
    })
  },

  // 弹窗中的头像上传
  onUploadAvatar() {
    this.chooseImageAndUpload((avatarUrl) => {
      this.setData({
        tempAvatar: avatarUrl,
        'formData.avatar': avatarUrl
      })
    })
  },

  // 选择并上传图片
  async chooseImageAndUpload(callback) {
    try {
      const uploadResult = await util.chooseAndUploadImage({
        count: 1,
        cloudPathPrefix: 'avatars'
      })
      
      if (uploadResult.success && callback) {
        callback(uploadResult.fileID)
      }
    } catch (err) {
      util.showError(err.error || '上传失败')
    }
  },

  // 更新学生头像
  async updateStudentAvatar(studentId, avatarUrl) {
    try {
      await util.callFunction('student', {
        action: 'updateStudent',
        studentId: studentId,
        studentData: { avatar: avatarUrl }
      })
      
      // 更新本地数据
      const students = this.data.students.map(s => {
        if (s._id === studentId) {
          return { ...s, avatar: avatarUrl }
        }
        return s
      })
      
      this.setData({ students })
      util.showSuccess('头像更新成功')
    } catch (err) {
      util.showError(err.error || '更新失败')
    }
  },

  async onSave() {
    const { formData, editData } = this.data
    
    if (!formData.name) {
      util.showError('请输入宝贝姓名')
      return
    }

    util.showLoading('保存中...')
    try {
      if (editData) {
        // 编辑
        await util.callFunction('student', {
          action: 'updateStudent',
          studentId: editData._id,
          studentData: formData
        })
      } else {
        // 新增
        await util.callFunction('student', {
          action: 'addStudent',
          studentData: formData
        })
      }
      
      util.showSuccess('保存成功')
      this.onCloseDialog()
      this.loadData()
    } catch (err) {
      util.showError(err.error || '保存失败')
    } finally {
      util.hideLoading()
    }
  },

  onPullDownRefresh() {
    this.loadData().then(() => wx.stopPullDownRefresh())
  },

  onRadioChange(e) {
    const { field, value } = e.currentTarget.dataset
    const key = 'formData.' + field
    this.setData({
      [key]: value
    })
  },

  onDateChange(e) {
    const { field } = e.currentTarget.dataset
    const key = 'formData.' + field
    this.setData({
      [key]: e.detail.value
    })
  },

  stopPropagation() {
    // 阻止事件冒泡
  }
})
