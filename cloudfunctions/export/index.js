// cloudfunctions/export/index.js
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { action, type, startDate, endDate } = event

  try {
    switch (action) {
      case 'exportStudents':
        return await exportStudents()
      case 'exportAttendance':
        return await exportAttendance(startDate, endDate)
      case 'getExportPreview':
        return await getExportPreview(type, startDate, endDate)
      default:
        return { success: false, error: '未知操作' }
    }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

// 导出学员数据
async function exportStudents() {
  const result = await db.collection('students')
    .orderBy('createTime', 'desc')
    .limit(1000)
    .get()

  const students = result.data || []
  
  // 生成 CSV 内容
  const headers = ['姓名', '性别', '科目', '班级', '状态', '创建时间']
  const rows = students.map(s => [
    s.name || '',
    s.gender || '',
    s.subject || '',
    s.className || '',
    s.status || '',
    s.createTime ? s.createTime.toLocaleString() : ''
  ])

  const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n')
  
  return { 
    success: true, 
    data: {
      count: students.length,
      csvContent,
      fileName: `学员数据_${new Date().toLocaleDateString()}.csv`
    }
  }
}

// 导出考勤数据
async function exportAttendance(startDate, endDate) {
  let query = db.collection('checkinRecords')
  
  if (startDate || endDate) {
    const where = {}
    if (startDate) {
      where.date = where.date || {}
      where.date._gte = startDate
    }
    if (endDate) {
      where.date = where.date || {}
      where.date._lte = endDate
    }
    query = query.where(where)
  }

  const result = await query
    .orderBy('createTime', 'desc')
    .limit(1000)
    .get()

  const checkins = result.data || []
  
  // 生成 CSV 内容
  const headers = ['学员姓名', '日期', '签到时间', '班级', '课时', '状态']
  const rows = checkins.map(c => [
    c.studentName || '',
    c.date || '',
    c.createTime ? c.createTime.toLocaleString() : '',
    c.className || '',
    c.hours || 0,
    c.status || ''
  ])

  const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n')
  
  return { 
    success: true, 
    data: {
      count: checkins.length,
      csvContent,
      fileName: `考勤数据_${startDate || '开始'}_${endDate || '结束'}.csv`
    }
  }
}

// 获取导出预览数据
async function getExportPreview(type, startDate, endDate) {
  if (type === 'students') {
    const result = await db.collection('students')
      .orderBy('createTime', 'desc')
      .limit(10)
      .get()
    return { 
      success: true, 
      data: {
        type: 'students',
        preview: result.data || [],
        totalCount: (await db.collection('students').count()).total
      }
    }
  } else if (type === 'attendance') {
    let query = db.collection('checkinRecords')
    
    if (startDate || endDate) {
      const where = {}
      if (startDate) {
        where.date = where.date || {}
        where.date._gte = startDate
      }
      if (endDate) {
        where.date = where.date || {}
        where.date._lte = endDate
      }
      query = query.where(where)
    }

    const result = await query
      .orderBy('createTime', 'desc')
      .limit(10)
      .get()
    return { 
      success: true, 
      data: {
        type: 'attendance',
        preview: result.data || [],
        totalCount: (await query.count()).total
      }
    }
  }
  return { success: false, error: '未知类型' }
}
