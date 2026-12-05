const util = require('../../utils/util.js')
const app = getApp()

Component({
  properties: {
    coupon: {
      type: Object,
      value: null
    },
    students: {
      type: Array,
      value: []
    }
  },

  data: {
    selectedStudentId: '',
    selectedStudentName: ''
  },

  methods: {
    onClose() {
      this.triggerEvent('close')
    },

    onStudentChange(e) {
      const index = e.detail.value
      const student = this.data.students[index]
      this.setData({
        selectedStudentId: student._id,
        selectedStudentName: student.name
      })
    },

    onConfirm() {
      if (!this.data.selectedStudentId) {
        util.showInfo('请选择学员')
        return
      }
      
      this.triggerEvent('confirm', {
        couponId: this.data.coupon._id,
        studentId: this.data.selectedStudentId,
        studentName: this.data.selectedStudentName
      })
    }
  }
})
