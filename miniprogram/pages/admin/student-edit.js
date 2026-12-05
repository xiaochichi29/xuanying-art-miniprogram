// pages/admin/student-edit.js
const util = require('../../utils/util.js')
const config = require('../../config.js')
const app = getApp()

Page({
  data: {
    isEdit: false,
    studentId: '',
    name: '',
    gender: '男',
    phone: '',
    birthday: '',
    subject: '',
    classId: '',
    className: '',
    parentName: '',
    parentOpenid: '',
    remark: '',
    classes: [],
    genders: ['男', '女'],
    // 课时卡相关
    createCard: true, // 是否创建课时卡
    cardName: '标准课时卡',
    totalHours: 48,
    giftHours: 0,
    price: '',
    expiryDate: '',
    cardRemark: '',
    // 家长搜索相关
    searchParentKeyword: '',
    searchParentResults: [],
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
      this.setData({ isEdit: true, studentId: id })
      this.loadStudentDetail(id)
    } else {
      this.loadClasses()
    }
  },

  // 加载学员详情
  loadStudentDetail: async function (id) {
    util.showLoading()
    try {
      const result = await util.callFunction('student', {
        action: 'getStudentDetail',
        studentId: id
      })
      
      const student = result.data?.student || {}
      this.setData({
        name: student.name || '',
        gender: student.gender || '男',
        phone: student.phone || '',
        birthday: student.birthday || '',
        subject: student.subject || '',
        classId: student.classId || '',
        className: student.className || '',
        parentName: student.parentName || '',
        parentOpenid: student.parentOpenid || '',
        remark: student.remark || ''
      })
      
      this.loadClasses()
    } catch (err) {
      util.showError('加载学员信息失败')
    } finally {
      util.hideLoading()
      this.setData({ loading: false })
    }
  },

  // 加载班级列表
  loadClasses: async function () {
    try {
      const result = await util.callFunction('schedule', {
        action: 'getAllClasses'
      })
      this.setData({
        classes: result.data || [],
        loading: false
      })
    } catch (err) {
      util.showError('加载班级列表失败')
      this.setData({ loading: false })
    }
  },

  // 姓名输入
  onNameInput: function (e) {
    this.setData({ name: e.detail.value })
  },

  // 性别选择
  onGenderChange: function (e) {
    this.setData({ gender: this.data.genders[e.detail.value] })
  },

  // 手机号输入
  onPhoneInput: function (e) {
    this.setData({ phone: e.detail.value })
  },

  // 生日选择
  onBirthdayChange: function (e) {
    this.setData({ birthday: e.detail.value })
  },

  // 科目输入
  onSubjectInput: function (e) {
    this.setData({ subject: e.detail.value })
  },

  // 班级选择
  onClassChange: function (e) {
    const index = e.detail.value
    const cls = this.data.classes[index]
    this.setData({
      classId: cls?._id || '',
      className: cls?.name || ''
    })
  },

  // 家长姓名输入
  onParentNameInput: function (e) {
    this.setData({ parentName: e.detail.value })
  },

  // 备注输入
  onRemarkInput: function (e) {
    this.setData({ remark: e.detail.value })
  },

  // 是否创建课时卡
  onCreateCardChange: function (e) {
    this.setData({ createCard: e.detail.value })
  },

  // 课时卡名称
  onCardNameInput: function (e) {
    this.setData({ cardName: e.detail.value })
  },

  // 总课时
  onTotalHoursInput: function (e) {
    this.setData({ totalHours: parseInt(e.detail.value) || 0 })
  },

  // 赠送课时
  onGiftHoursInput: function (e) {
    this.setData({ giftHours: parseInt(e.detail.value) || 0 })
  },

  // 价格
  onPriceInput: function (e) {
    this.setData({ price: e.detail.value })
  },

  // 有效期
  onExpiryDateChange: function (e) {
    this.setData({ expiryDate: e.detail.value })
  },

  // 课时卡备注
  onCardRemarkInput: function (e) {
    this.setData({ cardRemark: e.detail.value })
  },

  // 提交保存
  submit: async function () {
    if (!this.data.name) {
      util.showError('请填写学员姓名')
      return
    }

    this.setData({ submitting: true })
    try {
      const studentData = {
        name: this.data.name,
        gender: this.data.gender,
        phone: this.data.phone,
        birthday: this.data.birthday,
        subject: this.data.subject,
        classId: this.data.classId,
        className: this.data.className,
        parentName: this.data.parentName,
        remark: this.data.remark
      }

      if (this.data.isEdit) {
        await util.callFunction('student', {
          action: 'updateStudent',
          studentId: this.data.studentId,
          studentData
        })
        util.showSuccess('更新成功')
      } else {
        // 构建课时卡数据
        let cardData = null
        if (this.data.createCard) {
          cardData = {
            name: this.data.cardName,
            totalHours: this.data.totalHours,
            giftHours: this.data.giftHours,
            price: this.data.price ? parseFloat(this.data.price) : null,
            expiryDate: this.data.expiryDate || null,
            remark: this.data.cardRemark
          }
        }

        await util.callFunction('student', {
          action: 'addStudent',
          studentData,
          cardData, // 传递课时卡数据
          isAdminAdd: true // 标识是管理员添加
        })
        util.showSuccess('添加成功')
      }
      
      setTimeout(() => wx.navigateBack(), 1500)
    } catch (err) {
      util.showError('保存失败')
    } finally {
      this.setData({ submitting: false })
    }
  },

  // 搜索家长关键词输入
  onSearchParentKeywordInput: function (e) {
    this.setData({ searchParentKeyword: e.detail.value })
  },

  // 搜索家长
  searchParent: async function () {
    const keyword = this.data.searchParentKeyword.trim()
    if (!keyword) {
      util.showInfo('请输入搜索关键词')
      return
    }
    util.showLoading()
    try {
      const result = await util.callFunction('users', {
        action: 'searchUsers',
        keyword: keyword,
        role: 'parent'
      })
      this.setData({ searchParentResults: result.data || [] })
    } catch (err) {
      util.showError('搜索失败')
    } finally {
      util.hideLoading()
    }
  },

  // 关联家长
  linkParent: async function (e) {
    const openid = e.currentTarget.dataset.openid
    util.showLoading('关联中...')
    try {
      await util.callFunction('student', {
        action: 'linkParentByAdmin',
        studentId: this.data.studentId,
        parentOpenid: openid
      })
      util.showSuccess('关联成功')
      this.setData({ 
        parentOpenid: openid,
        searchParentResults: [],
        searchParentKeyword: ''
      })
    } catch (err) {
      util.showError(err.error || '关联失败')
    } finally {
      util.hideLoading()
    }
  },

  // 解除家长关联
  unlinkParent: async function () {
    wx.showModal({
      title: '确认解除',
      content: '确定要解除与该家长的关联吗？',
      confirmColor: '#ff4d4f',
      success: async (res) => {
        if (res.confirm) {
          util.showLoading('解除中...')
          try {
            await util.callFunction('student', {
              action: 'unlinkParent',
              studentId: this.data.studentId
            })
            util.showSuccess('已解除关联')
            this.setData({ parentOpenid: '' })
          } catch (err) {
            util.showError('解除失败')
          } finally {
            util.hideLoading()
          }
        }
      }
    })
  }
})
