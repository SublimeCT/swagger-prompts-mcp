#!/usr/bin/env node

/**
 * Swagger Prompts CLI - 命令行工具
 * 用于直接从命令行解析 Swagger/OpenAPI 文档
 */

import { writeFileSync } from "node:fs"
import { dirname } from "node:path"
import { fileURLToPath } from "node:url"
import { Command } from "commander"
import { fetchSwagger } from "./utils/fetchSwagger.js"
import { parseSingleApiEndpoint } from "./utils/parseApiEndpoints.js"
import { parseSchema } from "./utils/parseSchema.js"

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const program = new Command()

program.name("swagger-prompts").description("Swagger/OpenAPI 文档解析工具").version("2.0.0")

// 解析 API 接口命令
program
  .command("parse-endpoint")
  .description("解析单个 API 接口")
  .requiredOption("-u, --url <url>", "Swagger/OpenAPI 文档的 URL 地址")
  .requiredOption("-p, --path <path>", "API 接口路径（如：/pet/{petId}）")
  .requiredOption(
    "-m, --method <method>",
    "HTTP 方法（get, post, put, patch, delete, head, options）",
  )
  .option("-o, --output <file>", "输出文件路径（可选，默认输出到控制台）")
  .option("-h, --header <header...>", "自定义请求头（格式：Key=Value）")
  .option("-t, --timeout <ms>", "请求超时时间（毫秒）", "30000")
  .action(async (options) => {
    try {
      // 解析请求头
      const headers: Record<string, string> = {}
      if (options.header) {
        for (const header of options.header) {
          const [key, ...values] = header.split("=")
          if (key && values.length > 0) {
            headers[key] = values.join("=")
          }
        }
      }

      console.log(`📥 正在获取文档: ${options.url}`)

      // 获取 Swagger 文档
      const document = await fetchSwagger(options.url, {
        headers,
        timeout: parseInt(options.timeout, 10),
      })

      console.log(`🔍 正在解析接口: ${options.method.toUpperCase()} ${options.path}`)

      // 解析接口
      const prompt = await parseSingleApiEndpoint(document, options.path, options.method)

      // 输出结果
      if (options.output) {
        writeFileSync(options.output, prompt, "utf-8")
        console.log(`✅ 解析完成！结果已保存到: ${options.output}`)
      } else {
        console.log(`\n${"=".repeat(60)}`)
        console.log(prompt)
        console.log("=".repeat(60))
      }
    } catch (error) {
      console.error(`❌ 错误: ${(error as Error).message}`)
      process.exit(1)
    }
  })

// 解析 Schema 命令
program
  .command("parse-schema")
  .description("解析指定 Schema")
  .requiredOption("-u, --url <url>", "Swagger/OpenAPI 文档的 URL 地址")
  .requiredOption("-s, --schema <name>", "Schema 名称")
  .option("-o, --output <file>", "输出文件路径（可选，默认输出到控制台）")
  .option("-h, --header <header...>", "自定义请求头（格式：Key=Value）")
  .option("-t, --timeout <ms>", "请求超时时间（毫秒）", "30000")
  .action(async (options) => {
    try {
      // 解析请求头
      const headers: Record<string, string> = {}
      if (options.header) {
        for (const header of options.header) {
          const [key, ...values] = header.split("=")
          if (key && values.length > 0) {
            headers[key] = values.join("=")
          }
        }
      }

      console.log(`📥 正在获取文档: ${options.url}`)

      // 获取 Swagger 文档
      const document = await fetchSwagger(options.url, {
        headers,
        timeout: parseInt(options.timeout, 10),
      })

      console.log(`🔍 正在解析 Schema: ${options.schema}`)

      // 解析 Schema
      const result = await parseSchema(document, options.schema)

      // 输出结果
      if (options.output) {
        writeFileSync(options.output, result, "utf-8")
        console.log(`✅ 解析完成！结果已保存到: ${options.output}`)
      } else {
        console.log(`\n${"=".repeat(60)}`)
        console.log(result)
        console.log("=".repeat(60))
      }
    } catch (error) {
      console.error(`❌ 错误: ${(error as Error).message}`)
      process.exit(1)
    }
  })

// 服务器模式命令（MCP）
program
  .command("server")
  .description("启动 MCP 服务器模式")
  .option("-p, --port <port>", "指定端口（HTTP 模式）")
  .action(async (options) => {
    console.log("🚀 启动 MCP 服务器...")
    console.log("提示: MCP 服务器通常使用 stdio 传输，请通过 MCP 客户端配置使用")
    console.log("如需 HTTP 模式，请参考文档手动配置")

    // 这里可以扩展支持 HTTP 模式
    if (options.port) {
      console.log(`HTTP 模式暂未实现，端口: ${options.port}`)
    }
  })

// 示例命令
program
  .command("example")
  .description("显示使用示例")
  .action(() => {
    console.log(`
使用示例：

1. 解析 API 接口:
   swagger-prompts parse-endpoint -u https://petstore.swagger.io/v2/swagger.json -p /pet/{petId} -m get

2. 解析 API 接口（带认证）:
   swagger-prompts parse-endpoint -u https://api.example.com/swagger.json -p /users -m get -h "Authorization=Bearer token"

3. 解析 Schema:
   swagger-prompts parse-schema -u https://petstore.swagger.io/v2/swagger.json -s Pet

4. 保存结果到文件:
   swagger-prompts parse-endpoint -u https://petstore.swagger.io/v2/swagger.json -p /pet -m post -o pet-api.md

5. 自定义超时:
   swagger-prompts parse-endpoint -u https://api.example.com/swagger.json -p /data -m get -t 60000
    `)
  })

program.parse()
