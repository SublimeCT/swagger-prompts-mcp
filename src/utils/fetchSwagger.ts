import type { OpenAPIDocument } from "../types"

export interface FetchSwaggerOptions {
  headers?: Record<string, string>
  timeout?: number
  maxRetries?: number
}

export class FetchSwaggerError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public responseText?: string,
  ) {
    super(message)
    this.name = "FetchSwaggerError"
  }
}

/**
 * Fetches Swagger JSON data from a specified URL with retry mechanism
 */
export async function fetchSwagger(
  url: string,
  options: FetchSwaggerOptions = {},
): Promise<OpenAPIDocument> {
  const {
    headers = {
      Accept: "application/json",
      "User-Agent": "swagger-prompts-mcp/1.0.0",
    },
    timeout = 30000,
    maxRetries = 3,
  } = options

  let lastError: Error | null = null

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), timeout)

      const response = await fetch(url, {
        method: "GET",
        headers,
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        const responseText = await response.text()
        throw new FetchSwaggerError(
          `HTTP error! status: ${response.status}`,
          response.status,
          responseText,
        )
      }

      const contentType = response.headers.get("content-type")
      if (!contentType || !contentType.includes("application/json")) {
        throw new FetchSwaggerError(`Expected JSON response, got ${contentType || "unknown"}`)
      }

      const data = await response.json()

      // Validate basic Swagger structure
      if (!data || typeof data !== "object") {
        throw new FetchSwaggerError("Invalid JSON response: not an object")
      }

      const obj = data as any

      if (!obj.swagger && !obj.openapi) {
        throw new FetchSwaggerError('Invalid API document: missing "swagger" or "openapi" field')
      }

      // 验证 OpenAPI 版本
      if (obj.openapi && !obj.openapi.startsWith("3.0.")) {
        console.error(`[WARN] OpenAPI version ${obj.openapi} may not be fully supported`)
      }

      if (!obj.info || !obj.info.title) {
        throw new FetchSwaggerError('Invalid API document: missing required "info.title" field')
      }

      if (!obj.paths || typeof obj.paths !== "object") {
        throw new FetchSwaggerError('Invalid API document: missing or invalid "paths" field')
      }

      const docType = obj.openapi ? "OpenAPI" : "Swagger"
      const version = obj.openapi || obj.swagger
      console.error(`[INFO] Successfully fetched ${docType} ${version} document from ${url}`)
      return data as OpenAPIDocument
    } catch (error) {
      lastError = error as Error

      if (error instanceof FetchSwaggerError && error.statusCode && error.statusCode < 500) {
        // Client errors (4xx) should not be retried
        throw error
      }

      if (attempt === maxRetries) {
        console.error(`[ERROR] Failed to fetch Swagger after ${maxRetries} attempts`)
        break
      }

      const delay = Math.min(1000 * 2 ** (attempt - 1), 5000)
      console.error(`[WARN] Attempt ${attempt} failed, retrying in ${delay}ms...`)
      await new Promise((resolve) => setTimeout(resolve, delay))
    }
  }

  throw lastError || new Error("Unknown error occurred while fetching Swagger")
}
