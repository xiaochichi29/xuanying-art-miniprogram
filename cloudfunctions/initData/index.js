// cloudfunctions/initData/index.js
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { action } = event
  const { OPENID } = cloud.getWXContext()

  try {
    switch (action) {
      case 'clear':
        return await clearAllData()
      case 'init':
        return await initSampleData(OPENID)
      default:
        return { success: false, error: '未知操作' }
    }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

// 清除所有数据（测试用）
async function clearAllData() {
  const collections = ['students', 'courseCards', 'cardRecords', 'checkinRecords', 'classes', 'schedules', 'teachers']
  
  for (const collectionName of collections) {
    try {
      const result = await db.collection(collectionName).get()
      const deletePromises = result.data.map(doc => {
        return db.collection(collectionName).doc(doc._id).remove()
      })
      await Promise.all(deletePromises)
    } catch (e) {
      console.log(`清除集合 ${collectionName} 失败:`, e)
    }
  }
  
  return { success: true, message: '数据清除完成' }
}

// 初始化示例数据
async function initSampleData(adminOpenid) {
  const now = new Date()
  
  // 1. 创建老师
  const teacherResult = await db.collection('teachers').add({
    data: {
      name: '王老师',
      phone: '13800138001',
      openid: adminOpenid, // 绑定到当前管理员
      subject: '中国舞',
      avatar: '',
      status: 'active',
      createTime: now,
      updateTime: now
    }
  })
  const teacherId = teacherResult._id

  // 2. 创建班级
  const classResult = await db.collection('classes').add({
    data: {
      name: '舞蹈启蒙1班',
      subject: '中国舞',
      level: '启蒙',
      teacherId: teacherId,
      teacherName: '王老师',
      studentCount: 0,
      maxStudents: 15,
      classroom: '1号舞蹈教室',
      status: 'active',
      createTime: now,
      updateTime: now
    }
  })
  const classId = classResult._id

  // 3. 创建学员
  const studentResult = await db.collection('students').add({
    data: {
      name: '李雨桐',
      gender: 'female',
      birthday: '2018-05-20',
      phone: '13900139001',
      parentOpenid: adminOpenid, // 绑定到当前用户
      subject: '中国舞',
      classId: classId,
      className: '舞蹈启蒙1班',
      status: 'active',
      remark: '',
      createTime: now,
      updateTime: now
    }
  })
  const studentId = studentResult._id

  // 更新班级学员数量
  await db.collection('classes').doc(classId).update({
    data: { studentCount: 1, updateTime: now }
  })

  // 4. 创建课时卡
  const expireDate = new Date(now)
  expireDate.setFullYear(expireDate.getFullYear() + 1)
  
  const cardResult = await db.collection('courseCards').add({
    data: {
      studentId: studentId,
      studentName: '李雨桐',
      cardName: '舞蹈48课时卡',
      cardType: 'times',
      totalHours: 48,
      usedHours: 0,
      remainingHours: 48,
      expireDate: expireDate.toISOString().split('T')[0],
      price: 2880,
      status: 'active',
      remark: '',
      createTime: now,
      updateTime: now
    }
  })
  const cardId = cardResult._id

  // 5. 创建课时卡充值记录
  await db.collection('cardRecords').add({
    data: {
      cardId: cardId,
      studentId: studentId,
      type: 'recharge',
      hours: 48,
      beforeHours: 0,
      afterHours: 48,
      scheduleId: '',
      operator: adminOpenid,
      createTime: now
    }
  })

  // 6. 创建课程安排（本周的课）
  const weekStart = getWeekStart()
  const schedules = []
  
  // 周一 16:00-17:30
  const monday = new Date(weekStart)
  monday.setDate(monday.getDate())
  schedules.push({
    classId: classId,
    className: '舞蹈启蒙1班',
    courseName: '中国舞启蒙课',
    teacherId: teacherId,
    teacherName: '王老师',
    classroom: '1号舞蹈教室',
    date: formatDate(monday),
    startTime: '16:00',
    endTime: '17:30',
    studentCount: 1,
    checkinStatus: 'pending',
    checkedCount: 0,
    absentCount: 0,
    status: 'active',
    createTime: now,
    updateTime: now
  })

  // 周三 16:00-17:30
  const wednesday = new Date(weekStart)
  wednesday.setDate(wednesday.getDate() + 2)
  schedules.push({
    classId: classId,
    className: '舞蹈启蒙1班',
    courseName: '中国舞启蒙课',
    teacherId: teacherId,
    teacherName: '王老师',
    classroom: '1号舞蹈教室',
    date: formatDate(wednesday),
    startTime: '16:00',
    endTime: '17:30',
    studentCount: 1,
    checkinStatus: 'pending',
    checkedCount: 0,
    absentCount: 0,
    status: 'active',
    createTime: now,
    updateTime: now
  })

  // 周六 09:00-10:30
  const saturday = new Date(weekStart)
  saturday.setDate(saturday.getDate() + 5)
  schedules.push({
    classId: classId,
    className: '舞蹈启蒙1班',
    courseName: '中国舞启蒙课',
    teacherId: teacherId,
    teacherName: '王老师',
    classroom: '1号舞蹈教室',
    date: formatDate(saturday),
    startTime: '09:00',
    endTime: '10:30',
    studentCount: 1,
    checkinStatus: 'pending',
    checkedCount: 0,
    absentCount: 0,
    status: 'active',
    createTime: now,
    updateTime: now
  })

  // 批量添加课程
  for (const schedule of schedules) {
    await db.collection('schedules').add({ data: schedule })
  }

  return {
    success: true,
    message: '示例数据初始化完成',
    data: {
      teacherId,
      classId,
      studentId,
      cardId
    }
  }
}

// 获取本周一的日期
function getWeekStart() {
  const now = new Date()
  const day = now.getDay() || 7
  const diff = day - 1
  const monday = new Date(now)
  monday.setDate(now.getDate() - diff)
  monday.setHours(0, 0, 0, 0)
  return monday
}

// 格式化日期
function formatDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
