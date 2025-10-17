#!/usr/bin/env node

/**
 * 演示 parseApiEndpoint 功能
 */

import { spawn } from "node:child_process"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const serverProcess = spawn("node", [join(__dirname, "../dist/index.js")], {
  stdio: ["pipe", "pipe", "pipe"],
})

let messageId = 0

function sendRequest(method, params) {
  const request = {
    jsonrpc: "2.0",
    id: ++messageId,
    method,
    params,
  }
  serverProcess.stdin.write(`${JSON.stringify(request)}\n`)
}

serverProcess.stdout.on("data", (data) => {
  const output = data.toString()
  const lines = output.trim().split("\n")

  for (const line of lines) {
    if (line.startsWith("{") && line.endsWith("}")) {
      try {
        const response = JSON.parse(line)

        if (response.result?.content?.[0]?.text) {
          const text = response.result.content[0].text
          console.log(`\n${"=".repeat(60)}`)
          console.log("生成的提示词：")
          console.log("=".repeat(60))
          console.log(text)
          console.log("=".repeat(60))
          serverProcess.kill()
        }
      } catch (_e) {
        // 忽略非 JSON
      }
    }
  }
})

serverProcess.stderr.on("data", (data) => {
  const msg = data.toString().trim()
  if (msg && !msg.startsWith("[信息]")) {
    console.error("错误:", msg)
  }
})

// 初始化并调用工具
setTimeout(() => {
  sendRequest("initialize", {
    protocolVersion: "2024-11-05",
    capabilities: { tools: {} },
    clientInfo: { name: "demo", version: "1.0.0" },
  })

  setTimeout(() => {
    console.log("🚀 演示：解析 /pet/{petId} 接口...\n")
    sendRequest("tools/call", {
      name: "parseApiEndpoint",
      arguments: {
        url: "https://petstore.swagger.io/v2/swagger.json",
        path: "/pet/{petId}",
        method: "get",
      },
    })
  }, 500)
}, 100)

setTimeout(() => serverProcess.kill(), 10000)
