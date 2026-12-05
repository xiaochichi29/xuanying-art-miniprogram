// 配置文件 - 统一管理全局配置
// 上线前请将 USE_MOCK 改为 false
module.exports = {
  // 是否使用模拟数据（开发环境true，生产环境false）
  USE_MOCK: false,

  // 云开发环境ID（请替换为你的云开发环境ID）
  CLOUD_ENV: 'your-cloud-env-id',

  // API超时时间（毫秒）
  API_TIMEOUT: 15000,

  // 日期格式
  DATE_FORMAT: 'YYYY-MM-DD',

  // 分页默认值
  PAGE_SIZE: 20,
}