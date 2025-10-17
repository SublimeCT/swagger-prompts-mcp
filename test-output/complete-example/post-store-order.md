## POST /store/order

**概要：** 创建订单

**描述：** 创建一个新的宠物订单

**操作ID：** placeOrder

**标签：** store

### 请求体

订单信息

**必需：** 是

#### 内容类型：application/json

- **body**：`object`
  - **id**：`integer`（格式：int64） - *订单的唯一标识符*
  - **petId**（必需）：`integer`（格式：int64） - *订购的宠物 ID*
  - **quantity**（必需）：`integer`（格式：int32） - *订购数量*
  - **shipDate**：`string`（格式：date-time） - *发货日期*
  - **status**：`string`
  - *枚举值：* placed, approved, delivered
  - *默认值：* "placed" - *订单状态*
  - **complete**：`boolean`
  - *默认值：* false - *订单是否已完成*
**示例：**
```json
{
  "petId": 1,
  "quantity": 1,
  "shipDate": "2024-01-20T10:30:00Z",
  "status": "placed",
  "complete": false
}
```

### 响应

#### 200 - 订单创建成功

**内容类型：**application/json

- **response**：`object`
  - **id**：`integer`（格式：int64） - *订单的唯一标识符*
  - **petId**（必需）：`integer`（格式：int64） - *订购的宠物 ID*
  - **quantity**（必需）：`integer`（格式：int32） - *订购数量*
  - **shipDate**：`string`（格式：date-time） - *发货日期*
  - **status**：`string`
  - *枚举值：* placed, approved, delivered
  - *默认值：* "placed" - *订单状态*
  - **complete**：`boolean`
  - *默认值：* false - *订单是否已完成*
