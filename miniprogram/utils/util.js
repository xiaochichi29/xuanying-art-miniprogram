// utils/util.js
const config = require('../config.js')

// ===== 日期格式化 =====
const formatTime = date => {
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()
  const hour = date.getHours()
  const minute = date.getMinutes()
  const second = date.getSeconds()

  return `${[year, month, day].map(formatNumber).join('/')} ${[hour, minute, second].map(formatNumber).join(':')}`
}

const formatDate = date => {
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()
  return `${year}-${[month, day].map(formatNumber).join('-')}`
}

const formatNumber = n => {
  n = n.toString()
  return n[1] ? n : `0${n}`
}

const getWeekRange = () => {
  const now = new Date()
  const day = now.getDay() || 7
  const diff = day - 1
  
  const monday = new Date(now)
  monday.setDate(now.getDate() - diff)
  
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  
  return {
    start: formatDate(monday),
    end: formatDate(sunday),
    monday,
    sunday
  }
}

const getWeekDayCN = date => {
  const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  return days[new Date(date).getDay()]
}

// ===== 日志记录 =====
const log = {
  error: (...args) => {
    if (!config.USE_MOCK) {
      console.error('[Error]', ...args)
    }
  },
  warn: (...args) => {
    if (!config.USE_MOCK) {
      console.warn('[Warn]', ...args)
    }
  },
  info: (...args) => {
    if (!config.USE_MOCK) {
      console.info('[Info]', ...args)
    }
  }
}

// ===== 数据缓存管理 =====
const CACHE_PREFIX = 'edu_cache_'
const CACHE_EXPIRE_TIME = 5 * 60 * 1000 // 默认5分钟缓存

// 设置缓存
const setCache = (key, value, expireTime = CACHE_EXPIRE_TIME) => {
  try {
    const cacheData = {
      value,
      expire: Date.now() + expireTime
    }
    wx.setStorageSync(CACHE_PREFIX + key, cacheData)
    log.info(`缓存已设置: ${key}`)
  } catch (e) {
    log.error('设置缓存失败:', e)
  }
}

// 获取缓存
const getCache = (key) => {
  try {
    const cacheData = wx.getStorageSync(CACHE_PREFIX + key)
    if (!cacheData) {
      return null
    }
    if (Date.now() > cacheData.expire) {
      log.info(`缓存已过期: ${key}`)
      removeCache(key)
      return null
    }
    return cacheData.value
  } catch (e) {
    log.error('获取缓存失败:', e)
    return null
  }
}

// 移除缓存
const removeCache = (key) => {
  try {
    wx.removeStorageSync(CACHE_PREFIX + key)
  } catch (e) {
    log.error('移除缓存失败:', e)
  }
}

// 清空所有缓存
const clearAllCache = () => {
  try {
    const res = wx.getStorageInfoSync()
    res.keys.forEach(key => {
      if (key.startsWith(CACHE_PREFIX)) {
        wx.removeStorageSync(key)
      }
    })
    log.info('所有缓存已清空')
  } catch (e) {
    log.error('清空缓存失败:', e)
  }
}

// ===== 云函数调用封装（带缓存）=====
let loadingCount = 0 // 管理loading计数，避免重复弹出

const callFunction = (name, data = {}, options = {}) => {
  const { useCache = false, cacheKey = null, cacheTime = CACHE_EXPIRE_TIME } = options
  
  // 如果启用缓存，先尝试从缓存获取
  if (useCache && cacheKey) {
    const cachedData = getCache(cacheKey)
    if (cachedData) {
      log.info(`使用缓存数据: ${cacheKey}`)
      return Promise.resolve(cachedData)
    }
  }

  return new Promise((resolve, reject) => {
    wx.cloud.callFunction({
      name,
      data,
      success: res => {
        if (res.result && res.result.success === false) {
          showError(res.result.error || '操作失败')
          reject(res.result)
        } else {
          // 如果启用缓存，保存到本地
          if (useCache && cacheKey) {
            setCache(cacheKey, res.result, cacheTime)
          }
          resolve(res.result)
        }
      },
      fail: err => {
        log.error(`云函数 ${name} 调用失败:`, err)
        showError('网络错误，请重试')
        reject(err)
      }
    })
  })
}

// ===== 加载状态管理 =====
const showLoading = (title = '加载中...') => {
  loadingCount++
  wx.showLoading({
    title,
    mask: true
  })
}

const hideLoading = () => {
  loadingCount--
  if (loadingCount <= 0) {
    loadingCount = 0
    wx.hideLoading()
  }
}

const forceHideLoading = () => {
  loadingCount = 0
  wx.hideLoading()
}

// ===== Toast提示 =====
const showSuccess = (title = '操作成功') => {
  wx.showToast({
    title,
    icon: 'success',
    duration: 2000
  })
}

const showError = (title = '操作失败') => {
  wx.showToast({
    title,
    icon: 'none',
    duration: 2000
  })
}

