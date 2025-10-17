#!/usr/bin/env node

/**
 * 演示 parseSchema 功能的使用示例
 */

import { spawn } from "node:child_process"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

console.log("📚 演示 parseSchema 功能\n")

// 启动服务器
const serverProcess = spawn("node", [join(__dirname, "../dist/index.js")], {
  stdio: ["pipe", "pipe", "pipe"],
})

let responseCount = 0

// 要测试的 Schema 列表
const schemasToTest = ["Pet", "User", "Order", "Category"]

function sendRequest(id, method, params) {
  const request = {
    jsonrpc: "2.0",
    id: id,
    method: method,
    params: params,
  }

  serverProcess.stdin.write(`${JSON.stringify(request)}\n`)
}

// 处理响应
serverProcess.stdout.on("data", (data) => {
  const output = data.toString()
  const lines = output.trim().split("\n")

  for (const line of lines) {
    if (line.startsWith("{") && line.endsWith("}")) {
      try {
        const response = JSON.parse(line)

        // 初始化响应
        if (response.id === 0 && response.result) {
          console.log("✅ 服务器已初始化\n")

          // 开始测试第一个 Schema
          setTimeout(() => {
            console.log("🔍 解析 Schema: Pet")
            sendRequest(1, "tools/call", {
              name: "parseSchema",
              arguments: {
                url: "https://petstore.swagger.io/v2/swagger.json",
                schemaName: "Pet",
              },
            })
          }, 500)
        }
        // Schema 解析响应
        else if (response.id > 0) {
          responseCount++

          if (response.error) {
            console.log(`❌ 错误: ${response.error.message}\n`)
          } else if (response.result?.content?.[0]?.text) {
            const text = response.result.content[0].text

            // 提取关键信息
            const lines = text.split("\n")
            const schemaTitle = lines.find((l) => l.includes("Schema:"))
            const typeLine = lines.find((l) => l.includes("**类型：**"))
            const hasProperties = text.includes("properties")

            console.log(`✅ ${schemaTitle}`)
            console.log(`   ${typeLine || ""}`)
            console.log(`   包含属性: ${hasProperties ? "是" : "否"}\n`)

            // 显示部分 JSON Schema（前 10 行）
            const jsonStart = text.indexOf("```json")
            if (jsonStart !== -1) {
              const jsonEnd = text.indexOf("```", jsonStart + 8)
              const jsonContent = text.substring(jsonStart + 8, jsonEnd)
              const jsonLines = jsonContent.split("\n").slice(0, 10)
              console.log("📄 JSON Schema 预览:")
              console.log(jsonLines.join("\n"))
              if (jsonLines.length >= 10) {
                console.log("   ... (省略部分内容)")
              }
              console.log("")
            }
          }

          // 测试下一个 Schema 或结束
          if (responseCount < schemasToTest.length) {
            const nextSchema = schemasToTest[responseCount]
            setTimeout(() => {
              console.log(`🔍 解析 Schema: ${nextSchema}`)
              sendRequest(responseCount + 1, "tools/call", {
                name: "parseSchema",
                arguments: {
                  url: "https://petstore.swagger.io/v2/swagger.json",
                  schemaName: nextSchema,
                },
              })
            }, 1000)
          } else {
            console.log("🎉 演示完成！")
            serverProcess.kill()
          }
        }
      } catch (_e) {
        // 忽略非 JSON
      }
    }
  }
})

// 错误处理
serverProcess.stderr.on("data", (_data) => {
  // 静默处理
})

// 初始化
sendRequest(0, "initialize", {
  protocolVersion: "2024-11-05",
  capabilities: { tools: {} },
  clientInfo: { name: "demo-client", version: "1.0.0" },
})

// 超时处理
setTimeout(() => {
  console.log("\n⏹️ 演示超时")
  serverProcess.kill()
}, 20000)
