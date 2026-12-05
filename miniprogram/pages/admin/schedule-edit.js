// pages/admin/schedule-edit.js
const util = require('../../utils/util.js')
const config = require('../../config.js')
const app = getApp()

Page({
  data: {
    isEdit: false,
    scheduleId: '',
    date: '',
    startTime: '09:00',
    endTime: '10:30',
    teacherId: '',
    teacherName: '',
    classId: '',
    className: '',
    classroom: '',
    teachers: [],
    classes: [],
    loading: true,
    submitting: false,
    // 批量排课模式
    batchMode: false,
    startDate: '',
    endDate: '',
    weekDayOptions: [
      { day: 6, name: '周六', selected: false },
      { day: 0, name: '周日', selected: false },
      { day: 1, name: '周一', selected: false },
      { day: 2, name: '周二', selected: false },
      { day: 3, name: '周三', selected: false },
      { day: 4, name: '周四', selected: false },
      { day: 5, name: '周五', selected: false }
    ], // 调整显示顺序，周六日放在前面，直接在对象上记录选中状态
    generatedDates: []
  },

  onLoad: function (options) {
    if (app.globalData.userRole !== 'admin') {
      util.showError('您没有管理员权限')
      setTimeout(() => wx.navigateBack(), 1500)
      return
    }
    
    const id = options.id
    if (id) {
      this.setData({ isEdit: true, scheduleId: id })
      this.loadScheduleDetail(id)
    } else {
      this.loadSelectData()
    }
  },

  // 加载下拉选择数据
  loadSelectData: async function () {
    try {
      // 加载老师列表
      const teacherResult = await util.callFunction('teacher', {
        action: 'getAllTeachers'
      })
      
      // 加载班级列表
      const classResult = await util.callFunction('class', {
        action: 'getAllClasses'
      })
      
      this.setData({
        teachers: teacherResult.data || [],
        classes: classResult.data || [],
        loading: false
      })
    } catch (err) {
      util.showError('加载数据失败')
      this.setData({ loading: false })
    }
  },

  // 加载排课详情
  loadScheduleDetail: async function (id) {
    util.showLoading()
    try {
      // 先加载下拉选择数据
      await this.loadSelectData()
      
      // 加载排课详情
      const result = await util.callFunction('schedule', {
        action: 'getScheduleDetail',
        scheduleId: id
      })
      
      const schedule = result.data || {}
      this.setData({
        date: schedule.date || '',
        startTime: schedule.startTime || '09:00',
        endTime: schedule.endTime || '10:30',
        teacherId: schedule.teacherId || '',
        teacherName: schedule.teacherName || '',
        classId: schedule.classId || '',
        className: schedule.className || '',
        classroom: schedule.classroom || '',
        loading: false
      })
    } catch (err) {
      util.showError('加载排课信息失败')
      this.setData({ loading: false })
    } finally {
      util.hideLoading()
    }
  },
  onDateChange: function (e) {
    this.setData({ date: e.detail.value })
  },
  onStartTimeChange: function (e) {
    this.setData({ startTime: e.detail.value })
  },
  onEndTimeChange: function (e) {
    this.setData({ endTime: e.detail.value })
  },
  onClassroomInput: function (e) {
    this.setData({ classroom: e.detail.value })
  },

  // 老师选择
  onTeacherChange: function (e) {
    const index = parseInt(e.detail.value)
    const teacher = this.data.teachers[index]
    this.setData({
      teacherId: teacher?._id || '',
      teacherName: teacher?.name || ''
    })
  },

  // 班级选择
  onClassChange: function (e) {
    const index = parseInt(e.detail.value)
    const cls = this.data.classes[index]
    this.setData({
      classId: cls?._id || '',
      className: cls?.name || ''
    })
  },

  // 切换批量/单排模式
  toggleBatchMode: function () {
    this.setData({
      batchMode: !this.data.batchMode,
      generatedDates: []
    })
  },

  // 开始日期选择
  onStartDateChange: function (e) {
    this.setData({ startDate: e.detail.value })
    // 自动生成日期
    if (this.data.endDate) {
      this.generateDates()
    }
  },

  // 结束日期选择
  onEndDateChange: function (e) {
    this.setData({ endDate: e.detail.value })
    // 自动生成日期
    if (this.data.startDate) {
      this.generateDates()
    }
  },

  // 星期选择
  onWeekDayToggle: function (e) {
    const day = parseInt(e.currentTarget.dataset.day)
    let weekDayOptions = [...this.data.weekDayOptions]
    
    // 找到对应的项，切换 selected 状态
    weekDayOptions = weekDayOptions.map(item => {
      if (item.day === day) {
        return { ...item, selected: !item.selected }
      }
      return item
    })
    
    // 更新数据
    this.setData({ 
      weekDayOptions: weekDayOptions
     }, () => {
       // 重新生成日期
       if (this.data.startDate && this.data.endDate) {
         this.generateDates()
       }
     })
  },

  // 生成日期列表
  generateDates: function () {
    const start = new Date(this.data.startDate)
    const end = new Date(this.data.endDate)
    
    // 从 weekDayOptions 里提取选中的 day
    const weekDays = this.data.weekDayOptions.filter(item => item.selected).map(item => item.day)
    
    const dates = []

    if (start > end) {
      util.showError('开始日期不能晚于结束日期')
      return
    }

    const current = new Date(start)
    while (current <= end) {
      if (weekDays.includes(current.getDay())) {
        dates.push(this.formatDate(current))
      }
      current.setDate(current.getDate() + 1)
    }

    this.setData({ generatedDates: dates })
  },

  // 格式化日期为 YYYY-MM-DD
  formatDate: function (date) {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  },

  // 快速选择
  selectWeekends: function () {
    // 只选中周六日
    let weekDayOptions = this.data.weekDayOptions.map(item => {
      return { ...item, selected: (item.day === 6 || item.day === 0) }
    })
    this.setData({ weekDayOptions: weekDayOptions }, () => {
      if (this.data.startDate && this.data.endDate) {
        this.generateDates()
      }
    })
  },

  selectWorkdays: function () {
    // 只选中周一到周五
    let weekDayOptions = this.data.weekDayOptions.map(item => {
      return { ...item, selected: (item.day >= 1 && item.day <= 5) }
    })
    this.setData({ weekDayOptions: weekDayOptions }, () => {
      if (this.data.startDate && this.data.endDate) {
        this.generateDates()
      }
    })
  },

  // 提交保存
  submit: async function () {
    if (this.data.isEdit) {
      // 编辑模式，保存单个
      if (!this.data.date) {
        util.showError('请选择上课日期')
        return
      }
      if (!this.data.classId) {
        util.showError('请选择班级')
        return
      }

      this.setData({ submitting: true })
      try {
        const scheduleData = {
          date: this.data.date,
          startTime: this.data.startTime,
          endTime: this.data.endTime,
          teacherId: this.data.teacherId,
          teacherName: this.data.teacherName,
          classId: this.data.classId,
          className: this.data.className,
          classroom: this.data.classroom
        }

        await util.callFunction('schedule', {
          action: 'updateSchedule',
          scheduleId: this.data.scheduleId,
          scheduleData
        })
        util.showSuccess('更新成功')
        setTimeout(() => wx.navigateBack(), 1500)
      } catch (err) {
        util.showError('保存失败')
      } finally {
        this.setData({ submitting: false })
      }
    } else {
      // 新增模式
      if (!this.data.classId) {
        util.showError('请选择班级')
        return
      }

      if (this.data.batchMode) {
        // 批量排课
        if (this.data.generatedDates.length === 0) {
          util.showError('请先选择日期范围和星期，生成要排课的日期')
          return
        }
        this.submitBatch()
      } else {
        // 单个排课
        if (!this.data.date) {
          util.showError('请选择上课日期')
          return
        }
        this.submitSingle()
      }
    }
  },

  // 单个排课提交
  submitSingle: async function () {
    this.setData({ submitting: true })
    try {
      const scheduleData = {
        date: this.data.date,
        startTime: this.data.startTime,
        endTime: this.data.endTime,
        teacherId: this.data.teacherId,
        teacherName: this.data.teacherName,
        classId: this.data.classId,
        className: this.data.className,
        classroom: this.data.classroom
      }

      await util.callFunction('schedule', {
        action: 'addSchedule',
        scheduleData
      })
      util.showSuccess('添加成功')
      setTimeout(() => wx.navigateBack(), 1500)
    } catch (err) {
      util.showError('保存失败')
    } finally {
      this.setData({ submitting: false })
    }
  },

  // 批量排课提交
  submitBatch: async function () {
    console.log('准备批量排课，生成的日期:', this.data.generatedDates)
    
    wx.showModal({
      title: '确认批量排课',
      content: `即将为 ${this.data.className} 在 ${this.data.generatedDates.length} 个日期排课，确定要继续吗？`,
      confirmColor: '#4A90E2',
      success: async (res) => {
        if (res.confirm) {
          this.setData({ submitting: true })
          try {
            const baseScheduleData = {
              startTime: this.data.startTime,
              endTime: this.data.endTime,
              teacherId: this.data.teacherId,
              teacherName: this.data.teacherName,
              classId: this.data.classId,
              className: this.data.className,
              classroom: this.data.classroom
            }
            
            console.log('提交批量排课数据:', {
              dates: this.data.generatedDates,
              baseScheduleData
            })

            const result = await util.callFunction('schedule', {
              action: 'batchAddSchedule',
              dates: this.data.generatedDates,
              baseScheduleData
            })
            
            console.log('批量排课返回结果:', result)

            util.showSuccess(`成功添加 ${result.data?.count || 0} 节课`)
            setTimeout(() => wx.navigateBack(), 1500)
          } catch (err) {
            console.error('批量排课失败:', err)
            util.showError(err.error || err.message || '保存失败')
          } finally {
            this.setData({ submitting: false })
          }
        }
      }
    })
  }
})
