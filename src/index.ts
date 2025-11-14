#!/usr/bin/env node

/**
 * Swagger Prompts MCP Server
 * 专用于解析单个 Swagger/OpenAPI 接口，生成 JSON Schema 格式的中文提示词
 * 使用 stdio 传输方式
 */

import { FastMCP } from "fastmcp"
import { z } from "zod"
import { fetchSwagger } from "./utils/fetchSwagger.js"
import { parseSingleApiEndpoint } from "./utils/parseApiEndpoints.js"
import { parseSchema } from "./utils/parseSchema.js"
import { downloadSwaggerJson, generateDefaultFileName } from "./utils/downloadSwagger.js"

// 创建 FastMCP 服务器
const server = new FastMCP({
  name: "swagger-prompts-mcp",
  version: "2.0.0",
  instructions: `
Swagger Prompts MCP 是一个专业的 Swagger/OpenAPI 接口解析工具。

## 功能

提供三个主要工具：

1. **parseApiEndpoint** - 解析单个 API 接口
   - 输入 Swagger/OpenAPI 文档的 URL 地址
   - 指定要解析的接口路径和方法
   - 返回该接口的完整 JSON Schema 格式中文提示词

2. **parseSchema** - 递归解析指定 Schema
   - 输入 Swagger/OpenAPI 文档的 URL 地址
   - 指定要解析的 Schema 名称
   - 返回完整的 JSON Schema 结构

3. **downloadSwaggerJson** - 下载 Swagger JSON 到本地
   - 输入 Swagger/OpenAPI 文档的 URL 地址
   - 支持用户名和密码认证（Basic Authentication）
   - 指定保存路径，支持相对路径和绝对路径
   - 自动创建目录结构

## 使用方式

直接调用相应工具，传入文档 URL 和所需参数即可。

## 输出格式

- 请求参数：完整的 JSON Schema 格式
- 响应数据：完整的 JSON Schema 格式
- Schema 结构：完整的 JSON Schema 格式
- 所有 $ref 引用都被完全解析
- 清晰的中文说明
- 输出为文本内容，适合直接提供给 AI 模型
`.trim(),
})

// 工具：解析 API 接口
server.addTool({
  name: "parseApiEndpoint",
  description: "解析 Swagger/OpenAPI 文档中的单个接口，生成 JSON Schema 格式的中文提示词",
  parameters: z.object({
    url: z.string().url().describe("Swagger/OpenAPI 文档的 URL 地址"),
    path: z.string().describe("API 接口路径（如：/pet/{petId}）"),
    method: z
      .enum(["get", "post", "put", "patch", "delete", "head", "options"])
      .describe("HTTP 方法（小写）"),
    headers: z.record(z.string()).optional().describe("可选的请求头（如需要认证时）"),
    timeout: z.number().optional().default(30000).describe("请求超时时间（毫秒，默认 30000）"),
  }),
  annotations: {
    title: "解析 API 接口",
    openWorldHint: true,
    readOnlyHint: true,
  },
  execute: async (args, { log }) => {
    try {
      log.info(`正在获取文档: ${args.url}`)
      log.info(`解析接口: ${args.method.toUpperCase()} ${args.path}`)

      // 1. 获取 Swagger 文档
      const document = await fetchSwagger(args.url, {
        headers: args.headers,
        timeout: args.timeout,
      })

      log.info("文档获取成功，开始解析接口...")

      // 2. 解析指定接口
      const prompt = await parseSingleApiEndpoint(document, args.path, args.method)

      log.info(`接口解析完成: ${args.method.toUpperCase()} ${args.path}`)

      // 3. 返回提示词
      return {
        content: [
          {
            type: "text",
            text: prompt,
          },
        ],
      }
    } catch (error) {
      const errorMessage = (error as Error).message
      log.error(`解析失败: ${errorMessage}`)

      // 提供有用的错误信息
      let helpfulMessage = "解析失败："

      if (errorMessage.includes("不存在")) {
        helpfulMessage += `接口 ${args.method.toUpperCase()} ${args.path} 在文档中不存在。`
        helpfulMessage += "\n\n提示：请检查路径和方法是否正确。"
      } else if (errorMessage.includes("网络") || errorMessage.includes("fetch")) {
        helpfulMessage += "无法获取文档，请检查 URL 是否正确且可访问。"
      } else if (errorMessage.includes("JSON")) {
        helpfulMessage += "文档格式不正确，请确保是有效的 Swagger/OpenAPI JSON 文档。"
      } else {
        helpfulMessage += errorMessage
      }

      throw new Error(helpfulMessage)
    }
  },
})

