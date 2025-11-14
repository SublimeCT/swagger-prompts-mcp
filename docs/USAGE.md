# Swagger Prompts MCP 使用指南

## 功能概览

Swagger Prompts MCP 是一个基于 FastMCP 框架构建的专业 Swagger/OpenAPI 解析工具，提供以下功能：

### 1. parseApiEndpoint - 解析 API 接口

解析单个 API 接口，生成详细的中文文档。

**参数：**
- `url`: Swagger/OpenAPI 文档 URL
- `path`: API 接口路径（如 `/pet/{petId}`）
- `method`: HTTP 方法（get, post, put, delete 等）
- `headers`: 可选的请求头
- `timeout`: 超时时间（默认 30 秒）

**输出：**
- 接口概要和描述
- 请求参数的 JSON Schema
- 响应数据的 JSON Schema
- 完整的中文说明

### 2. parseSchema - 解析 Schema

递归解析指定的 Schema，生成完整的 JSON Schema 结构。

**参数：**
- `url`: Swagger/OpenAPI 文档 URL
- `schemaName`: Schema 名称（如 `Pet`, `User`）
- `headers`: 可选的请求头
- `timeout`: 超时时间（默认 30 秒）

**输出：**
- Schema 标题和描述
- 完整的 JSON Schema 结构
- 属性说明（如果是对象类型）
- 数组元素说明（如果是数组类型）

### 3. downloadSwaggerJson - 下载 Swagger JSON

下载 Swagger/OpenAPI 文档到本地文件，支持基本认证。

**参数：**
- `url`: Swagger/OpenAPI 文档 URL
- `savePath`: 保存文件路径（可选，不提供则自动生成）
- `username`: 认证用户名（可选）
- `password`: 认证密码（可选）
- `headers`: 额外的请求头（可选）
- `timeout`: 超时时间（默认 30 秒）

**输出：**
- 下载成功信息
- 文件保存路径
- 文件大小
- 下载时间

## 使用示例

### 在 Claude Code 中使用

#### 解析 API 接口

```
解析 https://petstore.swagger.io/v2/swagger.json 中的 GET /pet/{petId} 接口
```

#### 解析 Schema

```
解析 https://petstore.swagger.io/v2/swagger.json 中的 Pet Schema
```

#### 下载 Swagger JSON

```
下载 https://petstore.swagger.io/v2/swagger.json 到本地文件 ./api-docs.json
```

#### 带认证下载

```
使用用户名 admin 和密码 secret123 下载 https://api.example.com/docs/swagger.json
保存到 ./private-api.json
```

### MCP 工具调用格式

#### 解析 API 接口

```json
{
  "name": "parseApiEndpoint",
  "arguments": {
    "url": "https://petstore.swagger.io/v2/swagger.json",
    "path": "/pet/{petId}",
    "method": "get"
  }
}
```

#### 解析 Schema

```json
{
  "name": "parseSchema",
  "arguments": {
    "url": "https://petstore.swagger.io/v2/swagger.json",
    "schemaName": "Pet"
  }
}
```

#### 下载 Swagger JSON

```json
{
  "name": "downloadSwaggerJson",
  "arguments": {
    "url": "https://petstore.swagger.io/v2/swagger.json",
    "savePath": "./api-docs.json"
  }
}
```

#### 带认证下载

```json
{
  "name": "downloadSwaggerJson",
  "arguments": {
    "url": "https://api.example.com/docs/swagger.json",
    "username": "admin",
    "password": "secret123",
    "savePath": "./private-api.json"
  }
}
```

### 带 Token 认证

```
使用 Authorization 头解析 https://api.example.com/docs/swagger.json 的 GET /users 接口
Authorization: Bearer your-token-here
```

## 支持的文档格式

- **Swagger 2.0**: 完全支持
- **OpenAPI 3.0**: 完全支持
- **自动识别**: 自动识别文档版本

## 特性

- ✅ 递归解析所有 $ref 引用
- ✅ 支持循环引用
- ✅ 完整的中文输出
- ✅ 友好的错误提示
- ✅ 支持 Token 认证（Bearer Token）
- ✅ 支持基本认证（用户名/密码）
- ✅ 本地文件下载功能
- ✅ 自动生成文件名
- ✅ 自动创建目录结构
- ✅ 超时控制

## 故障排除

### 常见错误及解决方案

1. **"接口 XXX 在文档中不存在"**
   - 检查路径是否正确
   - 确认 HTTP 方法是否匹配

2. **"Schema XXX 不存在"**
   - 查看 components.schemas 或 definitions 中的可用 Schema
   - 确认 Schema 名称拼写正确

3. **"无法获取文档"**
   - 检查 URL 是否可访问
   - 确认返回的是有效的 JSON 文档

4. **"文档格式不正确"**
   - 确保是 Swagger/OpenAPI 文档
   - 检查 JSON 格式是否有效

## 开发和测试

### 运行测试

```bash
# 运行完整测试套件
node test/test.mjs

# 运行 Schema 解析演示
node examples/test-parse-schema.mjs
```

### 构建项目

```bash
pnpm build
```

### 开发模式

```bash
pnpm dev
```

## 版本信息

- 当前版本: 2.0.0
- 支持 TypeScript: ✓
- 支持 Node.js 16+: ✓