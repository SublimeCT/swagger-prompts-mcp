#!/usr/bin/env node

/**
 * 测试 CLI 工具功能
 */

import { spawn } from "node:child_process"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const cliPath = join(__dirname, "../dist/cli.js")

async function runCLI(args) {
  return new Promise((resolve, reject) => {
    const process = spawn("node", [cliPath, ...args], {
      stdio: ["pipe", "pipe", "pipe"],
    })

    let stdout = ""
    let stderr = ""

    process.stdout.on("data", (data) => {
      stdout += data.toString()
    })

    process.stderr.on("data", (data) => {
      stderr += data.toString()
    })

    process.on("close", (code) => {
      resolve({ code, stdout, stderr })
    })

    process.on("error", reject)
  })
}

async function testCLI() {
  console.log("🧪 测试 CLI 工具功能...\n")

  let passed = 0
  let total = 0

  // 测试 1: 帮助命令
  total++
  console.log("测试 1: 帮助命令")
  try {
    const result = await runCLI(["--help"])
    if (result.stdout.includes("Swagger/OpenAPI 文档解析工具")) {
      console.log("✅ 通过\n")
      passed++
    } else {
      console.log("❌ 失败: 帮助内容不正确\n")
    }
  } catch (error) {
    console.log(`❌ 失败: ${error.message}\n`)
  }

  // 测试 2: 示例命令
  total++
  console.log("测试 2: 示例命令")
  try {
    const result = await runCLI(["example"])
    if (result.stdout.includes("使用示例")) {
      console.log("✅ 通过\n")
      passed++
    } else {
      console.log("❌ 失败: 示例内容不正确\n")
    }
  } catch (error) {
    console.log(`❌ 失败: ${error.message}\n`)
  }

  // 测试 3: 解析 API 接口
  total++
  console.log("测试 3: 解析 API 接口")
  try {
    const result = await runCLI([
      "parse-endpoint",
      "-u",
      "https://petstore.swagger.io/v2/swagger.json",
      "-p",
      "/pet/{petId}",
      "-m",
      "get",
    ])
    if (result.stdout.includes("GET /v2/pet/{petId}")) {
      console.log("✅ 通过\n")
      passed++
    } else {
      console.log("❌ 失败: 接口解析不正确\n")
    }
  } catch (error) {
    console.log(`❌ 失败: ${error.message}\n`)
  }

  // 测试 4: 解析 Schema
  total++
  console.log("测试 4: 解析 Schema")
  try {
    const result = await runCLI([
      "parse-schema",
      "-u",
      "https://petstore.swagger.io/v2/swagger.json",
      "-s",
      "Pet",
    ])
    if (result.stdout.includes("Schema: Pet")) {
      console.log("✅ 通过\n")
      passed++
    } else {
      console.log("❌ 失败: Schema 解析不正确\n")
    }
  } catch (error) {
    console.log(`❌ 失败: ${error.message}\n`)
  }

  // 测试 5: 保存到文件
  total++
  console.log("测试 5: 保存到文件")
  try {
    const outputFile = join(__dirname, "../test-output.md")
    const _result = await runCLI([
      "parse-endpoint",
      "-u",
      "https://petstore.swagger.io/v2/swagger.json",
      "-p",
      "/pet",
      "-m",
      "post",
      "-o",
      outputFile,
    ])

    // 检查文件是否创建
    try {
      const fs = await import("node:fs")
      if (fs.existsSync(outputFile)) {
        const content = fs.readFileSync(outputFile, "utf-8")
        if (content.includes("POST /v2/pet")) {
          console.log("✅ 通过\n")
          passed++
          // 清理测试文件
          fs.unlinkSync(outputFile)
        } else {
          console.log("❌ 失败: 文件内容不正确\n")
        }
      } else {
        console.log("❌ 失败: 文件未创建\n")
      }
    } catch (fileError) {
      console.log(`❌ 失败: 文件操作错误 - ${fileError.message}\n`)
    }
  } catch (error) {
    console.log(`❌ 失败: ${error.message}\n`)
  }

  // 测试 6: 带认证的请求
  total++
  console.log("测试 6: 带认证的请求")
  try {
    const result = await runCLI([
      "parse-endpoint",
      "-u",
      "https://petstore.swagger.io/v2/swagger.json",
      "-p",
      "/pet/{petId}",
      "-m",
      "get",
      "-h",
      "Authorization=Bearer test-token",
      "-h",
      "X-API-Key=123456",
    ])
    if (result.stdout.includes("GET /v2/pet/{petId}")) {
      console.log("✅ 通过\n")
      passed++
    } else {
      console.log("❌ 失败: 带认证请求失败\n")
    }
  } catch (error) {
    console.log(`❌ 失败: ${error.message}\n`)
  }

  // 测试 7: 错误处理 - 无效 URL
  total++
  console.log("测试 7: 错误处理 - 无效 URL")
  try {
    const result = await runCLI([
      "parse-endpoint",
      "-u",
      "https://invalid-url-that-does-not-exist.com/swagger.json",
      "-p",
      "/test",
      "-m",
      "get",
    ])
    if (result.code !== 0 && result.stderr.includes("错误")) {
      console.log("✅ 通过\n")
      passed++
    } else {
      console.log("❌ 失败: 错误处理不正确\n")
    }
  } catch (error) {
    console.log(`❌ 失败: ${error.message}\n`)
  }

  // 汇总结果
  console.log("\n📊 测试结果汇总：")
  console.log(`✅ 通过: ${passed}/${total}`)
  console.log(`❌ 失败: ${total - passed}/${total}`)

  if (passed === total) {
    console.log("\n🎉 所有 CLI 测试通过！")
    process.exit(0)
  } else {
    console.log("\n⚠️ 部分测试失败")
    process.exit(1)
  }
}

// 运行测试
testCLI().catch((error) => {
  console.error("测试运行失败:", error)
  process.exit(1)
})
