# 数据库设计说明

## 集合列表

### 1. users - 用户表
存储系统用户信息，包含家长、老师、管理员三种角色。

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | string | 自动生成的ID |
| openid | string | 微信openid，唯一标识 |
| role | string | 角色：parent/teacher/admin |
| name | string | 用户姓名 |
| phone | string | 手机号 |
| avatar | string | 头像URL |
| createTime | date | 创建时间 |
| updateTime | date | 更新时间 |

**索引建议**：
- openid: 唯一索引

---

### 2. students - 学员表
存储学员基本信息。

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | string | 自动生成的ID |
| name | string | 学员姓名 |
| gender | string | 性别：male/female |
| birthday | string | 出生日期 |
| phone | string | 家长手机号 |
| parentOpenid | string | 家长微信openid |
| subject | string | 所学科目：舞蹈/美术/书法等 |
| classId | string | 所属班级ID |
| className | string | 班级名称（冗余） |
| status | string | 状态：active/inactive |
| remark | string | 备注 |
| createTime | date | 创建时间 |
| updateTime | date | 更新时间 |

**索引建议**：
- parentOpenid: 普通索引
- classId: 普通索引

---

### 3. courseCards - 课时卡表
存储学员的课时卡信息。

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | string | 自动生成的ID |
| studentId | string | 学员ID |
| studentName | string | 学员姓名（冗余） |
| cardName | string | 卡名称，如"舞蹈48课时卡" |
| cardType | string | 卡类型：times(次卡)/period(期卡)/year(年卡) |
| totalHours | number | 总课时数 |
| usedHours | number | 已用课时数 |
| remainingHours | number | 剩余课时数 |
| expireDate | string | 有效期截止日期 |
| price | number | 售价（元） |
| status | string | 状态：active/expired/frozen/deleted |
| remark | string | 备注 |
| createTime | date | 创建时间 |
| updateTime | date | 更新时间 |

**索引建议**：
- studentId: 普通索引
- status: 普通索引

---

### 4. cardRecords - 课时卡变动记录表
记录课时卡的每一次变动（充值、消课等）。

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | string | 自动生成的ID |
| cardId | string | 课时卡ID |
| studentId | string | 学员ID |
| type | string | 类型：recharge(充值)/consume(消费)/refund(退款) |
| hours | number | 变动课时数 |
| beforeHours | number | 变动前剩余课时 |
| afterHours | number | 变动后剩余课时 |
| scheduleId | string | 关联课程ID（消课时） |
| remark | string | 备注说明 |
| operator | string | 操作人 |
| createTime | date | 创建时间 |

**索引建议**：
- cardId: 普通索引
- studentId: 普通索引
- type: 普通索引

---

### 5. checkinRecords - 消课/考勤记录表
记录每一次点名消课的详情。

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | string | 自动生成的ID |
| scheduleId | string | 课程排课ID |
| studentId | string | 学员ID |
| studentName | string | 学员姓名 |
| courseName | string | 课程名称 |
| classId | string | 班级ID |
| className | string | 班级名称 |
| teacherId | string | 老师ID |
| teacherName | string | 老师姓名 |
| classroom | string | 教室 |
| date | string | 上课日期（YYYY-MM-DD） |
| startTime | string | 开始时间（HH:mm） |
| endTime | string | 结束时间（HH:mm） |
| hours | number | 扣减课时数 |
| status | string | 状态：checked(已到)/absent(缺勤) |
| operatorOpenid | string | 操作人openid |
| createTime | date | 创建时间 |

**索引建议**：
- scheduleId: 普通索引
- studentId: 普通索引
- date: 普通索引
- teacherId: 普通索引

---