const showInfo = (title = '提示') => {
  wx.showToast({
    title,
    icon: 'none',
    duration: 2000
  })
}

// ===== 对话框 =====
const showModal = (title, content, options = {}) => {
  return new Promise((resolve, reject) => {
    wx.showModal({
      title,
      content,
      confirmColor: '#4A90E2',
      ...options,
      success: res => {
        if (res.confirm) {
          resolve(true)
        } else {
          resolve(false)
        }
      },
      fail: reject
    })
  })
}

// ===== 工具函数 =====
const throttle = (fn, delay = 300) => {
  let lastTime = 0
  return function(...args) {
    const now = Date.now()
    if (now - lastTime >= delay) {
      lastTime = now
      fn.apply(this, args)
    }
  }
}

const debounce = (fn, delay = 300) => {
  let timer = null
  return function(...args) {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      fn.apply(this, args)
    }, delay)
  }
}

// ===== 云存储上传 =====
const uploadFile = (filePath, options = {}) => {
  const { 
    cloudPath = '', 
    onUploadProgress = null 
  } = options

  return new Promise((resolve, reject) => {
    // 生成云存储路径
    let finalCloudPath = cloudPath
    if (!finalCloudPath) {
      const timestamp = Date.now()
      const random = Math.floor(Math.random() * 10000)
      const ext = filePath.split('.').pop() || 'jpg'
      finalCloudPath = `uploads/${timestamp}_${random}.${ext}`
    }

    const uploadTask = wx.cloud.uploadFile({
      cloudPath: finalCloudPath,
      filePath: filePath,
      success: res => {
        log.info('文件上传成功:', res.fileID)
        resolve({
          success: true,
          fileID: res.fileID,
          statusCode: res.statusCode
        })
      },
      fail: err => {
        log.error('文件上传失败:', err)
        reject({
          success: false,
          error: err.errMsg || '上传失败'
        })
      }
    })

    // 监听上传进度
    if (onUploadProgress) {
      uploadTask.onProgressUpdate(res => {
        onUploadProgress({
          progress: res.progress,
          totalBytesSent: res.totalBytesSent,
          totalBytesExpectedToSend: res.totalBytesExpectedToSend
        })
      })
    }
  })
}

// 批量上传文件
const uploadFiles = (filePaths, options = {}) => {
  const { 
    cloudPathPrefix = 'uploads', 
    onUploadProgress = null 
  } = options

  const uploadPromises = filePaths.map((filePath, index) => {
    const timestamp = Date.now()
    const random = Math.floor(Math.random() * 10000)
    const ext = filePath.split('.').pop() || 'jpg'
    const cloudPath = `${cloudPathPrefix}/${timestamp}_${random}_${index}.${ext}`

    return uploadFile(filePath, { 
      cloudPath,
      onUploadProgress: onUploadProgress ? (progress) => {
        onUploadProgress({
          ...progress,
          index,
          total: filePaths.length
        })
      } : null
    })
  })

  return Promise.all(uploadPromises)
}

// 删除云存储文件
const deleteFile = (fileID) => {
  return new Promise((resolve, reject) => {
    wx.cloud.deleteFile({
      fileList: [fileID],
      success: res => {
        log.info('文件删除成功:', res.fileList)
        resolve({
          success: true,
          fileList: res.fileList
        })
      },
      fail: err => {
        log.error('文件删除失败:', err)
        reject({
          success: false,
          error: err.errMsg || '删除失败'
        })
      }
    })
  })
}

// 选择并上传单张图片
const chooseAndUploadImage = (options = {}) => {
  const { 
    count = 1, 
    sizeType = ['compressed'], 
    sourceType = ['album', 'camera'],
    cloudPathPrefix = 'uploads',
    onProgress = null
  } = options

  return new Promise((resolve, reject) => {
    wx.chooseMedia({
      count,
      mediaType: ['image'],
      sourceType,
      success: async (res) => {
        try {
          const tempFilePath = res.tempFiles[0].tempFilePath
          const uploadResult = await uploadFile(tempFilePath, {
            cloudPath: `${cloudPathPrefix}/${Date.now()}_${Math.floor(Math.random() * 10000)}.${tempFilePath.split('.').pop()}`,
            onUploadProgress: onProgress
          })
          resolve(uploadResult)
        } catch (err) {
          reject(err)
        }
      },
      fail: (err) => {
        log.error('选择图片失败:', err)
        reject(err)
      }
    })
  })
}

module.exports = {
  formatTime,
  formatDate,
  formatNumber,
  getWeekRange,
  getWeekDayCN,
  callFunction,
  showLoading,
  hideLoading,
  forceHideLoading,
  showSuccess,
  showError,
  showInfo,
  showModal,
  throttle,
  debounce,
  log,
  setCache,
  getCache,
  removeCache,
  clearAllCache,
  uploadFile,
  uploadFiles,
  deleteFile,
  chooseAndUploadImage
}