// cloudfunctions/stats/index.js
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { action, startDate, endDate } = event

  try {
    switch (action) {
      case 'getOverview':
        return await getOverview()
      case 'getTeacherWeekStats':
        if (!event.startDate || !event.endDate) {
          return { success: false, error: '缺少startDate或endDate参数' }
        }
        return await getTeacherWeekStats(event.startDate, event.endDate)
      case 'getFinanceStats':
        return await getFinanceStats(startDate, endDate)
      default:
        return { success: false, error: '未知操作' }
    }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

// 获取今天的日期字符串（YYYY-MM-DD格式）
function getTodayDateString() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// 管理员数据概览
async function getOverview() {
  const today = getTodayDateString()
  
  const [students, teachers, todayCheckin, lowHours] = await Promise.all([
    db.collection('students').count(),
    db.collection('teachers').count(),
    db.collection('checkinRecords').where({ date: today }).count(),
    db.collection('courseCards').where({
      remainingHours: _.lt(5),
      status: 'active'
    }).count()
  ])

  return {
    success: true,
    data: {
      totalStudents: students.total,
      totalTeachers: teachers.total,
      todayCheckin: todayCheckin.total,
      lowHours: lowHours.total
    }
  }
}

// 老师本周统计
async function getTeacherWeekStats(startDate, endDate) {
  const { OPENID } = cloud.getWXContext()

  // 先查询老师信息获取 teacherId
  const teacherResult = await db.collection('teachers')
    .where({ openid: OPENID })
    .get()
  
  if (teacherResult.data.length === 0) {
    return {
      success: true,
      data: {
        totalClasses: 0,
        totalStudents: 0,
        attendanceRate: 0,
        absentCount: 0
      }
    }
  }
  
  const teacherId = teacherResult.data[0]._id

  const [classes, checkins] = await Promise.all([
    db.collection('schedules')
      .where({
        teacherId,
        date: _.gte(startDate).and(_.lte(endDate))
      })
      .count(),
    db.collection('checkinRecords')
      .where({
        teacherId,
        date: _.gte(startDate).and(_.lte(endDate))
      })
      .get()
  ])

  const totalStudents = new Set(checkins.data.map(c => c.studentId)).size
  const absentCount = checkins.data.filter(c => c.status === 'absent').length
  const attendanceRate = checkins.data.length > 0
    ? Math.round((checkins.data.filter(c => c.status === 'checked').length / checkins.data.length) * 100)
    : 0

  return {
    success: true,
    data: {
      totalClasses: classes.total,
      totalStudents,
      attendanceRate,
      absentCount
    }
  }
}

// 获取财务统计
async function getFinanceStats(startDate, endDate) {
  const today = getTodayDateString()
  
  // 设置默认时间范围（本月）
  if (!startDate || !endDate) {
    const date = new Date()
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    startDate = `${year}-${month}-01`
    const lastDay = new Date(year, date.getMonth() + 1, 0).getDate()
    endDate = `${year}-${month}-${lastDay}`
  }
  
  // 获取所有课时卡
  const cardsResult = await db.collection('courseCards').get()
  const allCards = cardsResult.data || []
  
  // 获取时间范围内的课时卡
  const filteredCards = allCards.filter(card => {
    const cardDate = card.createTime ? card.createTime.toISOString().split('T')[0] : ''
    return cardDate >= startDate && cardDate <= endDate
  })
  
  // 计算收入
  let totalIncome = 0
  let cardCount = 0
  let totalHours = 0
  
  filteredCards.forEach(card => {
    if (card.price) {
      totalIncome += card.price
    }
    cardCount++
    totalHours += card.totalHours || 0
  })
  
  // 获取总课时消耗（所有时间）
  const checkinResult = await db.collection('checkinRecords')
    .where({ status: 'checked' })
    .get()
  const totalUsedHours = checkinResult.data.length
  
  // 获取时间范围内的消课
  const periodCheckinResult = await db.collection('checkinRecords')
    .where({
      date: _.gte(startDate).and(_.lte(endDate)),
      status: 'checked'
    })
    .get()
  const periodUsedHours = periodCheckinResult.data.length
  
  return {
    success: true,
    data: {
      totalIncome,
      cardCount,
      totalHours,
      totalUsedHours,
      periodUsedHours,
      startDate,
      endDate
    }
  }
}