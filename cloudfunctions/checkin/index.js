// cloudfunctions/checkin/index.js
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { action, scheduleId, presentIds, allStudents, teacherId } = event

  try {
    switch (action) {
      case 'getClassStudents':
        if (!scheduleId) {
          return { success: false, error: '缺少scheduleId参数' }
        }
        return await getClassStudents(scheduleId)
      case 'getStudentRecords':
        if (!event.studentId) {
          return { success: false, error: '缺少studentId参数' }
        }
        return await getStudentRecords(event.studentId)
      case 'getAllRecords':
        return await getAllRecords(teacherId)
      case 'submitCheckin':
        if (!scheduleId) {
          return { success: false, error: '缺少scheduleId参数' }
        }
        if (!allStudents || !Array.isArray(allStudents)) {
          return { success: false, error: '缺少allStudents参数' }
        }
        return await submitCheckin(scheduleId, presentIds, allStudents)
      default:
        return { success: false, error: '未知操作' }
    }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

// 获取课程学员列表
async function getClassStudents(scheduleId) {
  const schedule = await db.collection('schedules')
    .doc(scheduleId)
    .get()

  if (!schedule.data) {
    return { success: false, error: '课程不存在' }
  }

  const classId = schedule.data.classId

  const studentsResult = await db.collection('students')
    .where({ classId })
    .get()

  // 为每个学生获取课时卡信息
  const students = []
  for (const student of studentsResult.data) {
    const cardsResult = await db.collection('courseCards')
      .where({ studentId: student._id, status: 'active' })
      .get()

    const activeCards = cardsResult.data || []
    const totalRemaining = activeCards.reduce((sum, card) => sum + (card.remainingHours || 0), 0)

    students.push({
      ...student,
      status: 'present', // 默认出席
      cardName: activeCards.length > 0 ? activeCards[0].cardName : '无有效课时卡',
      remainingHours: totalRemaining,
      hasEnoughHours: totalRemaining > 0
    })
  }

  return { success: true, courseInfo: schedule.data, students }
}

// 获取学员消课记录
async function getStudentRecords(studentId) {
  const result = await db.collection('checkinRecords')
    .where({ studentId })
    .orderBy('date', 'desc')
    .limit(20)
    .get()
  return { success: true, data: result.data }
}

// 获取全部考勤记录
async function getAllRecords(teacherId) {
  let query = db.collection('checkinRecords').orderBy('date', 'desc')
  
  // 如果有老师ID，可以按老师筛选（这里简化处理，获取全部）
  const result = await query.limit(100).get()
  
  return { success: true, data: result.data || [] }
}

// 提交签到 + 消课
async function submitCheckin(scheduleId, presentIds, allStudents) {
  const transaction = await db.startTransaction()
  const { OPENID } = cloud.getWXContext()

  try {
    // 1. 获取课程信息
    const schedule = await transaction.collection('schedules')
      .doc(scheduleId)
      .get()

    if (!schedule.data) {
      throw new Error('课程不存在')
    }

    // 2. 更新签到状态
    await transaction.collection('schedules')
      .doc(scheduleId)
      .update({
        data: { checkinStatus: 'completed', updateTime: new Date() }
      })

    // 3. 处理出勤学员
    const presentStudents = allStudents.filter(s => s.status === 'present')
    const checkinPromises = presentStudents.map(student => {
      return processStudentCheckin(transaction, student._id, schedule.data, OPENID)
    })

    // 处理缺勤学员
    const absentStudents = allStudents.filter(s => s.status === 'absent')
    const absentPromises = absentStudents.map(student => {
      return createAbsentRecord(transaction, student._id, schedule.data, OPENID)
    })

    await Promise.all([...checkinPromises, ...absentPromises])

    await transaction.commit()
    return { success: true }
  } catch (err) {
    await transaction.rollback()
    throw err
  }
}

// 处理单个学员的消课
async function processStudentCheckin(transaction, studentId, scheduleData, operatorOpenid) {
  // 找到该学员的课时卡，优先选择即将过期的
  const cards = await transaction.collection('courseCards')
    .where({ studentId, status: 'active' })
    .orderBy('expireDate', 'asc')
    .orderBy('createTime', 'asc')
    .get()

  if (cards.data.length > 0) {
    const card = cards.data[0]

    // 检查余额是否充足
    if (card.remainingHours <= 0) {
      throw new Error(`学员${card.studentName || studentId}课时卡余额不足，无法消课`)
    }

    // 更新课时卡
    await transaction.collection('courseCards')
      .doc(card._id)
      .update({
        data: {
          usedHours: card.usedHours + 1,
          remainingHours: card.remainingHours - 1,
          updateTime: new Date()
        }
      })

    // 写入课时卡变动记录
    await transaction.collection('cardRecords')
      .add({
        data: {
          cardId: card._id,
          studentId,
          type: 'consume',
          hours: 1,
          beforeHours: card.remainingHours,
          afterHours: card.remainingHours - 1,
          scheduleId: scheduleData._id,
          operator: operatorOpenid,
          createTime: new Date()
        }
      })
  }

  // 写入消课考勤记录
  await transaction.collection('checkinRecords')
    .add({
      data: {
        studentId,
        scheduleId: scheduleData._id,
        courseName: scheduleData.courseName,
        classId: scheduleData.classId,
        className: scheduleData.className,
        teacherId: scheduleData.teacherId,
        teacherName: scheduleData.teacherName,
        classroom: scheduleData.classroom,
        date: scheduleData.date,
        startTime: scheduleData.startTime,
        endTime: scheduleData.endTime,
        hours: 1,
        status: 'checked',
        operatorOpenid: operatorOpenid,
        createTime: new Date()
      }
    })
}

// 创建缺勤记录
async function createAbsentRecord(transaction, studentId, scheduleData, operatorOpenid) {
  await transaction.collection('checkinRecords')
    .add({
      data: {
        studentId,
        scheduleId: scheduleData._id,
        courseName: scheduleData.courseName,
        classId: scheduleData.classId,
        className: scheduleData.className,
        teacherId: scheduleData.teacherId,
        teacherName: scheduleData.teacherName,
        classroom: scheduleData.classroom,
        date: scheduleData.date,
        startTime: scheduleData.startTime,
        endTime: scheduleData.endTime,
        hours: 0,
        status: 'absent',
        operatorOpenid: operatorOpenid,
        createTime: new Date()
      }
    })
}