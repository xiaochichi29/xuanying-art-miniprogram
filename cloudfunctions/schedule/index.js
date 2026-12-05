// cloudfunctions/schedule/index.js
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { action, date, studentId, scheduleId, scheduleData, startDate, endDate, dates, baseScheduleData, classId } = event

  try {
    switch (action) {
      case 'getTeacherSchedule':
        if (!date) {
          return { success: false, error: '缺少date参数' }
        }
        return await getTeacherSchedule(date)
      case 'getStudentSchedule':
        if (!studentId) {
          return { success: false, error: '缺少studentId参数' }
        }
        if (!date) {
          return { success: false, error: '缺少date参数' }
        }
        return await getStudentSchedule(studentId, date)
      case 'getAllClasses':
        return await getAllClasses()
      case 'getAllSchedules':
        return await getAllSchedules(startDate, endDate)
      case 'addSchedule':
        return await addSchedule(scheduleData)
      case 'batchAddSchedule':
        return await batchAddSchedule(dates, baseScheduleData)
      case 'updateSchedule':
        return await updateSchedule(scheduleId, scheduleData)
      case 'deleteSchedule':
        return await deleteSchedule(scheduleId)
      case 'getScheduleDetail':
        return await getScheduleDetail(scheduleId)
      case 'getClassSchedules':
        if (!classId) {
          return { success: false, error: '缺少classId参数' }
        }
        return await getClassSchedules(classId)
      default:
        return { success: false, error: '未知操作' }
    }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

// 获取老师今日课表
async function getTeacherSchedule(date) {
  const { OPENID } = cloud.getWXContext()
  
  // 先查询老师信息获取 teacherId
  const teacherResult = await db.collection('teachers')
    .where({ openid: OPENID })
    .get()
  
  if (teacherResult.data.length === 0) {
    return { success: true, data: [] }
  }
  
  const teacherId = teacherResult.data[0]._id
  
  const result = await db.collection('schedules')
    .where({ teacherId, date })
    .orderBy('startTime', 'asc')
    .get()
  
  const schedules = result.data || []
  
  // 补充班级信息
  for (let schedule of schedules) {
    if (!schedule.className && schedule.classId) {
      try {
        const classResult = await db.collection('classes').doc(schedule.classId).get()
        if (classResult.data) {
          schedule.className = classResult.data.name
        }
      } catch (e) {}
    }
  }
  
  return { success: true, data: schedules }
}

// 获取学员某日课表
async function getStudentSchedule(studentId, date) {
  // 先获取学员信息，得到 classId
  const studentResult = await db.collection('students')
    .doc(studentId)
    .get()
  
  if (!studentResult.data || !studentResult.data.classId) {
    return { success: true, data: [] }
  }
  
  const result = await db.collection('schedules')
    .where({ classId: studentResult.data.classId, date })
    .orderBy('startTime', 'asc')
    .get()
  
  const schedules = result.data || []
  
  // 补充班级和老师信息
  for (let schedule of schedules) {
    if (!schedule.className && schedule.classId) {
      try {
        const classResult = await db.collection('classes').doc(schedule.classId).get()
        if (classResult.data) {
          schedule.className = classResult.data.name
        }
      } catch (e) {}
    }
    
    if (!schedule.teacherName && schedule.teacherId) {
      try {
        const teacherResult = await db.collection('teachers').doc(schedule.teacherId).get()
        if (teacherResult.data) {
          schedule.teacherName = teacherResult.data.name
        }
      } catch (e) {}
    }
  }
  
  return { success: true, data: schedules }
}

// 获取所有班级
async function getAllClasses() {
  const result = await db.collection('classes')
    .orderBy('createTime', 'asc')
    .get()
  return { success: true, data: result.data || [] }
}

// 获取所有排课
async function getAllSchedules(startDate, endDate) {
  let query = db.collection('schedules')
  
  // 如果有日期范围，则筛选
  if (startDate && endDate) {
    query = query.where({
      date: db.command.gte(startDate).and(db.command.lte(endDate))
    })
  }
  
  const result = await query
    .orderBy('date', 'desc')
    .orderBy('startTime', 'asc')
    .get()
  
  console.log('查询到排课数量:', result.data?.length)
  
  const schedules = result.data || []
  
  // 补充老师和班级信息
  for (let i = 0; i < schedules.length; i++) {
    const schedule = schedules[i]
    
    // 如果已经有 className 了就跳过
    if (!schedule.className && schedule.classId) {
      try {
        const classResult = await db.collection('classes').doc(schedule.classId).get()
        if (classResult.data) {
          schedule.className = classResult.data.name
        }
      } catch (e) {
        console.error('获取班级信息失败:', e)
      }
    }
    
    // 获取老师姓名
    if (!schedule.teacherName && schedule.teacherId) {
      try {
        const teacherResult = await db.collection('teachers').doc(schedule.teacherId).get()
        if (teacherResult.data) {
          schedule.teacherName = teacherResult.data.name
        }
      } catch (e) {
        console.error('获取老师信息失败:', e)
      }
    }
  }
  
  console.log('返回排课数据:', schedules.length, '条')
  
  return { success: true, data: schedules }
}

// 批量添加排课
async function batchAddSchedule(dates, baseScheduleData) {
  if (!dates || dates.length === 0) {
    return { success: false, error: '缺少排课日期' }
  }
  
  if (!baseScheduleData || !baseScheduleData.classId) {
    return { success: false, error: '缺少班级信息' }
  }

  const now = new Date()
  const results = []
  
  // 逐个添加，更安全可靠
  for (const date of dates) {
    try {
      const data = {
        ...baseScheduleData,
        date,
        checkinStatus: 'pending',
        createTime: now,
        updateTime: now
      }
      const result = await db.collection('schedules').add({ data })
      results.push(result)
    } catch (e) {
      console.error('添加排课失败:', date, e)
    }
  }
  
  return { 
    success: true, 
    data: { 
      count: results.length,
      total: dates.length
    } 
  }
}

// 添加排课
async function addSchedule(scheduleData) {
  const data = {
    ...scheduleData,
    checkinStatus: 'pending',
    createTime: new Date(),
    updateTime: new Date()
  }
  
  const result = await db.collection('schedules').add({ data })
  return { success: true, data: { _id: result._id } }
}

// 更新排课
async function updateSchedule(scheduleId, scheduleData) {
  const data = {
    ...scheduleData,
    updateTime: new Date()
  }
  
  await db.collection('schedules').doc(scheduleId).update({ data })
  return { success: true }
}

// 删除排课
async function deleteSchedule(scheduleId) {
  await db.collection('schedules').doc(scheduleId).remove()
  return { success: true }
}

// 获取排课详情
async function getScheduleDetail(scheduleId) {
  const result = await db.collection('schedules').doc(scheduleId).get()
  
  if (!result.data) {
    return { success: false, error: '排课不存在' }
  }
  
  const schedule = result.data
  
  // 获取老师姓名
  if (schedule.teacherId) {
    try {
      const teacherResult = await db.collection('teachers').doc(schedule.teacherId).get()
      if (teacherResult.data) {
        schedule.teacherName = teacherResult.data.name
      }
    } catch (e) {}
  }
  
  // 获取班级名称
  if (schedule.classId) {
    try {
      const classResult = await db.collection('classes').doc(schedule.classId).get()
      if (classResult.data) {
        schedule.className = classResult.data.name
      }
    } catch (e) {}
  }
  
  return { success: true, data: schedule }
}

// 获取班级的排课
async function getClassSchedules(classId) {
  const result = await db.collection('schedules')
    .where({ classId })
    .orderBy('date', 'asc')
    .orderBy('startTime', 'asc')
    .get()
  
  const schedules = result.data || []
  
  // 补充老师和班级信息
  for (let schedule of schedules) {
    if (!schedule.className && schedule.classId) {
      try {
        const classResult = await db.collection('classes').doc(schedule.classId).get()
        if (classResult.data) {
          schedule.className = classResult.data.name
        }
      } catch (e) {}
    }
    
    if (!schedule.teacherName && schedule.teacherId) {
      try {
        const teacherResult = await db.collection('teachers').doc(schedule.teacherId).get()
        if (teacherResult.data) {
          schedule.teacherName = teacherResult.data.name
        }
      } catch (e) {}
    }
  }
  
  return { success: true, data: schedules }
}
