import type { OpenAPIDocument } from "../types"
import { fetchSwagger, type FetchSwaggerOptions } from "./fetchSwagger.js"
import { promises as fs } from "fs"
import { join, dirname } from "path"

export interface DownloadSwaggerOptions extends FetchSwaggerOptions {
  username?: string
  password?: string
  savePath?: string
}

export class DownloadSwaggerError extends Error {
  constructor(message: string, public cause?: Error) {
    super(message)
    this.name = "DownloadSwaggerError"
  }
}

/**
 * 下载 Swagger JSON 数据到本地文件，支持基本认证
 */
export async function downloadSwaggerJson(
  url: string,
  savePath: string,
  options: DownloadSwaggerOptions = {},
): Promise<{ success: boolean; filePath: string; size: number }> {
  try {
    // 构建认证头
    const headers: Record<string, string> = { ...options.headers }

    // 如果提供了用户名和密码，使用 Basic Authentication
    if (options.username && options.password) {
      const credentials = Buffer.from(`${options.username}:${options.password}`).toString("base64")
      headers["Authorization"] = `Basic ${credentials}`
    }

    // 获取 Swagger 文档
    const document = await fetchSwagger(url, {
      ...options,
      headers,
    })

    // 确保保存目录存在
    const absolutePath = resolvePath(savePath)
    const dir = dirname(absolutePath)
    await fs.mkdir(dir, { recursive: true })

    // 将 JSON 数据写入文件
    const jsonString = JSON.stringify(document, null, 2)
    await fs.writeFile(absolutePath, jsonString, "utf8")

    const stats = await fs.stat(absolutePath)

    console.error(`[INFO] Swagger JSON 已成功保存到: ${absolutePath}`)
    console.error(`[INFO] 文件大小: ${stats.size} 字节`)

    return {
      success: true,
      filePath: absolutePath,
      size: stats.size,
    }
  } catch (error) {
    const err = error as Error
    console.error(`[ERROR] 下载 Swagger JSON 失败: ${err.message}`)
    throw new DownloadSwaggerError(`下载失败: ${err.message}`, err)
  }
}

/**
 * 解析文件路径，支持相对路径和绝对路径
 */
function resolvePath(savePath: string): string {
  if (savePath.startsWith("/")) {
    // 绝对路径
    return savePath
  } else {
    // 相对路径，相对于当前工作目录
    return join(process.cwd(), savePath)
  }
}

/**
 * 生成默认文件名
 */
export function generateDefaultFileName(url: string): string {
  try {
    const urlObj = new URL(url)
    const hostname = urlObj.hostname.replace(/[^a-zA-Z0-9]/g, "_")
    const pathname = urlObj.pathname.replace(/[^a-zA-Z0-9]/g, "_").replace(/_+/g, "_")
    const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, "")

    const filename = `${hostname}${pathname}_swagger_${timestamp}.json`
    return filename.replace(/^_+|_+$/g, "") || `swagger_${timestamp}.json`
  } catch {
    // 如果 URL 解析失败，使用时间戳
    const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, "")
    return `swagger_${timestamp}.json`
  }
}