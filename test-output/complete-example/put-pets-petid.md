## PUT /pets/{petId}

**概要：** 更新宠物信息

**描述：** 更新现有宠物的信息

**操作ID：** updatePet

**标签：** pet

### 请求参数

#### 路径参数：

- **petId**（必需） - integer (int64)
  - *描述：* 宠物的唯一标识符

### 请求体

更新的宠物信息

**必需：** 是

#### 内容类型：application/json

- **body**：`object`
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
### 响应

#### 200 - 宠物信息更新成功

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
#### 404 - 未找到指定的宠物