// 工具：解析 Schema
server.addTool({
  name: "parseSchema",
  description: "递归解析 Swagger/OpenAPI 文档中的指定 Schema，生成完整的 JSON Schema 结构",
  parameters: z.object({
    url: z.string().url().describe("Swagger/OpenAPI 文档的 URL 地址"),
    schemaName: z.string().describe("要解析的 Schema 名称"),
    headers: z.record(z.string()).optional().describe("可选的请求头（如需要认证时）"),
    timeout: z.number().optional().default(30000).describe("请求超时时间（毫秒，默认 30000）"),
  }),
  annotations: {
    title: "解析 Schema",
    openWorldHint: true,
    readOnlyHint: true,
  },
  execute: async (args, { log }) => {
    try {
      log.info(`正在获取文档: ${args.url}`)
      log.info(`解析 Schema: ${args.schemaName}`)

      // 1. 获取 Swagger 文档
      const document = await fetchSwagger(args.url, {
        headers: args.headers,
        timeout: args.timeout,
      })

      log.info("文档获取成功，开始解析 Schema...")

      // 2. 解析指定 Schema
      const result = await parseSchema(document, args.schemaName)

      log.info(`Schema 解析完成: ${args.schemaName}`)

      // 3. 返回结果
      return {
        content: [
          {
            type: "text",
            text: result,
          },
        ],
      }
    } catch (error) {
      const errorMessage = (error as Error).message
      log.error(`解析失败: ${errorMessage}`)

      // 提供有用的错误信息
      let helpfulMessage = "解析失败："

      if (errorMessage.includes("不存在")) {
        helpfulMessage += `Schema "${args.schemaName}" 在文档中不存在。`
        helpfulMessage += "\n\n提示：请检查 Schema 名称是否正确。"
      } else if (errorMessage.includes("网络") || errorMessage.includes("fetch")) {
        helpfulMessage += "无法获取文档，请检查 URL 是否正确且可访问。"
      } else if (errorMessage.includes("JSON")) {
        helpfulMessage += "文档格式不正确，请确保是有效的 Swagger/OpenAPI JSON 文档。"
      } else if (errorMessage.includes("未找到 schemas")) {
        helpfulMessage += "文档中未找到 schemas 或 definitions 定义。"
      } else {
        helpfulMessage += errorMessage
      }

      throw new Error(helpfulMessage)
    }
  },
})

// 工具：下载 Swagger JSON
server.addTool({
  name: "downloadSwaggerJson",
  description: "下载 Swagger/OpenAPI JSON 文档到本地文件，支持用户名密码认证",
  parameters: z.object({
    url: z.string().url().describe("Swagger/OpenAPI 文档的 URL 地址"),
    savePath: z.string().optional().describe("保存文件的路径（可选，不提供则自动生成文件名）"),
    username: z.string().optional().describe("用于认证的用户名（可选）"),
    password: z.string().optional().describe("用于认证的密码（可选）"),
    headers: z.record(z.string()).optional().describe("额外的请求头（可选）"),
    timeout: z.number().optional().default(30000).describe("请求超时时间（毫秒，默认 30000）"),
  }),
  annotations: {
    title: "下载 Swagger JSON",
    openWorldHint: true,
    readOnlyHint: false,
  },
  execute: async (args, { log }) => {
    try {
      // 如果没有提供保存路径，自动生成一个
      const finalSavePath = args.savePath || generateDefaultFileName(args.url)

      log.info(`开始下载 Swagger 文档: ${args.url}`)
      log.info(`保存路径: ${finalSavePath}`)

      if (args.username && args.password) {
        log.info("使用基本认证进行下载")
      }

      // 下载 Swagger JSON
      const result = await downloadSwaggerJson(args.url, finalSavePath, {
        username: args.username,
        password: args.password,
        headers: args.headers,
        timeout: args.timeout,
      })

      log.info(`下载完成: ${result.filePath}`)
      log.info(`文件大小: ${result.size} 字节`)

      // 返回成功信息
      return {
        content: [
          {
            type: "text",
            text: `Swagger JSON 下载成功！

文件路径: ${result.filePath}
文件大小: ${result.size} 字节
下载时间: ${new Date().toLocaleString('zh-CN')}

${args.username && args.password ? '注意：使用了基本认证进行下载' : ''}`,
          },
        ],
      }
    } catch (error) {
      const errorMessage = (error as Error).message
      log.error(`下载失败: ${errorMessage}`)

      // 提供有用的错误信息
      let helpfulMessage = "下载失败："

      if (errorMessage.includes("网络") || errorMessage.includes("fetch")) {
        helpfulMessage += "无法连接到 URL，请检查网络连接和 URL 是否正确。"
      } else if (errorMessage.includes("401") || errorMessage.includes("Unauthorized")) {
        helpfulMessage += "认证失败，请检查用户名和密码是否正确。"
      } else if (errorMessage.includes("403") || errorMessage.includes("Forbidden")) {
        helpfulMessage += "访问被禁止，请检查权限设置。"
      } else if (errorMessage.includes("404") || errorMessage.includes("Not Found")) {
        helpfulMessage += "文档不存在，请检查 URL 是否正确。"
      } else if (errorMessage.includes("权限")) {
        helpfulMessage += "文件保存失败，请检查保存路径的写入权限。"
      } else if (errorMessage.includes("JSON")) {
        helpfulMessage += "文档格式不正确，请确保是有效的 Swagger/OpenAPI JSON 文档。"
      } else {
        helpfulMessage += errorMessage
      }

      helpfulMessage += "\n\n提示："
      helpfulMessage += "\n- 确保网络连接正常"
      helpfulMessage += "\n- 检查 URL 格式是否正确"
      if (args.username && args.password) {
        helpfulMessage += "\n- 验证用户名和密码是否正确"
      }
      helpfulMessage += "\n- 确保保存路径有写入权限"

      throw new Error(helpfulMessage)
    }
  },
})

// 启动服务器
server.start({
  transportType: "stdio",
})
