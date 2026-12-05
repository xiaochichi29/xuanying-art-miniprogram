// cloudfunctions/teacher/index.js
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { action, teacherId, teacherData } = event
  const { OPENID } = cloud.getWXContext()

  try {
    switch (action) {
      case 'getAllTeachers':
        return await getAllTeachers()
      case 'addTeacher':
        return await addTeacher(teacherData)
      case 'updateTeacher':
        return await updateTeacher(teacherId, teacherData)
      case 'deleteTeacher':
        return await deleteTeacher(teacherId)
      case 'getTeacherDetail':
        return await getTeacherDetail(teacherId)
      case 'getMyInfo':
        return await getMyInfo(OPENID)
      default:
        return { success: false, error: '未知操作' }
    }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

// 获取所有老师
async function getAllTeachers() {
  const result = await db.collection('teachers')
    .orderBy('createTime', 'desc')
    .get()
  
  return { success: true, data: result.data || [] }
}

// 添加老师
async function addTeacher(teacherData) {
  const data = {
    ...teacherData,
    createTime: new Date(),
    updateTime: new Date()
  }
  
  const result = await db.collection('teachers').add({ data })
  return { success: true, data: { _id: result._id } }
}

// 更新老师
async function updateTeacher(teacherId, teacherData) {
  const data = {
    ...teacherData,
    updateTime: new Date()
  }
  
  await db.collection('teachers').doc(teacherId).update({ data })
  return { success: true }
}

// 删除老师
async function deleteTeacher(teacherId) {
  await db.collection('teachers').doc(teacherId).remove()
  return { success: true }
}

// 获取老师详情
async function getTeacherDetail(teacherId) {
  const result = await db.collection('teachers').doc(teacherId).get()
  
  if (!result.data) {
    return { success: false, error: '老师不存在' }
  }
  
  return {
    success: true,
    data: result.data
  }
}

// 获取当前登录老师的信息
async function getMyInfo(openid) {
  const result = await db.collection('teachers')
    .where({ openid })
    .get()
  
  if (result.data && result.data.length > 0) {
    return {
      success: true,
      data: result.data[0]
    }
  }
  
  return {
    success: true,
    data: null
  }
}
