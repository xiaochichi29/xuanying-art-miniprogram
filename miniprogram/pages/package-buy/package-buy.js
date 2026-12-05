const util = require('../../utils/util.js')
const app = getApp()

Page({
  data: {
    packages: [],
    myStudents: [],
    myCoupons: [],
    selectedStudentId: '',
    selectedStudentName: '',
    selectedCouponId: '',
    selectedCoupon: null,
    loading: true,
    showConfirm: false,
    showCouponPicker: false,
    selectedPackage: null,
    selectedPackageName: '',
    selectedPackageHours: '',
    selectedPackagePrice: '',
    finalPrice: '',
    couponDisplayText: '暂无可用'
  },

  onLoad() {
    this.loadData()
  },

  onShow() {
    if (app.globalData.openid) {
      this.loadData()
    }
  },

  async loadData() {
    util.showLoading()
    try {
      // 获取套餐
      const packageResult = await util.callFunction('package', {
        action: 'getPackages'
      })
      
      // 获取学员
      const studentResult = await util.callFunction('student', {
        action: 'getMyStudents'
      })
      
      // 获取优惠券
      const couponResult = await util.callFunction('marketing', {
        action: 'getMyCoupons'
      })
      
      const students = studentResult.data || []
      
      // 处理优惠券，确保字段一致性
      const rawCoupons = couponResult.data || []
      const coupons = rawCoupons.filter(c => c.status === 'unused').map(c => ({
        ...c,
        couponType: c.couponType || c.type,
        couponValue: c.couponValue || c.value
      }))
      
      // 计算优惠券显示文本
      let couponDisplayText = '暂无可用'
      if (coupons.length > 0) {
        couponDisplayText = coupons.length + '张可用'
      }
      
      this.setData({
        packages: packageResult.data || [],
        myStudents: students,
        myCoupons: coupons,
        couponDisplayText,
        selectedStudentId: students.length > 0 ? students[0]._id : '',
        selectedStudentName: students.length > 0 ? students[0].name : '',
        loading: false
      })
    } catch (err) {
      util.showError('加载失败')
      this.setData({ loading: false })
    } finally {
      util.hideLoading()
    }
  },

  onSelectStudent(e) {
    const index = e.detail.value
    this.setData({
      selectedStudentId: this.data.myStudents[index]._id,
      selectedStudentName: this.data.myStudents[index].name
    })
  },

  onBuyTap(e) {
    const pkg = e.currentTarget.dataset.pkg
    
    if (!this.data.selectedStudentId) {
      util.showInfo('请先选择学员')
      return
    }
    
    // 计算最终价格
    let finalPrice = pkg.price
    if (this.data.selectedCoupon) {
      finalPrice = this.calculateFinalPrice(pkg.price, this.data.selectedCoupon)
    }
    
    this.setData({
      selectedPackage: pkg,
      selectedPackageName: pkg.name,
      selectedPackageHours: pkg.hours,
      selectedPackagePrice: pkg.price,
      finalPrice,
      showConfirm: true
    })
  },

  calculateFinalPrice(price, coupon) {
    if (coupon.couponType === 'discount') {
      // 折扣券
      return (price * coupon.couponValue / 10).toFixed(2)
    } else if (coupon.couponType === 'threshold') {
      // 满减券
      if (price >= coupon.minAmount) {
        return (price - coupon.couponValue).toFixed(2)
      }
    } else {
      // 直减券
      return (price - coupon.couponValue).toFixed(2)
    }
    return price
  },

  onOpenCouponPicker() {
    this.setData({ showCouponPicker: true })
  },

  onCloseCouponPicker() {
    this.setData({ showCouponPicker: false })
  },

  onSelectCoupon(e) {
    const coupon = e.currentTarget.dataset.coupon
    this.setData({
      selectedCouponId: coupon._id,
      selectedCoupon: coupon,
      showCouponPicker: false
    })
  },

  onClearCoupon() {
    this.setData({
      selectedCouponId: '',
      selectedCoupon: null
    })
  },

  onCloseConfirm() {
    this.setData({ showConfirm: false })
  },

  async onConfirmBuy() {
    const { selectedPackage, selectedStudentId, selectedCoupon } = this.data
    
    if (!selectedPackage) {
      util.showError('请选择套餐')
      return
    }
    
    if (!selectedStudentId) {
      util.showError('请选择学员')
      return
    }
    
    // 显示确认框
    wx.showModal({
      title: '确认购买',
      content: `确定要为「${this.data.selectedStudentName}」购买「${selectedPackage.name}」吗？`,
      confirmColor: '#FF9A9E',
      success: async (res) => {
        if (res.confirm) {
          await this.processPayment()
        }
      }
    })
  },

  async processPayment() {
    const { selectedPackage, selectedStudentId, selectedCoupon } = this.data
    
    util.showLoading('创建订单...')
    try {
      // 1. 创建订单
      console.log('正在创建订单...')
      const result = await util.callFunction('package', {
        action: 'createOrder',
        data: {
          packageId: selectedPackage._id,
          studentId: selectedStudentId,
          couponId: selectedCoupon?._id
        }
      })
      
      console.log('订单创建成功:', result)
      
      // 2. 如果使用了优惠券，先标记使用
      if (selectedCoupon) {
        console.log('正在使用优惠券...')
        try {
          await util.callFunction('marketing', {
            action: 'useCoupon',
            couponId: selectedCoupon._id,
            orderId: result.data._id
          })
        } catch (couponErr) {
          console.warn('优惠券使用失败，但继续支付流程:', couponErr)
        }
      }
      
      // 3. 模拟支付
      util.showLoading('支付中...')
      await new Promise(resolve => setTimeout(resolve, 1500))
      
      console.log('正在完成支付...')
      await util.callFunction('package', {
        action: 'payOrder',
        orderId: result.data._id
      })
      
      console.log('支付成功！')
      
      this.setData({ 
        showConfirm: false,
        selectedCouponId: '',
        selectedCoupon: null
      })
      util.showSuccess('购买成功！')
      
      // 延迟刷新，让用户先看到成功提示
      setTimeout(() => {
        this.loadData()
      }, 1500)
      
    } catch (err) {
      console.error('购买失败:', err)
      util.showError(err.error || err.message || '购买失败，请稍后重试')
    } finally {
      util.hideLoading()
    }
  },

  onPullDownRefresh() {
    this.loadData().then(() => wx.stopPullDownRefresh())
  }
})
