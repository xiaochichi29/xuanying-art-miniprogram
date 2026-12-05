const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { action, data, couponId, orderId } = event
  const { OPENID } = cloud.getWXContext()

  try {
    switch (action) {
      // 优惠券管理
      case 'getCoupons':
        return await getCoupons()
      case 'getAllCoupons':
        return await getAllCoupons()
      case 'addCoupon':
        return await addCoupon(data)
      case 'issueCoupon':
        return await issueCoupon(OPENID, data)
      case 'getMyCoupons':
        return await getMyCoupons(OPENID)
      case 'useCoupon':
        return await useCoupon(OPENID, couponId, orderId)
      
      // 老带新推荐
      case 'getMyRecommendCode':
        return await getMyRecommendCode(OPENID)
      case 'getRecommendRecords':
        return await getRecommendRecords(OPENID)
      case 'getAllRecommendRecords':
        return await getAllRecommendRecords()
      case 'handleNewStudentSignup':
        return await handleNewStudentSignup(OPENID, data)
      
      default:
        return { success: false, error: '未知操作' }
    }
  } catch (err) {
    console.error('操作失败:', err)
    return { success: false, error: err.message }
  }
}

// ==================== 优惠券管理 ====================

// 获取可用的优惠券（家长端）
async function getCoupons() {
  const now = new Date()
  const result = await db.collection('coupons')
    .where({
      status: 'active',
      startTime: _.lte(now),
      endTime: _.gte(now)
    })
    .orderBy('sort', 'desc')
    .get()
  
  return { success: true, data: result.data }
}

// 获取所有优惠券（管理员端）
async function getAllCoupons() {
  const result = await db.collection('coupons')
    .orderBy('createTime', 'desc')
    .get()
  
  return { success: true, data: result.data }
}

// 创建优惠券
async function addCoupon(data) {
  const now = new Date()
  const result = await db.collection('coupons').add({
    data: {
      ...data,
      status: 'active',
      issuedCount: 0,
      usedCount: 0,
      createTime: now,
      updateTime: now
    }
  })
  
  return { success: true, data: { _id: result._id } }
}

// 发放优惠券
async function issueCoupon(openid, data) {
  const { couponId, studentId, studentName } = data
  
  // 检查优惠券是否存在
  const couponResult = await db.collection('coupons').doc(couponId).get()
  if (!couponResult.data) {
    return { success: false, error: '优惠券不存在' }
  }
  
  const coupon = couponResult.data
  
  // 检查是否超过发放数量
  if (coupon.issuedCount >= coupon.totalCount) {
    return { success: false, error: '优惠券已发放完' }
  }
  
  // 创建用户优惠券记录，同时兼容两种字段名
  const now = new Date()
  const userCouponResult = await db.collection('userCoupons').add({
    data: {
      couponId,
      couponName: coupon.name,
      couponType: coupon.couponType || coupon.type,
      couponValue: coupon.couponValue || coupon.value,
      minAmount: coupon.minAmount,
      studentId,
      studentName,
      parentOpenid: openid,
      status: 'unused',
      startTime: coupon.startTime,
      endTime: coupon.endTime,
      createTime: now,
      updateTime: now
    }
  })
  
  // 更新优惠券发放数量
  await db.collection('coupons').doc(couponId).update({
    data: {
      issuedCount: _.inc(1),
      updateTime: now
    }
  })
  
  // 发送通知
  await db.collection('notifications').add({
    data: {
      title: '收到优惠券',
      content: `恭喜您获得了「${coupon.name}」，快去使用吧！`,
      type: 'system',
      target: 'parent',
      targetOpenid: openid,
      isRead: false,
      createTime: now
    }
  })
  
  return { success: true, data: { _id: userCouponResult._id } }
}

