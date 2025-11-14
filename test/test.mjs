#!/usr/bin/env node

/**
 * 测试 Swagger Prompts MCP 服务器的所有功能
 * 包括 parseApiEndpoint 和 parseSchema 工具
 */

import { spawn } from "node:child_process"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// 启动 MCP 服务器
const serverProcess = spawn("node", [join(__dirname, "../dist/index.js")], {
  stdio: ["pipe", "pipe", "pipe"],
})

let testCount = 0
let passed = 0
let currentTest = 0

const tests = [
  {
    name: "服务器初始化",
    id: "init",
    skipTest: true,
  },
  {
    name: "解析 GET 接口 - /pet/{petId}",
    id: 1,
    request: {
      name: "parseApiEndpoint",
      arguments: {
        url: "https://petstore.swagger.io/v2/swagger.json",
        path: "/pet/{petId}",
        method: "get",
      },
    },
    validate: (result) => {
      const text = result?.content?.[0]?.text || ""
      return (
        text.includes("GET /v2/pet/{petId}") &&
        text.includes("JSON Schema") &&
        text.includes("请求参数") &&
        text.includes("响应")
      )
    },
  },
  {
    name: "解析 POST 接口 - /pet",
    id: 2,
    request: {
      name: "parseApiEndpoint",
      arguments: {
        url: "https://petstore.swagger.io/v2/swagger.json",
        path: "/pet",
        method: "post",
      },
    },
    validate: (result) => {
      const text = result?.content?.[0]?.text || ""
      return (
        text.includes("POST /v2/pet") &&
        text.includes("请求参数") &&
        text.includes("Pet object that needs to be added")
      )
    },
  },
  {
    name: "解析 Schema - Pet",
    id: 3,
    request: {
      name: "parseSchema",
      arguments: {
        url: "https://petstore.swagger.io/v2/swagger.json",
        schemaName: "Pet",
      },
    },
    validate: (result) => {
      const text = result?.content?.[0]?.text || ""
      return (
        text.includes("Schema: Pet") &&
        text.includes("完整 JSON Schema") &&
        text.includes("properties") &&
        text.includes("id") &&
        text.includes("name")
      )
    },
  },
  {
    name: "解析 Schema - Order",
    id: 4,
    request: {
      name: "parseSchema",
      arguments: {
        url: "https://petstore.swagger.io/v2/swagger.json",
        schemaName: "Order",
      },
    },
    validate: (result) => {
      const text = result?.content?.[0]?.text || ""
      return (
        text.includes("Schema: Order") &&
        text.includes("完整 JSON Schema") &&
        text.includes("petId") &&
        text.includes("quantity")
      )
    },
  },
  {
    name: "错误处理 - 不存在的接口",
    id: 5,
    request: {
      name: "parseApiEndpoint",
      arguments: {
        url: "https://petstore.swagger.io/v2/swagger.json",
        path: "/invalid/path",
        method: "get",
      },
    },
    validate: (result, error) => {
      const msg = error?.message || result?.content?.[0]?.text || ""
      return msg.includes("不存在") || msg.includes("invalid/path")
    },
    expectError: true,
  },
  {
    name: "错误处理 - 不存在的 Schema",
    id: 6,
    request: {
      name: "parseSchema",
      arguments: {
        url: "https://petstore.swagger.io/v2/swagger.json",
        schemaName: "NonExistentSchema",
      },
    },
    validate: (result, error) => {
      const msg = error?.message || result?.content?.[0]?.text || ""
      return msg.includes("不存在") || msg.includes("NonExistentSchema")
    },
    expectError: true,
  },
  {
    name: "解析带认证的请求（模拟）",
    id: 7,
    request: {
      name: "parseApiEndpoint",
      arguments: {
        url: "https://petstore.swagger.io/v2/swagger.json",
        path: "/pet/{petId}",
        method: "get",
        headers: {
          Authorization: "Bearer test-token",
        },
      },
    },
    validate: (result) => {
      const text = result?.content?.[0]?.text || ""
      return text.includes("GET /v2/pet/{petId}")
    },
  },
  {
    name: "下载 Swagger JSON - 默认路径",
    id: 8,
    request: {
      name: "downloadSwaggerJson",
      arguments: {
        url: "https://petstore.swagger.io/v2/swagger.json",
      },
    },
    validate: (result) => {
      const text = result?.content?.[0]?.text || ""
      return (
        text.includes("Swagger JSON 下载成功") &&
        text.includes("文件路径:") &&
        text.includes("文件大小:")
      )
    },
  },
  {
    name: "下载 Swagger JSON - 自定义路径",
    id: 9,
    request: {
      name: "downloadSwaggerJson",
      arguments: {
        url: "https://petstore.swagger.io/v2/swagger.json",
        savePath: "./test-data/custom-download.json",
      },
    },
    validate: (result) => {
      const text = result?.content?.[0]?.text || ""
      return (
        text.includes("Swagger JSON 下载成功") &&
        text.includes("custom-download.json")
      )
    },
  },
  {
    name: "下载 Swagger JSON - 带认证信息",
    id: 10,
    request: {
      name: "downloadSwaggerJson",
      arguments: {
        url: "https://petstore.swagger.io/v2/swagger.json",
        username: "testuser",
        password: "testpass",
        savePath: "./test-data/auth-download.json",
      },
    },
    validate: (result) => {
      const text = result?.content?.[0]?.text || ""
      return (
        text.includes("Swagger JSON 下载成功") &&
        text.includes("使用了基本认证进行下载")
      )
    },
  },
]

