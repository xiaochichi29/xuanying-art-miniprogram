// app.js
const util = require('./utils/util.js')

App({
  globalData: {
    openid: null,
    userInfo: null,
    userRole: 'parent',
    studentInfo: null,
    teacherInfo: null,
  },

  onLaunch: function () {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力')
    } else {
      wx.cloud.init({
        traceUser: true,
      })
    }

    this.checkLogin()
  },

  checkLogin: function() {
    const that = this
    wx.cloud.callFunction({
      name: 'login',
      data: {},
      success: res => {
        if (res.result && res.result.success) {
          that.globalData.openid = res.result.openid
          that.globalData.userRole = res.result.role || 'parent'
          that.globalData.userInfo = res.result.userInfo || null
          
          // 根据角色自动跳转合适的首页
          that.redirectToRoleHome()
        }
        
        if (that.loginReadyCallback) {
          that.loginReadyCallback(res.result)
        }
      },
      fail: err => {
        util.log.error('登录失败', err)
        // 即使登录失败，也尝试跳转首页
        that.redirectToRoleHome()
        if (that.loginReadyCallback) {
          that.loginReadyCallback({ success: false, error: err.errMsg })
        }
      }
    })
  },

  // 根据角色跳转到对应的首页
  redirectToRoleHome: function() {
    const role = this.globalData.userRole
    
    // 延迟一点跳转，让首页先渲染完
    setTimeout(() => {
      if (role === 'admin') {
        // 管理员去管理后台
        wx.reLaunch({
          url: '/pages/admin/admin'
        })
      } else if (role === 'teacher') {
        // 老师去老师首页
        wx.reLaunch({
          url: '/pages/teacher/teacher'
        })
      } else {
        // 家长留在家长首页
        // 如果当前不在首页，跳转到首页
        const pages = getCurrentPages()
        const currentPage = pages[pages.length - 1]
        if (currentPage.route !== 'pages/index/index') {
          wx.reLaunch({
            url: '/pages/index/index'
          })
        }
      }
    }, 500)
  }
})
