import $RefParser from "@apidevtools/json-schema-ref-parser"
import type { OpenAPIDocument } from "../types/openapi.js"

/**
 * 将 Schema 转换为完整的 JSON Schema 格式
 */
function schemaToJSONSchema(schema: any): any {
  if (!schema || typeof schema !== "object") {
    return { type: "unknown" }
  }

  const jsonSchema: any = {}

  // 基本类型
  if (schema.type) jsonSchema.type = schema.type

  // 格式信息
  if (schema.format) jsonSchema.format = schema.format

  // 描述
  if (schema.description) jsonSchema.description = schema.description

  // 默认值
  if (schema.default !== undefined) jsonSchema.default = schema.default

  // 枚举值
  if (schema.enum) jsonSchema.enum = schema.enum

  // 处理数组类型
  if (schema.type === "array" && schema.items) {
    jsonSchema.items = schemaToJSONSchema(schema.items)
  }

  // 处理对象类型
  if (schema.type === "object" && schema.properties) {
    jsonSchema.properties = {}
    const requiredFields = schema.required || []

    for (const [propName, propSchema] of Object.entries(schema.properties)) {
      jsonSchema.properties[propName] = schemaToJSONSchema(propSchema)
    }

    if (requiredFields.length > 0) {
      jsonSchema.required = requiredFields
    }
  }

  // 处理 allOf、oneOf、anyOf
  if (schema.allOf && Array.isArray(schema.allOf)) {
    jsonSchema.allOf = schema.allOf.map((s: any) => schemaToJSONSchema(s))
  }

  if (schema.oneOf && Array.isArray(schema.oneOf)) {
    jsonSchema.oneOf = schema.oneOf.map((s: any) => schemaToJSONSchema(s))
  }

  if (schema.anyOf && Array.isArray(schema.anyOf)) {
    jsonSchema.anyOf = schema.anyOf.map((s: any) => schemaToJSONSchema(s))
  }

  return jsonSchema
}

/**
 * 格式化参数为 JSON Schema
 */
function formatParameterAsJSONSchema(param: any): any {
  const jsonSchema: any = {
    name: param.name,
    in: param.in,
    required: param.required || false,
    schema: schemaToJSONSchema(param.schema),
  }

  if (param.description) {
    jsonSchema.description = param.description
  }

  return jsonSchema
}

/**
 * 从 OpenAPI 3.0 的 servers 或 Swagger 2.0 的 basePath 提取路径前缀
 */
function extractPathPrefix(document: any): string {
  // OpenAPI 3.0 使用 servers
  if (document.servers && document.servers.length > 0) {
    const serverUrl = document.servers[0].url
    try {
      // 解析 URL
      const url = new URL(serverUrl)
      // 获取 pathname 部分
      let pathname = url.pathname
      // 确保以 / 开头
      if (!pathname.startsWith("/")) {
        pathname = `/${pathname}`
      }
      // 移除末尾的 /
      if (pathname.endsWith("/") && pathname.length > 1) {
        pathname = pathname.slice(0, -1)
      }
      return pathname
    } catch (_e) {
      // 如果解析失败，假设它只是一个路径
      let path = serverUrl
      if (!path.startsWith("/")) {
        path = `/${path}`
      }
      if (path.endsWith("/") && path.length > 1) {
        path = path.slice(0, -1)
      }
      return path
    }
  }

  // Swagger 2.0 使用 basePath
  if (document.basePath) {
    let basePath = document.basePath
    if (!basePath.startsWith("/")) {
      basePath = `/${basePath}`
    }
    if (basePath.endsWith("/") && basePath.length > 1) {
      basePath = basePath.slice(0, -1)
    }
    return basePath
  }

  return ""
}

/**
 * 为单个 API 端点生成详细的中文提示词（使用 JSON Schema 格式）
 */
