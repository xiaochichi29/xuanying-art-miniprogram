// cloudfunctions/courseCard/index.js
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { action, studentId, cardId, cardData } = event

  try {
    switch (action) {
      case 'getStudentCards':
        if (!studentId) {
          return { success: false, error: '缺少studentId参数' }
        }
        return await getStudentCards(studentId)
      case 'getAllCards':
        return await getAllCards()
      case 'addCard':
        return await addCard(cardData)
      case 'updateCard':
        return await updateCard(cardId, cardData)
      case 'deleteCard':
        return await deleteCard(cardId)
      case 'getCardDetail':
        return await getCardDetail(cardId)
      case 'getCardTransactions':
        return await getCardTransactions(cardId)
      default:
        return { success: false, error: '未知操作' }
    }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

// 获取学员课时卡
async function getStudentCards(studentId) {
  const result = await db.collection('courseCards')
    .where({ studentId })
    .orderBy('createTime', 'desc')
    .get()
  return { success: true, data: result.data }
}

// 获取所有课时卡
async function getAllCards() {
  const cardsResult = await db.collection('courseCards')
    .orderBy('createTime', 'desc')
    .get()
  
  const cards = cardsResult.data || []
  
  // 同时获取学生姓名
  for (let card of cards) {
    if (card.studentId) {
      try {
        const studentResult = await db.collection('students').doc(card.studentId).get()
        if (studentResult.data) {
          card.studentName = studentResult.data.name
        }
      } catch (e) {}
    }
  }
  
  return { success: true, data: cards }
}

// 添加课时卡
async function addCard(cardData) {
  const data = {
    ...cardData,
    usedHours: 0,
    remainingHours: cardData.totalHours || 0,
    status: 'active',
    createTime: new Date(),
    updateTime: new Date()
  }
  
  const result = await db.collection('courseCards').add({ data })
  return { success: true, data: { _id: result._id } }
}

// 更新课时卡
async function updateCard(cardId, cardData) {
  const data = {
    ...cardData,
    updateTime: new Date()
  }
  
  await db.collection('courseCards').doc(cardId).update({ data })
  return { success: true }
}

// 删除课时卡
async function deleteCard(cardId) {
  await db.collection('courseCards').doc(cardId).remove()
  return { success: true }
}

// 获取课时卡详情
async function getCardDetail(cardId) {
  const cardResult = await db.collection('courseCards').doc(cardId).get()
  
  if (!cardResult.data) {
    return { success: false, error: '课时卡不存在' }
  }
  
  const card = cardResult.data
  
  // 获取学生信息
  if (card.studentId) {
    try {
      const studentResult = await db.collection('students').doc(card.studentId).get()
      if (studentResult.data) {
        card.studentName = studentResult.data.name
      }
    } catch (e) {}
  }
  
  return { success: true, data: card }
}

// 获取课时卡变动记录
async function getCardTransactions(cardId) {
  // 从 cardRecords 集合获取
  try {
    const result = await db.collection('cardRecords')
      .where({ cardId })
      .orderBy('createTime', 'desc')
      .get()
    
    const transactions = (result.data || []).map(record => {
      let desc = ''
      if (record.type === 'consume') {
        desc = '消课'
      } else if (record.type === 'create') {
        desc = '开卡'
      } else if (record.type === 'adjust') {
        desc = '调整'
      } else if (record.type === 'refund') {
        desc = '退款'
      } else {
        desc = record.type || '其他'
      }
      return {
        ...record,
        desc
      }
    })

    return { success: true, data: transactions }
  } catch (e) {
    console.error('获取课时卡变动记录失败:', e)
    return { success: true, data: [] }
  }
}
