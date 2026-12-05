const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { action, data, packageId, orderId } = event
  const { OPENID } = cloud.getWXContext()

  try {
    switch (action) {
      case 'getPackages':
        return await getPackages()
      case 'getAllPackages':
        return await getAllPackages()
      case 'addPackage':
        return await addPackage(data)
      case 'updatePackage':
        return await updatePackage(packageId, data)
      case 'deletePackage':
        return await deletePackage(packageId)
      case 'createOrder':
        return await createOrder(OPENID, data)
      case 'getMyOrders':
        return await getMyOrders(OPENID)
      case 'getAllOrders':
        return await getAllOrders()
      case 'payOrder':
        return await payOrder(OPENID, orderId)
      default:
        return { success: false, error: '未知操作' }
    }
  } catch (err) {
    console.error('操作失败:', err)
    return { success: false, error: err.message }
  }
}

// 获取上架的套餐（家长端）
async function getPackages() {
  const result = await db.collection('packages')
    .where({ status: 'active' })
    .orderBy('sort', 'desc')
    .orderBy('createTime', 'desc')
    .get()
  
  return { success: true, data: result.data }
}

// 获取所有套餐（管理端）
async function getAllPackages() {
  const result = await db.collection('packages')
    .orderBy('sort', 'desc')
    .orderBy('createTime', 'desc')
    .get()
  
  return { success: true, data: result.data }
}

// 添加套餐
async function addPackage(data) {
  const now = new Date()
  const result = await db.collection('packages').add({
    data: {
      ...data,
      status: 'active',
      sort: data.sort || 0,
      createTime: now,
      updateTime: now
    }
  })
  
  return { success: true, data: { _id: result._id } }
}

// 更新套餐
async function updatePackage(packageId, data) {
  await db.collection('packages').doc(packageId).update({
    data: {
      ...data,
      updateTime: new Date()
    }
  })
  
  return { success: true }
}

// 删除套餐
async function deletePackage(packageId) {
  await db.collection('packages').doc(packageId).remove()
  return { success: true }
}

// 创建订单
async function createOrder(openid, data) {
  const now = new Date()
  
  // 查询套餐信息
  const packageResult = await db.collection('packages').doc(data.packageId).get()
  if (!packageResult.data) {
    return { success: false, error: '套餐不存在' }
  }
  
  const pkg = packageResult.data
  
  // 查询学员信息
  const studentResult = await db.collection('students').doc(data.studentId).get()
  if (!studentResult.data) {
    return { success: false, error: '学员不存在' }
  }
  
  // 生成订单号
  const orderNo = 'PK' + Date.now() + Math.random().toString(36).substr(2, 6).toUpperCase()
  
  const orderData = {
    orderNo,
    packageId: data.packageId,
    packageName: pkg.name,
    packageHours: pkg.hours,
    packagePrice: pkg.price,
    studentId: data.studentId,
    studentName: studentResult.data.name,
    parentOpenid: openid,
    status: 'pending',
    createTime: now,
    updateTime: now
  }
  
  const result = await db.collection('orders').add({
    data: orderData
  })
  
  return { success: true, data: { _id: result._id, orderNo } }
}

// 获取我的订单
async function getMyOrders(openid) {
  const result = await db.collection('orders')
    .where({ parentOpenid: openid })
    .orderBy('createTime', 'desc')
    .get()
  
  return { success: true, data: result.data }
}

// 获取所有订单
async function getAllOrders() {
  const result = await db.collection('orders')
    .orderBy('createTime', 'desc')
    .get()
  
  return { success: true, data: result.data }
}

// 模拟支付
async function payOrder(openid, orderId) {
  const now = new Date()
  
  // 查询订单
  const orderResult = await db.collection('orders').doc(orderId).get()
  if (!orderResult.data) {
    return { success: false, error: '订单不存在' }
  }
  
  const order = orderResult.data
  
  if (order.status !== 'pending') {
    return { success: false, error: '订单状态错误' }
  }
  
  // 模拟支付成功
  const payTime = now
  
  // 更新订单状态
  await db.collection('orders').doc(orderId).update({
    data: {
      status: 'paid',
      payTime,
      updateTime: now
    }
  })
  
  // 自动创建课时卡
  const cardData = {
    studentId: order.studentId,
    studentName: order.studentName,
    cardName: order.packageName,
    totalHours: order.packageHours,
    usedHours: 0,
    remainingHours: order.packageHours,
    expireDate: new Date(now.getFullYear() + 1, now.getMonth(), now.getDate()), // 默认一年有效期
    price: order.packagePrice,
    remark: `购买套餐：${order.packageName}`,
    status: 'active',
    createDate: now,
    createTime: now,
    updateTime: now
  }
  
  const cardResult = await db.collection('courseCards').add({
    data: cardData
  })
  
  // 创建课时卡变动记录（开卡）
  await db.collection('cardRecords').add({
    data: {
      cardId: cardResult._id,
      studentId: order.studentId,
      type: 'create',
      hours: order.packageHours,
      desc: `开卡：${order.packageName}`,
      createTime: now
    }
  })
  
  // 创建通知
  await db.collection('notifications').add({
    data: {
      title: '购课成功',
      content: `您已成功购买${order.packageName}，获得${order.packageHours}课时！`,
      type: 'system',
      target: 'parent',
      targetOpenid: openid,
      isRead: false,
      createTime: now
    }
  })
  
  return { success: true }
}
