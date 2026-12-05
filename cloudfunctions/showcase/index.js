const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { action, type, data, itemId, limit = 20 } = event

  try {
    switch (action) {
      case 'getShowcase':
        return await getShowcase(type, limit)
      case 'getAllShowcase':
        return await getAllShowcase()
      case 'addShowcase':
        return await addShowcase(data)
      case 'updateShowcase':
        return await updateShowcase(itemId, data)
      case 'deleteShowcase':
        return await deleteShowcase(itemId)
      default:
        return { success: false, error: '未知操作' }
    }
  } catch (err) {
    console.error('操作失败:', err)
    return { success: false, error: err.message }
  }
}

async function getShowcase(type, limit) {
  let query = db.collection('showcase')
  
  if (type && type !== 'all') {
    query = query.where({ type })
  }
  
  const result = await query
    .where({ status: 'active' })
    .orderBy('sort', 'desc')
    .orderBy('createTime', 'desc')
    .limit(limit)
    .get()
  
  return { success: true, data: result.data }
}

async function getAllShowcase() {
  const result = await db.collection('showcase')
    .orderBy('sort', 'desc')
    .orderBy('createTime', 'desc')
    .get()
  
  return { success: true, data: result.data }
}

async function addShowcase(data) {
  const now = new Date()
  const result = await db.collection('showcase').add({
    data: {
      ...data,
      status: 'active',
      sort: data.sort || 0,
      viewCount: 0,
      likeCount: 0,
      createTime: now,
      updateTime: now
    }
  })
  
  return { success: true, data: { _id: result._id } }
}

async function updateShowcase(itemId, data) {
  const now = new Date()
  await db.collection('showcase').doc(itemId).update({
    data: {
      ...data,
      updateTime: now
    }
  })
  
  return { success: true }
}

async function deleteShowcase(itemId) {
  await db.collection('showcase').doc(itemId).remove()
  return { success: true }
}