function generateEndpointPrompt(
  path: string,
  method: string,
  operation: any,
  parameters: any[],
  requestBody: any,
  responses: any,
  pathPrefix: string = "",
): string {
  // 添加前缀到路径
  const fullPath = pathPrefix + path
  let prompt = `# ${method.toUpperCase()} ${fullPath}\n\n`

  // 添加概要和描述
  if (operation.summary) {
    prompt += `## 接口说明\n\n**概要：** ${operation.summary}\n\n`
  }

  if (operation.description) {
    prompt += `**详细描述：** ${operation.description}\n\n`
  }

  // 添加操作ID（如果可用）
  if (operation.operationId) {
    prompt += `**操作ID：** ${operation.operationId}\n\n`
  }

  // 添加标签
  if (operation.tags && operation.tags.length > 0) {
    prompt += `**所属标签：** ${operation.tags.join(", ")}\n\n`
  }

  // 添加请求参数
  if (parameters && parameters.length > 0) {
    prompt += `## 请求参数\n\n`
    prompt += `**参数类型：** JSON Schema\n\n`
    prompt += `\`\`\`json\n`

    const parametersSchema: any[] = []
    for (const param of parameters) {
      parametersSchema.push(formatParameterAsJSONSchema(param))
    }

    prompt += JSON.stringify(parametersSchema, null, 2)
    prompt += `\n\`\`\`\n\n`
  }

  // 添加请求体
  if (requestBody?.content) {
    prompt += `## 请求体\n\n`

    if (requestBody.description) {
      prompt += `**说明：** ${requestBody.description}\n\n`
    }

    for (const [contentType, content] of Object.entries(requestBody.content)) {
      prompt += `### 内容类型：${contentType}\n\n`
      prompt += `**Schema 格式：**\n\n`
      prompt += `\`\`\`json\n`

      const contentObj = content as any
      if (contentObj.schema) {
        const schema = schemaToJSONSchema(contentObj.schema)
        prompt += JSON.stringify(schema, null, 2)
      }

      prompt += `\n\`\`\`\n\n`
    }
  }

  // 添加响应
  if (responses) {
    prompt += `## 响应\n\n`

    for (const [statusCode, response] of Object.entries(responses)) {
      prompt += `### 状态码：${statusCode}`
      if ((response as any).description) {
        prompt += ` - ${(response as any).description}`
      }
      prompt += "\n\n"

      if ((response as any).content) {
        for (const [contentType, content] of Object.entries((response as any).content)) {
          prompt += `#### 响应内容类型：${contentType}\n\n`
          prompt += `**响应 Schema：**\n\n`
          prompt += `\`\`\`json\n`

          const contentObj = content as any
          if (contentObj.schema) {
            const schema = schemaToJSONSchema(contentObj.schema)
            prompt += JSON.stringify(schema, null, 2)
          }

          prompt += `\n\`\`\`\n\n`
        }
      }
    }
  }

  return prompt
}

/**
 * 解析单个 API 端点并生成详细的中文提示词（使用 JSON Schema 格式）
 *
 * @param document Swagger/OpenAPI 文档
 * @param path API 路径（如：/pet/{petId}）
 * @param method HTTP 方法（如：get, post, put, delete）
 * @returns 生成的提示词文本内容
 */
export async function parseSingleApiEndpoint(
  document: OpenAPIDocument,
  path: string,
  method: string,
): Promise<string> {
  if (!document.paths) {
    throw new Error("Swagger文档中未找到路径定义")
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`
  const normalizedMethod = method.toLowerCase()

  // 提取路径前缀
  const pathPrefix = extractPathPrefix(document)

  try {
    // 使用 json-schema-ref-parser 解析所有引用
    const dereferencedDocument = await $RefParser.dereference(document, {
      mutateInputSchema: false,
      continueOnError: true,
      resolve: { external: false },
    })

    const dereferencedDoc = dereferencedDocument as any

    if (!dereferencedDoc.paths || !dereferencedDoc.paths[normalizedPath]) {
      throw new Error(`路径 ${normalizedPath} 在文档中不存在`)
    }

    const pathItemObj = dereferencedDoc.paths[normalizedPath]
    const operation = pathItemObj[normalizedMethod]

    if (!operation) {
      const availableMethods = Object.keys(pathItemObj).filter((key) =>
        ["get", "post", "put", "patch", "delete", "head", "options"].includes(key),
      )
      throw new Error(
        `方法 ${method.toUpperCase()} 在路径 ${normalizedPath} 上不存在。可用方法：${availableMethods.map((m) => m.toUpperCase()).join(", ")}`,
      )
    }

    // 构建参数
    const parameters = [...(pathItemObj.parameters || []), ...(operation.parameters || [])]

    // 生成提示词（传入路径前缀）
    const prompt = generateEndpointPrompt(
      normalizedPath,
      normalizedMethod,
      operation,
      parameters,
      operation.requestBody,
      operation.responses || {},
      pathPrefix,
    )

    return prompt
  } catch (_error) {
    // 降级处理：不使用引用解析，直接处理原始文档
    if (!document.paths || !document.paths[normalizedPath]) {
      throw new Error(`路径 ${normalizedPath} 在文档中不存在`)
    }

    const pathItemObj = document.paths[normalizedPath] as any
    const operation = pathItemObj[normalizedMethod]

    if (!operation) {
      throw new Error(`方法 ${method.toUpperCase()} 在路径 ${normalizedPath} 上不存在`)
    }

    const parameters = [...(pathItemObj.parameters || []), ...(operation.parameters || [])]

    const prompt = generateEndpointPrompt(
      normalizedPath,
      normalizedMethod,
      operation,
      parameters,
      operation.requestBody,
      operation.responses || {},
      pathPrefix,
    )

    return prompt
  }
}