// 获取我的优惠券
async function getMyCoupons(openid) {
  const result = await db.collection('userCoupons')
    .where({ parentOpenid: openid })
    .orderBy('createTime', 'desc')
    .get()
  
  // 统一处理字段名，确保前端能正确使用
  const processedData = result.data.map(coupon => ({
    ...coupon,
    couponType: coupon.couponType || coupon.type,
    couponValue: coupon.couponValue || coupon.value
  }))
  
  return { success: true, data: processedData }
}

// 使用优惠券
async function useCoupon(openid, couponId, orderId) {
  // 检查用户优惠券
  const userCouponResult = await db.collection('userCoupons').doc(couponId).get()
  if (!userCouponResult.data) {
    return { success: false, error: '优惠券不存在' }
  }
  
  const userCoupon = userCouponResult.data
  
  if (userCoupon.status !== 'unused') {
    return { success: false, error: '优惠券已使用或已过期' }
  }
  
  const now = new Date()
  
  // 更新用户优惠券状态
  await db.collection('userCoupons').doc(couponId).update({
    data: {
      status: 'used',
      orderId,
      useTime: now,
      updateTime: now
    }
  })
  
  // 更新优惠券使用数量
  await db.collection('coupons').doc(userCoupon.couponId).update({
    data: {
      usedCount: _.inc(1),
      updateTime: now
    }
  })
  
  return { success: true }
}

// ==================== 老带新推荐 ====================

// 获取我的推荐码
async function getMyRecommendCode(openid) {
  // 检查是否已有推荐码
  const result = await db.collection('recommendCodes')
    .where({ parentOpenid: openid })
    .get()
  
  if (result.data && result.data.length > 0) {
    return { success: true, data: result.data[0] }
  }
  
  // 生成新的推荐码
  const code = generateRecommendCode()
  const now = new Date()
  
  const newCode = await db.collection('recommendCodes').add({
    data: {
      code,
      parentOpenid: openid,
      recommendCount: 0,
      createTime: now,
      updateTime: now
    }
  })
  
  return { success: true, data: { _id: newCode._id, code } }
}

// 生成推荐码
function generateRecommendCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let result = ''
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

// 获取我的推荐记录
async function getRecommendRecords(openid) {
  const result = await db.collection('recommendRecords')
    .where({ referrerOpenid: openid })
    .orderBy('createTime', 'desc')
    .get()
  
  return { success: true, data: result.data }
}

// 获取所有推荐记录（管理员）
async function getAllRecommendRecords() {
  const result = await db.collection('recommendRecords')
    .orderBy('createTime', 'desc')
    .get()
  
  return { success: true, data: result.data }
}

// 处理新学员注册（使用推荐码）
async function handleNewStudentSignup(openid, data) {
  const { recommendCode, studentId, studentName } = data
  
  // 查找推荐码
  const codeResult = await db.collection('recommendCodes')
    .where({ code: recommendCode })
    .get()
  
  if (!codeResult.data || codeResult.data.length === 0) {
    return { success: false, error: '推荐码无效' }
  }
  
  const referrerCode = codeResult.data[0]
  const now = new Date()
  
  // 创建推荐记录
  await db.collection('recommendRecords').add({
    data: {
      recommendCode,
      referrerOpenid: referrerCode.parentOpenid,
      newStudentOpenid: openid,
      newStudentId: studentId,
      newStudentName: studentName,
      status: 'pending', // pending待奖励, completed已奖励
      createTime: now,
      updateTime: now
    }
  })
  
  // 更新推荐次数
  await db.collection('recommendCodes').doc(referrerCode._id).update({
    data: {
      recommendCount: _.inc(1),
      updateTime: now
    }
  })
  
  // TODO: 这里可以添加奖励逻辑，比如自动给推荐人发优惠券
  
  // 发送通知
  await db.collection('notifications').add({
    data: {
      title: '新学员报名',
      content: `您推荐的学员「${studentName}」已成功报名！`,
      type: 'system',
      target: 'parent',
      targetOpenid: referrerCode.parentOpenid,
      isRead: false,
      createTime: now
    }
  })
  
  return { success: true }
}
