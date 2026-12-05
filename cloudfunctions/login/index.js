// cloudfunctions/login/index.js
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()

  try {
    const userResult = await db.collection('users')
      .where({ openid: OPENID })
      .get()

    if (userResult.data.length > 0) {
      return {
        success: true,
        openid: OPENID,
        role: userResult.data[0].role || 'parent',
        userInfo: userResult.data[0]
      }
    }

    // 新用户，创建默认记录
    const newUser = {
      openid: OPENID,
      role: 'parent',
      nickName: '',
      name: '',
      avatarUrl: '',
      createTime: new Date(),
      updateTime: new Date()
    }

    await db.collection('users').add({ data: newUser })

    return {
      success: true,
      openid: OPENID,
      role: 'parent',
      isNew: true
    }
  } catch (err) {
    return {
      success: false,
      error: err.message
    }
  }
}
