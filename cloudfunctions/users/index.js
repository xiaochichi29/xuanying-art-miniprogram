const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { action, data, userId, keyword, role } = event
  const { OPENID } = cloud.getWXContext()

  try {
    switch (action) {
      // 获取所有用户列表
      case 'getUserList':
        return await getUserList()
      
      // 获取当前用户信息
      case 'getCurrentUser':
        return await getUserByOpenid(OPENID)
      
      // 更新用户角色和姓名
      case 'updateUserRole':
        return await updateUserRole(userId, data)
      
      // 搜索用户
      case 'searchUsers':
        return await searchUsers(keyword, role)
      
      // 更新当前用户的头像和昵称
      case 'updateUserProfile':
        return await updateUserProfile(OPENID, data)
      
      default:
        return { success: false, error: '未知操作' }
    }
  } catch (err) {
    console.error('操作失败:', err)
    return { success: false, error: err.message }
  }
}

// 获取用户列表
async function getUserList() {
  const result = await db.collection('users')
    .orderBy('createTime', 'desc')
    .get()
  
  return { success: true, data: result.data }
}

// 获取单个用户信息
async function getUserByOpenid(openid) {
  const result = await db.collection('users')
    .where({ openid: openid })
    .get()
  
  if (result.data.length > 0) {
    return { success: true, data: result.data[0] }
  } else {
    return { success: false, error: '用户不存在' }
  }
}

// 更新用户角色和姓名
async function updateUserRole(userId, data) {
  const now = new Date()
  const updateData = {
    updateTime: now
  }
  
  if (data.role !== undefined) {
    updateData.role = data.role
  }
  
  if (data.name !== undefined) {
    // 同时更新name和nickName，保持两个字段一致
    updateData.name = data.name
    updateData.nickName = data.name
  }
  
  await db.collection('users').doc(userId).update({
    data: updateData
  })
  
  return { success: true }
}

// 搜索用户
async function searchUsers(keyword, roleFilter) {
  let query = db.collection('users')
  
  // 如果有角色过滤条件
  if (roleFilter) {
    query = query.where({
      role: roleFilter
    })
  }
  
  const result = await query.orderBy('createTime', 'desc').get()
  let users = result.data || []
  
  // 如果有关键词，进行过滤
  if (keyword) {
    keyword = keyword.toLowerCase()
    users = users.filter(u => {
      const nickNameMatch = u.nickName && u.nickName.toLowerCase().includes(keyword)
      const phoneMatch = u.phone && u.phone.includes(keyword)
      return nickNameMatch || phoneMatch
    })
  }
  
  // 只返回必要信息
  users = users.map(u => ({
    _id: u._id,
    nickName: u.nickName,
    phone: u.phone,
    role: u.role
  }))
  
  return { success: true, data: users }
}

// 更新当前用户的头像和昵称
async function updateUserProfile(openid, data) {
  const now = new Date()
  const updateData = {
    updateTime: now
  }
  
  if (data.avatarUrl !== undefined) {
    updateData.avatarUrl = data.avatarUrl
  }
  
  if (data.nickName !== undefined) {
    updateData.nickName = data.nickName
    // 同时更新name字段保持一致
    updateData.name = data.nickName
  }
  
  await db.collection('users').where({ openid: openid }).update({
    data: updateData
  })
  
  return { success: true }
}
