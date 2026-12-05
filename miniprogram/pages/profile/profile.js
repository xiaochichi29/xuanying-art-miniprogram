// pages/profile/profile.js
const util = require('../../utils/util.js')
const config = require('../../config.js')
const app = getApp()

const mockData = {
  parent: {
    userInfo: {
      nickName: '泡泡妈妈',
      avatarUrl: ''
    },
    roleText: '家长'
  },
  teacher: {
    userInfo: {
      nickName: '王老师',
      avatarUrl: ''
    },
    roleText: '老师'
  },
  admin: {
    userInfo: {
      nickName: '管理员',
      avatarUrl: ''
    },
    roleText: '管理员'
  }
}

Page({
  data: {
    userInfo: null,
    userRole: 'parent',
    roleText: '家长',
    menuList: [
      { icon: '🔔', name: '订阅消息', path: '', action: 'subscribe' },
      { icon: '📝', name: '我的消息', path: '', action: 'notification' },
      { icon: '📦', name: '我的订单', path: '', action: 'orders' },
      { icon: '📞', name: '联系我们', path: '' },
      { icon: '❓', name: '帮助中心', path: '' }
    ]
  },

  onLoad: function () {
    if (config.USE_MOCK) {
      this.loadMockData()
    } else {
      this.initPage()
    }
  },

  onShow: function () {
    if (config.USE_MOCK) {
      this.loadMockData()
    } else if (app.globalData.openid) {
      this.loadUserInfo()
    }
  },

  // 加载模拟数据
  loadMockData: function () {
    const role = app.globalData.userRole || 'parent'
    const mock = mockData[role] || mockData.parent

    this.setData({
      userInfo: mock.userInfo,
      userRole: role,
      roleText: mock.roleText
    })
  },

  // 初始化页面
  initPage: function () {
    const that = this
    if (app.globalData.openid) {
      this.loadUserInfo()
    } else {
      app.loginReadyCallback = function (res) {
        that.loadUserInfo()
      }
    }
  },

  // 加载用户信息
  loadUserInfo: async function () {
    const role = app.globalData.userRole || 'parent'
    const roleMap = {
      parent: '家长',
      teacher: '老师',
      admin: '管理员'
    }

    this.setData({
      userRole: role,
      roleText: roleMap[role] || '家长'
    })

    // 如果全局已经有用户信息，直接使用
    if (app.globalData.userInfo) {
      this.setData({
        userInfo: app.globalData.userInfo
      })
      return
    }

    // 从云数据库拉取当前用户信息
    try {
      const result = await util.callFunction('users', { action: 'getCurrentUser' })
      if (result.success && result.data) {
        this.setData({
          userInfo: result.data
        })
        app.globalData.userInfo = result.data
      }
    } catch (err) {
      console.error('加载用户信息失败:', err)
    }
  },

  // 选择头像
  onChooseAvatar: async function (e) {
    const avatarUrl = e.detail.avatarUrl
    const userInfo = this.data.userInfo || {}
    
    this.setData({
      userInfo: {
        ...userInfo,
        avatarUrl: avatarUrl
      }
    })

    // 保存到云数据库
    try {
      await util.callFunction('users', {
        action: 'updateUserProfile',
        data: { avatarUrl: avatarUrl }
      })
      // 更新全局用户信息
      app.globalData.userInfo = this.data.userInfo
      util.showSuccess('头像更新成功')
    } catch (err) {
      console.error('更新头像失败:', err)
      util.showError('头像更新失败')
    }
  },

  // 昵称输入完成
  onNicknameBlur: async function (e) {
    const nickName = e.detail.value.trim()
    if (!nickName) return

    const userInfo = this.data.userInfo || {}
    
    this.setData({
      userInfo: {
        ...userInfo,
        nickName: nickName
      }
    })

    // 保存到云数据库
    try {
      await util.callFunction('users', {
        action: 'updateUserProfile',
        data: { nickName: nickName }
      })
      // 更新全局用户信息
      app.globalData.userInfo = this.data.userInfo
      util.showSuccess('昵称更新成功')
    } catch (err) {
      console.error('更新昵称失败:', err)
      util.showError('昵称更新失败')
    }
  },

  // 菜单点击
  onMenuClick: function (e) {
    const { name, action } = e.currentTarget.dataset
    
    if (action === 'subscribe') {
      this.requestSubscribeMessage()
    } else if (action === 'notification') {
      wx.navigateTo({ url: '/pages/notification/notification' })
    } else if (action === 'orders') {
      wx.navigateTo({ url: '/pages/my-orders/my-orders' })
    } else {
      util.showSuccess(name + '开发中')
    }
  },

  // 请求订阅消息
  requestSubscribeMessage: function () {
    const that = this
    // 这里的模板ID需要您在微信公众平台申请后替换
    // 家长上课提醒模板ID
    const parentTemplateId = '' 
    // 老师课程提醒模板ID
    const teacherTemplateId = ''
    
    const tmplIds = []
    if (this.data.userRole === 'parent' && parentTemplateId) {
      tmplIds.push(parentTemplateId)
    } else if (this.data.userRole === 'teacher' && teacherTemplateId) {
      tmplIds.push(teacherTemplateId)
    }
    
    if (tmplIds.length === 0) {
      wx.showModal({
        title: '提示',
        content: '请先在代码中配置订阅消息模板ID\n\n在微信公众平台申请模板后，将模板ID填写到 profile.js 文件中',
        showCancel: false
      })
      return
    }
    
    wx.requestSubscribeMessage({
      tmplIds: tmplIds,
      success(res) {
        console.log('订阅消息结果:', res)
        let accepted = 0
        for (const key in res) {
          if (res[key] === 'accept') {
            accepted++
          }
        }
        
        if (accepted > 0) {
          util.showSuccess('订阅成功！您将收到课程提醒')
        } else {
          util.showInfo('您已拒绝订阅，无法收到微信消息提醒')
        }
      },
      fail(err) {
        console.error('订阅消息失败:', err)
        util.showError('订阅失败')
      }
    })
  },

  // 切换到老师端
  goTeacher: function () {
    if (this.data.userRole === 'teacher' || this.data.userRole === 'admin') {
      wx.navigateTo({
        url: '/pages/teacher/teacher'
      })
    } else {
      util.showError('您没有老师权限')
    }
  },

  // 切换到管理端
  goAdmin: function () {
    if (this.data.userRole === 'admin') {
      wx.navigateTo({
        url: '/pages/admin/admin'
      })
    } else {
      util.showError('您没有管理员权限')
    }
  },

  // 关于我们
  goAbout: function () {
    wx.showModal({
      title: '关于艺培教务系统',
      content: '版本：1.0.0\n专为舞蹈、美术、书法等艺术培训机构打造的教务管理系统。\n\n技术支持：AI智能开发',
      showCancel: false,
      confirmColor: '#4A90E2'
    })
  },

  // 初始化测试数据（开发调试用）
  initTestData: async function () {
    util.showLoading('正在初始化数据...')
    try {
      // 先清除旧数据
      await util.callFunction('initData', { action: 'clear' })
      
      // 再初始化新数据
      const result = await util.callFunction('initData', { action: 'init' })
      if (result.success) {
        util.showSuccess('初始化成功！')
        setTimeout(() => {
          wx.switchTab({ url: '/pages/index/index' })
        }, 1500)
      } else {
        util.showError(result.error || '初始化失败')
      }
    } catch (err) {
      util.showError('调用失败: ' + (err.error || err.message || '未知错误'))
    } finally {
      util.hideLoading()
    }
  },
  
  // 检查数据状态（调试用）
  checkDataStatus: async function () {
    util.showLoading('检查数据...')
    try {
      // 检查学员数据
      const studentResult = await util.callFunction('student', { action: 'getMyStudents' })
      console.log('学员数据:', studentResult)
      
      if (studentResult.data && studentResult.data.length > 0) {
        const studentId = studentResult.data[0]._id
        
        // 检查课时卡
        const cardResult = await util.callFunction('courseCard', { 
          action: 'getStudentCards', 
          studentId 
        })
        console.log('课时卡数据:', cardResult)
        
        // 检查消课记录
        const recordResult = await util.callFunction('checkin', { 
          action: 'getStudentRecords', 
          studentId 
        })
        console.log('消课记录数据:', recordResult)
        
        wx.showModal({
          title: '数据检查结果',
          content: `学员: ${studentResult.data.length}条\n课时卡: ${cardResult.data ? cardResult.data.length : 0}条\n消课记录: ${recordResult.data ? recordResult.data.length : 0}条\n\n学员ID: ${studentId}`,
          showCancel: false
        })
      } else {
        wx.showModal({
          title: '数据检查结果',
          content: '没有找到学员数据，请先初始化数据',
          showCancel: false
        })
      }
    } catch (err) {
      console.error('检查失败:', err)
      wx.showModal({
        title: '检查失败',
        content: err.error || err.message || '未知错误',
        showCancel: false
      })
    } finally {
      util.hideLoading()
    }
  },

  // 清理缓存
  clearCache: async function () {
    const confirmed = await util.showModal('清理缓存', '确定要清理所有缓存数据吗？')
    if (confirmed) {
      try {
        util.clearAllCache()
        util.showSuccess('缓存已清理')
      } catch (err) {
        util.showError('清理缓存失败')
      }
    }
  }
})