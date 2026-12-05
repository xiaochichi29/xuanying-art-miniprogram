const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { action, data, configKey, configValue, logType, limit = 50, startDate, endDate } = event
  const { OPENID } = cloud.getWXContext()

  try {
    switch (action) {
      case 'getConfig':
        return await getConfig(configKey)
      case 'getAllConfig':
        return await getAllConfig()
      case 'setConfig':
        return await setConfig(configKey, configValue)
      case 'batchSetConfig':
        return await batchSetConfig(data)
      case 'getOrgInfo':
        return await getOrgInfo()
      case 'setOrgInfo':
        return await setOrgInfo(data)
      case 'addLog':
        return await addLog(data, OPENID)
      case 'getLogs':
        return await getLogs(logType, limit, startDate, endDate)
      case 'clearOldLogs':
        return await clearOldLogs()
      default:
        return { success: false, error: '未知操作' }
    }
  } catch (err) {
    console.error('操作失败:', err)
    return { success: false, error: err.message }
  }
}

// 获取单个配置
async function getConfig(key) {
  const result = await db.collection('system_config').where({ key }).get()
  if (result.data.length > 0) {
    return { success: true, data: result.data[0].value }
  }
  return { success: true, data: null }
}

// 获取所有配置
async function getAllConfig() {
  const result = await db.collection('system_config').orderBy('key', 'asc').get()
  const configs = {}
  result.data.forEach(item => {
    configs[item.key] = item.value
  })
  return { success: true, data: configs }
}

// 设置单个配置
async function setConfig(key, value) {
  const now = new Date()
  const result = await db.collection('system_config').where({ key }).get()
  
  if (result.data.length > 0) {
    await db.collection('system_config').doc(result.data[0]._id).update({
      data: { value, updateTime: now }
    })
  } else {
    await db.collection('system_config').add({
      data: { key, value, createTime: now, updateTime: now }
    })
  }
  
  return { success: true }
}

// 批量设置配置
async function batchSetConfig(configs) {
  const now = new Date()
  const tasks = []
  
  for (const key in configs) {
    const value = configs[key]
    const result = await db.collection('system_config').where({ key }).get()
    
    if (result.data.length > 0) {
      tasks.push(
        db.collection('system_config').doc(result.data[0]._id).update({
          data: { value, updateTime: now }
        })
      )
    } else {
      tasks.push(
        db.collection('system_config').add({
          data: { key, value, createTime: now, updateTime: now }
        })
      )
    }
  }
  
  await Promise.all(tasks)
  return { success: true }
}

// 获取机构信息
async function getOrgInfo() {
  const defaultOrgInfo = {
    name: '艺培教育',
    logo: '',
    address: '',
    phone: '',
    email: '',
    description: '',
    businessHours: '09:00-21:00',
    wechat: ''
  }
  
  const result = await db.collection('system_config').where({ key: 'orgInfo' }).get()
  if (result.data.length > 0) {
    return { success: true, data: { ...defaultOrgInfo, ...result.data[0].value } }
  }
  return { success: true, data: defaultOrgInfo }
}

// 设置机构信息
async function setOrgInfo(orgInfo) {
  return await setConfig('orgInfo', orgInfo)
}

// 添加操作日志
async function addLog(logData, operatorOpenid) {
  const now = new Date()
  const log = {
    type: logData.type || 'system',
    action: logData.action || '',
    module: logData.module || '',
    detail: logData.detail || '',
    operatorOpenid,
    operatorName: logData.operatorName || '',
    createTime: now,
    createDate: now.toISOString().split('T')[0]
  }
  
  await db.collection('operation_logs').add({ data: log })
  return { success: true }
}

// 获取操作日志
async function getLogs(type, limit, startDate, endDate) {
  let query = db.collection('operation_logs')
  
  const where = {}
  if (type && type !== 'all') {
    where.type = type
  }
  if (startDate) {
    where.createDate = where.createDate || {}
    where.createDate._gte = startDate
  }
  if (endDate) {
    where.createDate = where.createDate || {}
    where.createDate._lte = endDate
  }
  
  if (Object.keys(where).length > 0) {
    query = query.where(where)
  }
  
  const result = await query.orderBy('createTime', 'desc').limit(limit).get()
  return { success: true, data: result.data }
}

// 清理30天前的旧日志
async function clearOldLogs() {
  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
  
  const result = await db.collection('operation_logs')
    .where({ createTime: _.lt(thirtyDaysAgo) })
    .remove()
  
  return { success: true, data: { removed: result.stats.removed } }
}