function sendRequest(id, method, params) {
  const request = {
    jsonrpc: "2.0",
    id: id,
    method: method,
    params: params,
  }

  console.log(`📤 发送请求: ${method} (ID: ${id})`)
  serverProcess.stdin.write(`${JSON.stringify(request)}\n`)
}

function runNextTest() {
  currentTest++

  if (currentTest >= tests.length) {
    // 所有测试完成
    console.log("\n📊 测试结果汇总：")
    console.log(`✅ 通过: ${passed}/${testCount}`)
    console.log(`❌ 失败: ${testCount - passed}/${testCount}`)

    if (passed === testCount) {
      console.log("\n🎉 所有测试通过！项目运行正常。")
    } else {
      console.log("\n⚠️ 部分测试失败，请检查上述错误信息。")
    }

    serverProcess.kill()
    process.exit(passed === testCount ? 0 : 1)
    return
  }

  const test = tests[currentTest]
  if (test.skipTest) {
    runNextTest()
    return
  }

  console.log(`\n🧪 运行测试 ${currentTest}: ${test.name}`)

  setTimeout(() => {
    sendRequest(test.id, "tools/call", test.request)
  }, 500)
}

// 处理服务器响应
serverProcess.stdout.on("data", (data) => {
  const output = data.toString()
  const lines = output.trim().split("\n")

  for (const line of lines) {
    if (line.startsWith("{") && line.endsWith("}")) {
      try {
        const response = JSON.parse(line)

        // 处理初始化响应
        if (response.id === "init" && response.result) {
          console.log("✅ 服务器初始化成功")
          console.log(`📋 准备运行 ${tests.length - 1} 个测试用例\n`)
          runNextTest()
        }
        // 处理测试响应
        else if (response.id > 0) {
          const test = tests.find((t) => t.id === response.id)
          if (!test) return

          testCount++

          if (response.error) {
            if (test.expectError && test.validate(null, response.error)) {
              console.log(`✅ 测试 ${currentTest} 通过: 正确处理了错误`)
              passed++
            } else {
              console.log(`❌ 测试 ${currentTest} 失败:`, response.error.message)
            }
          } else if (response.result) {
            // 检查是否是错误响应（通过 content 字段）
            const content = response.result?.content?.[0]?.text || ""
            if (content.startsWith("Error:")) {
              if (test.expectError && test.validate(null, { message: content })) {
                console.log(`✅ 测试 ${currentTest} 通过: 正确处理了错误`)
                passed++
              } else {
                console.log(`❌ 测试 ${currentTest} 失败: ${content}`)
              }
            } else if (test.validate(response.result)) {
              console.log(`✅ 测试 ${currentTest} 通过: ${test.name}`)
              passed++
            } else {
              console.log(`❌ 测试 ${currentTest} 失败: 验证条件未满足`)
              if (process.env.DEBUG) {
                console.log("响应内容:", JSON.stringify(response.result, null, 2))
              }
            }
          }

          runNextTest()
        }
      } catch (_e) {
        // 忽略非 JSON 行
      }
    }
  }
})

// 处理错误输出
serverProcess.stderr.on("data", (data) => {
  if (process.env.DEBUG) {
    console.error("服务器错误:", data.toString())
  }
})

// 处理服务器退出
serverProcess.on("close", (code) => {
  if (code !== 0 && code !== null) {
    console.log(`\n❌ 服务器异常退出，代码: ${code}`)
    process.exit(1)
  }
})

// 启动测试
console.log("🚀 开始测试 Swagger Prompts MCP 服务器...\n")

// 初始化服务器
sendRequest("init", "initialize", {
  protocolVersion: "2024-11-05",
  capabilities: { tools: {} },
  clientInfo: { name: "test-client", version: "1.0.0" },
})

// 30秒超时
setTimeout(() => {
  console.log("\n⏹️ 测试超时（30秒）")
  console.log(`已运行: ${passed}/${testCount} 个测试`)
  serverProcess.kill()
  process.exit(1)
}, 30000)
