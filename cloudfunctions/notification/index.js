// cloudfunctions/notification/index.js
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { action, studentId, teacherId, scheduleId, notificationType, title, content, notificationId, testDate } = event

  try {
    switch (action) {
      case 'getMyNotifications':
        return await getMyNotifications()
      case 'markAsRead':
        return await markAsRead(notificationId)
      case 'sendNotification':
        return await sendNotification(studentId, teacherId, notificationType, title, content)
      case 'getTeacherNotifications':
        return await getTeacherNotifications()
      case 'autoSendClassReminders':
        return await autoSendClassReminders(event)
      default:
        return { success: false, error: '未知操作' }
    }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

// 获取用户的通知
async function getMyNotifications() {
  const { OPENID } = cloud.getWXContext()
  const result = await db.collection('notifications')
    .where({
      targetOpenId: OPENID
    })
    .orderBy('createTime', 'desc')
    .limit(50)
    .get()
  
  return { success: true, data: result.data || [] }
}

// 获取老师的通知
async function getTeacherNotifications() {
  const { OPENID } = cloud.getWXContext()
  const result = await db.collection('notifications')
    .where({
      type: 'teacher'
    })
    .orderBy('createTime', 'desc')
    .limit(50)
    .get()
  
  return { success: true, data: result.data || [] }
}

// 标记为已读
async function markAsRead(notificationId) {
  await db.collection('notifications').doc(notificationId).update({
    data: {
      read: true,
      updateTime: new Date()
    }
  })
  return { success: true }
}

// 发送通知
async function sendNotification(studentId, teacherId, notificationType, title, content) {
  const { OPENID } = cloud.getWXContext()
  
  // 构建通知数据
  const notificationData = {
    title,
    content,
    type: notificationType || 'system', // system, class, attendance
    read: false,
    createTime: new Date(),
    updateTime: new Date()
  }

  if (studentId) {
    // 获取学生家长的 openid
    const studentResult = await db.collection('students').doc(studentId).get()
    if (studentResult.data) {
      notificationData.targetOpenId = studentResult.data.parentOpenid
      notificationData.studentName = studentResult.data.name
    }
  } else if (teacherId) {
    // 获取老师的 openid
    const teacherResult = await db.collection('teachers').doc(teacherId).get()
    if (teacherResult.data) {
      notificationData.targetOpenId = teacherResult.data.openid
    }
  } else {
    // 发送给所有人
  }

  const result = await db.collection('notifications').add({
    data: notificationData
  })
  return { success: true, data: { _id: result._id } }
}

// 自动发送第二天课程提醒
async function autoSendClassReminders(event) {
  console.log('开始执行自动上课提醒任务')
  
  // 如果传入了 testDate 参数，就用测试日期；否则用明天
  let queryDate
  if (event && event.testDate) {
    queryDate = event.testDate
  } else {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    queryDate = formatDate(tomorrow)
  }
  
  console.log('查询日期:', queryDate)
  
  // 查询订阅消息模板配置（从数据库获取，或者先写死）
  // 建议在微信公众平台申请模板后，把 templateId 存到数据库
  const parentTemplateId = '' // 家长的订阅消息模板ID
  const teacherTemplateId = '' // 老师的订阅消息模板ID
  
  // 查询指定日期的所有课程
  const schedulesResult = await db.collection('schedules')
    .where({ date: queryDate })
    .orderBy('startTime', 'asc')
    .get()
  
  const schedules = schedulesResult.data || []
  console.log(`找到 ${schedules.length} 节课程`)
  
  let sentCount = 0
  
  for (const schedule of schedules) {
    try {
      // 获取班级信息
      let className = '未知班级'
      if (schedule.classId) {
        const classResult = await db.collection('classes').doc(schedule.classId).get()
        if (classResult.data) {
          className = classResult.data.name
        }
      }
      
      // 获取老师信息
      let teacherName = '未知老师'
      if (schedule.teacherId) {
        const teacherResult = await db.collection('teachers').doc(schedule.teacherId).get()
        if (teacherResult.data) {
          teacherName = teacherResult.data.name
          // 给老师发提醒
          await sendNotificationToTarget({
            targetOpenId: teacherResult.data.openid,
            type: 'class',
            title: '📅 明日课程提醒',
            content: `明天 ${queryDate} ${schedule.startTime} 有课程：${schedule.courseName || className}，请准时上课！`,
            teacherName,
            templateData: teacherTemplateId ? {
              templateId: teacherTemplateId,
              page: 'pages/index/index',
              data: {
                // 模板数据需要根据您申请的模板来配置
                // 例如：
                // thing1: { value: schedule.courseName || className },
                // date2: { value: `${queryDate} ${schedule.startTime}` },
                // thing3: { value: className }
              }
            } : null
          })
          sentCount++
        }
      }
      
      // 获取该班级的所有学员并发送提醒
      if (schedule.classId) {
        const studentsResult = await db.collection('students')
          .where({ classId: schedule.classId })
          .get()
        
        const students = studentsResult.data || []
        for (const student of students) {
          await sendNotificationToTarget({
            targetOpenId: student.parentOpenid,
            type: 'class',
            title: '📚 明日上课提醒',
            content: `${student.name} 家长您好！明天 ${queryDate} ${schedule.startTime} 有 ${schedule.courseName || className} 课程，老师：${teacherName}，请准时送孩子上课！`,
            studentName: student.name,
            templateData: parentTemplateId ? {
              templateId: parentTemplateId,
              page: 'pages/index/index',
              data: {
                // 模板数据需要根据您申请的模板来配置
                // 例如：
                // name1: { value: student.name },
                // date2: { value: `${queryDate} ${schedule.startTime}` },
                // thing3: { value: schedule.courseName || className },
                // thing4: { value: teacherName }
              }
            } : null
          })
          sentCount++
        }
      }
    } catch (e) {
      console.error('发送课程提醒失败:', e)
    }
  }
  
  console.log(`自动提醒任务完成，共发送 ${sentCount} 条通知`)
  return { success: true, data: { sentCount, scheduleCount: schedules.length } }
}

// 发送通知给指定目标
async function sendNotificationToTarget({ targetOpenId, type, title, content, studentName, teacherName, templateData }) {
  // 检查是否已发送过相同通知（防止重复）
  const today = formatDate(new Date())
  const existingResult = await db.collection('notifications')
    .where({
      targetOpenId,
      title,
      createTime: db.command.gte(new Date(today))
    })
    .get()
  
  if (existingResult.data.length > 0) {
    console.log('今日已发送过相同通知，跳过:', targetOpenId)
    return
  }
  
  // 1. 先保存小程序内通知
  const notificationData = {
    targetOpenId,
    title,
    content,
    type: type || 'class',
    read: false,
    createTime: new Date(),
    updateTime: new Date()
  }
  
  if (studentName) {
    notificationData.studentName = studentName
  }
  if (teacherName) {
    notificationData.teacherName = teacherName
  }
  
  await db.collection('notifications').add({ data: notificationData })
  
  // 2. 尝试发送微信订阅消息
  if (templateData && templateData.templateId) {
    try {
      await sendSubscribeMessage(targetOpenId, templateData)
    } catch (e) {
      console.error('发送订阅消息失败:', e)
      // 订阅消息失败不影响小程序内通知
    }
  }
}

// 发送微信订阅消息
async function sendSubscribeMessage(openid, templateData) {
  const result = await cloud.openapi.subscribeMessage.send({
    touser: openid,
    page: templateData.page || 'pages/index/index',
    lang: 'zh_CN',
    data: templateData.data,
    templateId: templateData.templateId,
    miniprogramState: 'formal' // developer:开发版; trial:体验版; formal:正式版
  })
  
  console.log('订阅消息发送成功:', result)
  return result
}

// 格式化日期为 YYYY-MM-DD
function formatDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
