// cloudfunctions/review/index.js
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { action, reviewId, reviewData, studentId, scheduleId } = event

  try {
    switch (action) {
      case 'addReview':
        return await addReview(reviewData)
      case 'updateReview':
        return await updateReview(reviewId, reviewData)
      case 'getStudentReviews':
        return await getStudentReviews(studentId)
      case 'getScheduleReviews':
        return await getScheduleReviews(scheduleId)
      case 'getTeacherReviews':
        return await getTeacherReviews()
      default:
        return { success: false, error: '未知操作' }
    }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

// 添加点评
async function addReview(reviewData) {
  const { OPENID } = cloud.getWXContext()
  
  // 获取老师信息
  const teacherResult = await db.collection('teachers')
    .where({ openid: OPENID })
    .get()
  
  const teacher = teacherResult.data[0] || {}
  
  const data = {
    ...reviewData,
    teacherId: teacher._id,
    teacherName: teacher.name,
    teacherOpenid: OPENID,
    createTime: new Date(),
    updateTime: new Date()
  }
  
  const result = await db.collection('reviews').add({ data })
  return { success: true, data: { _id: result._id } }
}

// 更新点评
async function updateReview(reviewId, reviewData) {
  const data = {
    ...reviewData,
    updateTime: new Date()
  }
  
  await db.collection('reviews').doc(reviewId).update({ data })
  return { success: true }
}

// 获取学员的点评
async function getStudentReviews(studentId) {
  const result = await db.collection('reviews')
    .where({ studentId })
    .orderBy('createTime', 'desc')
    .get()
  
  return { success: true, data: result.data || [] }
}

// 获取某节课的点评
async function getScheduleReviews(scheduleId) {
  const result = await db.collection('reviews')
    .where({ scheduleId })
    .orderBy('createTime', 'desc')
    .get()
  
  return { success: true, data: result.data || [] }
}

// 获取老师的点评
async function getTeacherReviews() {
  const { OPENID } = cloud.getWXContext()
  
  const result = await db.collection('reviews')
    .where({ teacherOpenid: OPENID })
    .orderBy('createTime', 'desc')
    .get()
  
  return { success: true, data: result.data || [] }
}
