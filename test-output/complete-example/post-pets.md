## POST /pets

**概要：** 创建新宠物

**描述：** 添加一个新的宠物到商店

**操作ID：** createPet

**标签：** pet

### 请求体

要创建的宠物信息

**必需：** 是

#### 内容类型：application/json

- **body**：`object`
  - **name**（必需）：`string` - *宠物名称*
  - **category**：`object`
    - **id**：`integer`（格式：int64） - *分类的唯一标识符*
    - **name**：`string` - *分类名称*
  - **photoUrls**（必需）：`array` - *宠物照片 URL 列表*
    - 数组项：
      - **items**：`string`（格式：uri）
  - **tags**：`array` - *宠物标签列表*
    - 数组项：
      - **items**：`object`
        - **id**：`integer`（格式：int64） - *标签的唯一标识符*
        - **name**：`string` - *标签名称*
  - **status**：`string`
  - *枚举值：* available, pending, sold
  - *默认值：* "available" - *宠物状态*
**示例：**
```json
{
  "name": "小黑",
  "category": {
    "id": 2,
    "name": "猫"
  },
  "photoUrls": [
    "https://example.com/cat.jpg"
  ],
  "tags": [
    {
      "id": 2,
      "name": "温顺"
    }
  ],
  "status": "available"
}
```

### 响应

#### 201 - 宠物创建成功

**内容类型：**application/json

- **response**：`object`
  - **id**：`integer`（格式：int64） - *宠物的唯一标识符*
  - **name**（必需）：`string` - *宠物名称*
  - **category**：`object`
    - **id**：`integer`（格式：int64） - *分类的唯一标识符*
    - **name**：`string` - *分类名称*
  - **photoUrls**（必需）：`array` - *宠物照片 URL 列表*
    - 数组项：
      - **items**：`string`（格式：uri）
  - **tags**：`array` - *宠物标签列表*
    - 数组项：
      - **items**：`object`
        - **id**：`integer`（格式：int64） - *标签的唯一标识符*
        - **name**：`string` - *标签名称*
  - **status**：`string`
  - *枚举值：* available, pending, sold - *宠物状态*
#### 400 - 无效的输入数据

