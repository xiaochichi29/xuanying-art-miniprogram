// cloudfunctions/student/index.js
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { action, studentId, limit, studentData, cardData, classId, keyword, parentOpenid, isAdminAdd } = event

  try {
    switch (action) {
      case 'getMyStudents':
        return await getMyStudents()
      case 'getRecentStudents':
        return await getRecentStudents(limit || 5)
      case 'getAllStudents':
        return await getAllStudents(classId, keyword)
      case 'addStudent':
        return await addStudent(studentData, cardData, isAdminAdd)
      case 'updateStudent':
        return await updateStudent(studentId, studentData)
      case 'deleteStudent':
        return await deleteStudent(studentId)
      case 'getStudentDetail':
        return await getStudentDetail(studentId)
      case 'searchForLink':
        return await searchForLink(keyword)
      case 'linkParent':
        return await linkParent(studentId)
      case 'linkParentByAdmin':
        return await linkParentByAdmin(studentId, parentOpenid)
      case 'unlinkParent':
        return await unlinkParent(studentId)
      default:
        return { success: false, error: '未知操作' }
    }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

// 获取我的学员（家长端）
async function getMyStudents() {
  const { OPENID } = cloud.getWXContext()
  const result = await db.collection('students')
    .where({ parentOpenid: OPENID })
    .get()
  return { success: true, data: result.data }
}

// 获取最近新增学员（管理员端）
async function getRecentStudents(limit) {
  const result = await db.collection('students')
    .orderBy('createTime', 'desc')
    .limit(limit)
    .get()
  return { success: true, data: result.data }
}

// 获取所有学员（管理员端）
async function getAllStudents(classId, keyword) {
  let query = db.collection('students')
  
  if (classId) {
    query = query.where({ classId })
  }
  
  const result = await query.orderBy('createTime', 'desc').get()
  
  let students = result.data || []
  
  // 关键词搜索
  if (keyword) {
    keyword = keyword.toLowerCase()
    students = students.filter(s => 
      s.name.toLowerCase().includes(keyword) || 
      (s.phone && s.phone.includes(keyword))
    )
  }
  
  // 同时获取每个学生的课时卡信息
  for (let student of students) {
    const cardsResult = await db.collection('courseCards')
      .where({ studentId: student._id, status: 'active' })
      .get()
    const cards = cardsResult.data || []
    student.totalHours = cards.reduce((sum, card) => sum + (card.totalHours || 0), 0)
    student.remainingHours = cards.reduce((sum, card) => sum + (card.remainingHours || 0), 0)
    student.cardCount = cards.length
  }
  
  return { success: true, data: students }
}

// 添加学员
async function addStudent(studentData, cardData, isAdminAdd) {
  const { OPENID } = cloud.getWXContext()
  
  const data = {
    ...studentData,
    // 如果是管理员添加，不自动关联家长；如果是家长添加，自动关联
    parentOpenid: isAdminAdd ? '' : OPENID,
    createTime: new Date(),
    updateTime: new Date()
  }
  
  const result = await db.collection('students').add({ data })
  const studentId = result._id
  
  // 如果有课时卡数据，同时创建课时卡
  if (cardData) {
    await createCourseCard(studentId, studentData, cardData)
  }
  
  return { success: true, data: { _id: studentId } }
}

// 创建课时卡
async function createCourseCard(studentId, studentData, cardData) {
  const totalHours = (cardData.totalHours || 0) + (cardData.giftHours || 0)
  
  const card = {
    studentId: studentId,
    studentName: studentData.name,
    name: cardData.name || '标准课时卡',
    totalHours: totalHours,
    usedHours: 0,
    remainingHours: totalHours,
    price: cardData.price,
    giftHours: cardData.giftHours || 0,
    expiryDate: cardData.expiryDate ? new Date(cardData.expiryDate) : null,
    remark: cardData.remark,
    status: 'active',
    createTime: new Date(),
    updateTime: new Date()
  }
  
  await db.collection('courseCards').add({ data: card })
}

// 更新学员
async function updateStudent(studentId, studentData) {
  const data = {
    ...studentData,
    updateTime: new Date()
  }
  
  await db.collection('students').doc(studentId).update({ data })
  return { success: true }
}

// 删除学员
async function deleteStudent(studentId) {
  // 同时更新课时卡状态
  const cardsResult = await db.collection('courseCards')
    .where({ studentId })
    .get()
  
  for (const card of cardsResult.data || []) {
    await db.collection('courseCards').doc(card._id).update({
      data: { status: 'inactive', updateTime: new Date() }
    })
  }
  
  await db.collection('students').doc(studentId).remove()
  return { success: true }
}

// 获取学员详情
async function getStudentDetail(studentId) {
  const studentResult = await db.collection('students').doc(studentId).get()
  
  if (!studentResult.data) {
    return { success: false, error: '学员不存在' }
  }
  
  // 获取课时卡
  const cardsResult = await db.collection('courseCards')
    .where({ studentId })
    .orderBy('createTime', 'desc')
    .get()
  
  // 获取消课记录
  const recordsResult = await db.collection('checkinRecords')
    .where({ studentId })
    .orderBy('date', 'desc')
    .limit(10)
    .get()
  
  return {
    success: true,
    data: {
      student: studentResult.data,
      cards: cardsResult.data || [],
      records: recordsResult.data || []
    }
  }
}

// 搜索可关联的学员（仅管理员使用）
async function searchForLink(keyword) {
  const _ = db.command
  
  let query = db.collection('students')
  
  // 搜索条件：姓名或电话匹配
  if (keyword) {
    // 先获取所有学员，再在内存中过滤
    const result = await query.get()
    let students = result.data || []
    
    // 过滤搜索结果
    students = students.filter(s => {
      const nameMatch = s.name && s.name.toLowerCase().includes(keyword.toLowerCase())
      const phoneMatch = s.phone && s.phone.includes(keyword)
      return nameMatch || phoneMatch
    })
    
    // 只返回必要信息
    students = students.map(s => ({
      _id: s._id,
      name: s.name,
      phone: s.phone
    }))
    
    return { success: true, data: students }
  }
  
  return { success: true, data: [] }
}

// 关联家长和学员（家长端使用）
async function linkParent(studentId) {
  const { OPENID } = cloud.getWXContext()
  
  // 检查学员是否存在
  const studentResult = await db.collection('students').doc(studentId).get()
  if (!studentResult.data) {
    return { success: false, error: '学员不存在' }
  }
  
  // 检查是否已被其他家长关联
  if (studentResult.data.parentOpenid && studentResult.data.parentOpenid !== OPENID) {
    return { success: false, error: '该宝贝已被其他家长关联' }
  }
  
  // 更新学员信息，关联家长
  await db.collection('students').doc(studentId).update({
    data: {
      parentOpenid: OPENID,
      updateTime: new Date()
    }
  })
  
  return { success: true }
}

// 管理员关联家长和学员
async function linkParentByAdmin(studentId, parentOpenid) {
  // 检查学员是否存在
  const studentResult = await db.collection('students').doc(studentId).get()
  if (!studentResult.data) {
    return { success: false, error: '学员不存在' }
  }
  
  // 检查是否已被其他家长关联
  if (studentResult.data.parentOpenid && studentResult.data.parentOpenid !== parentOpenid) {
    return { success: false, error: '该宝贝已被其他家长关联' }
  }
  
  // 更新学员信息，关联家长
  await db.collection('students').doc(studentId).update({
    data: {
      parentOpenid: parentOpenid,
      updateTime: new Date()
    }
  })
  
  return { success: true }
}

// 解除家长关联
async function unlinkParent(studentId) {
  // 检查学员是否存在
  const studentResult = await db.collection('students').doc(studentId).get()
  if (!studentResult.data) {
    return { success: false, error: '学员不存在' }
  }
  
  // 更新学员信息，解除关联
  await db.collection('students').doc(studentId).update({
    data: {
      parentOpenid: '',
      updateTime: new Date()
    }
  })
  
  return { success: true }
}