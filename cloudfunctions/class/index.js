// cloudfunctions/class/index.js
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { action, classId, classData } = event

  try {
    switch (action) {
      case 'getAllClasses':
        return await getAllClasses()
      case 'addClass':
        return await addClass(classData)
      case 'updateClass':
        return await updateClass(classId, classData)
      case 'deleteClass':
        return await deleteClass(classId)
      case 'getClassDetail':
        return await getClassDetail(classId)
      default:
        return { success: false, error: '未知操作' }
    }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

// 获取所有班级
async function getAllClasses() {
  const result = await db.collection('classes')
    .orderBy('createTime', 'asc')
    .get()
  
  const classes = result.data || []
  
  // 同时获取每个班级的学员数量
  for (let cls of classes) {
    const studentResult = await db.collection('students')
      .where({ classId: cls._id })
      .count()
    cls.studentCount = studentResult.total || 0
  }
  
  return { success: true, data: classes }
}

// 添加班级
async function addClass(classData) {
  const data = {
    ...classData,
    createTime: new Date(),
    updateTime: new Date()
  }
  
  const result = await db.collection('classes').add({ data })
  return { success: true, data: { _id: result._id } }
}

// 更新班级
async function updateClass(classId, classData) {
  const data = {
    ...classData,
    updateTime: new Date()
  }
  
  await db.collection('classes').doc(classId).update({ data })
  return { success: true }
}

// 删除班级
async function deleteClass(classId) {
  const studentCountResult = await db.collection('students')
    .where({ classId })
    .count()
  if ((studentCountResult.total || 0) > 0) {
    throw new Error('该班级下还有学员，不能删除')
  }
  await db.collection('classes').doc(classId).remove()
  return { success: true }
}

// 获取班级详情
async function getClassDetail(classId) {
  const result = await db.collection('classes').doc(classId).get()
  
  if (!result.data) {
    return { success: false, error: '班级不存在' }
  }
  
  // 获取该班级的学员
  const studentResult = await db.collection('students')
    .where({ classId })
    .get()
  
  const classData = {
    ...result.data,
    students: studentResult.data || []
  }
  
  return { success: true, data: classData }
}
