## GET /pets

**概要：** 列出所有宠物

**描述：** 获取所有宠物的列表，支持分页和过滤

**操作ID：** listPets

**标签：** pet

### 请求参数

#### 查询参数：

- **limit** - integer
  - *默认值：* 20
  - *描述：* 每页返回的最大宠物数量
- **status** - array
  - *描述：* 按状态过滤宠物
  - *展开：* true
- **tag** - string
  - *描述：* 按标签过滤宠物

### 响应

#### 200 - 成功返回宠物列表

**内容类型：**application/json

- **response**：`array`
  - 数组项：
    - **items**：`object`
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
**示例 - example1：**
宠物列表示例
```json
[
  {
    "id": 1,
    "name": "小白",
    "category": {
      "id": 1,
      "name": "狗"
    },
    "photoUrls": [
      "https://example.com/photo1.jpg"
    ],
    "tags": [
      {
        "id": 1,
        "name": "可爱"
      }
    ],
    "status": "available"
  }
]
```