### 6. classes - 班级表
存储班级信息。

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | string | 自动生成的ID |
| name | string | 班级名称 |
| subject | string | 科目：舞蹈/美术/书法等 |
| level | string | 级别：启蒙/初级/中级/高级 |
| teacherId | string | 主课老师ID |
| teacherName | string | 老师姓名（冗余） |
| studentCount | number | 学员人数 |
| maxStudents | number | 最大学员数 |
| classroom | string | 默认教室 |
| status | string | 状态：active/inactive |
| remark | string | 备注 |
| createTime | date | 创建时间 |
| updateTime | date | 更新时间 |

**索引建议**：
- teacherId: 普通索引
- subject: 普通索引

---

### 7. schedules - 课表/排课表
存储每一次具体的课程安排。

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | string | 自动生成的ID |
| classId | string | 班级ID |
| className | string | 班级名称（冗余） |
| courseName | string | 课程名称 |
| teacherId | string | 老师ID |
| teacherName | string | 老师姓名（冗余） |
| classroom | string | 教室 |
| date | string | 上课日期（YYYY-MM-DD） |
| startTime | string | 开始时间（HH:mm） |
| endTime | string | 结束时间（HH:mm） |
| studentCount | number | 学员人数 |
| checkinStatus | string | 点名状态：pending/completed |
| checkedCount | number | 已到人数 |
| absentCount | number | 缺勤人数 |
| status | string | 状态：active/cancelled/deleted |
| remark | string | 备注 |
| createTime | date | 创建时间 |
| updateTime | date | 更新时间 |

**索引建议**：
- classId: 普通索引
- teacherId: 普通索引
- date: 普通索引
- status: 普通索引

---

### 8. teachers - 老师表
存储老师信息。

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | string | 自动生成的ID |
| name | string | 老师姓名 |
| phone | string | 手机号 |
| openid | string | 微信openid |
| subject | string | 教授科目 |
| avatar | string | 头像URL |
| status | string | 状态：active/inactive |
| remark | string | 备注 |
| createTime | date | 创建时间 |
| updateTime | date | 更新时间 |

**索引建议**：
- openid: 唯一索引
- subject: 普通索引

---

## 安全规则配置

在微信云开发控制台中，建议为每个集合设置以下安全规则：

### users 集合
```json
{
  "read": "auth.openid == doc.openid || getUserInfo().role == 'admin'",
  "write": "getUserInfo().role == 'admin'"
}
```

### students 集合
```json
{
  "read": "auth.openid == doc.parentOpenid || getUserInfo().role in ['teacher', 'admin']",
  "write": "getUserInfo().role == 'admin'"
}
```

### courseCards 集合
```json
{
  "read": "auth.openid == resource.data.studentId || getUserInfo().role in ['teacher', 'admin']",
  "write": "getUserInfo().role == 'admin'"
}
```

### checkinRecords 集合
```json
{
  "read": "auth.openid == resource.data.studentId || getUserInfo().role in ['teacher', 'admin']",
  "write": "getUserInfo().role in ['teacher', 'admin']"
}
```

### schedules 集合
```json
{
  "read": true,
  "write": "getUserInfo().role == 'admin'"
}
```

### teachers 集合
```json
{
  "read": true,
  "write": "getUserInfo().role == 'admin'"
}
```

### classes 集合
```json
{
  "read": true,
  "write": "getUserInfo().role == 'admin'"
}
```

> **注意**：以上安全规则为建议配置，实际使用时请根据业务需求调整。
> 前端所有数据操作都应通过云函数进行，不直接在前端操作数据库，以确保数据安全。

---

## 初始化数据示例

### 创建管理员账号
1. 先用管理员微信扫码登录小程序，系统会自动创建一条 parent 角色的 users 记录
2. 在云开发控制台的数据库中，找到该记录，将 role 字段改为 `admin`
3. 重新登录小程序，即可获得管理员权限

### 创建老师账号
1. 老师用微信扫码登录小程序
2. 管理员在后台将其 role 改为 `teacher`
3. 在 teachers 集合中添加老师信息，绑定 openid

### 添加学员和班级
1. 管理员在后台创建班级
2. 添加学员信息，关联到对应班级
3. 为学员办理课时卡
