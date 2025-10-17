import $RefParser from "@apidevtools/json-schema-ref-parser"
import type { ApiEndpoint } from "../types/api.js"
import type { OpenAPIDocument, OpenAPIOperation, OpenAPIParameter } from "../types/openapi.js"

/**
 * Schema 属性本地类型定义
 */
interface SchemaProperty {
  name: string
  type: string
  required: boolean
  description?: string
  format?: string
  properties?: Record<string, SchemaProperty>
  items?: SchemaProperty
  $ref?: string
  nullable?: boolean
  enum?: any[]
  default?: any
  example?: any
}

/**
 * 递归分析模式属性以提取详细信息
 */
function analyzeSchemaProperty(
  name: string,
  schema: any,
  required: boolean = false,
  path: string = "",
): SchemaProperty {
  const property: SchemaProperty = {
    name,
    type: schema.type || "unknown",
    required,
    description: schema.description,
    format: schema.format,
    nullable: schema.nullable,
    enum: schema.enum,
    default: schema.default,
    example: schema.example,
  }

  // 存储 $ref（虽然应该已经被 json-schema-ref-parser 解析了）
  if (schema.$ref) {
    property.$ref = schema.$ref
  }

  // 处理数组类型
  if (schema.type === "array" && schema.items) {
    property.items = analyzeSchemaProperty(
      "items",
      schema.items,
      false,
      path ? `${path}.items` : "items",
    )
  }

  // 处理对象类型
  if (schema.type === "object" && schema.properties) {
    const requiredFields = schema.required || []
    property.properties = {}

    for (const [propName, propSchema] of Object.entries(schema.properties)) {
      const propPath = path ? `${path}.${propName}` : propName
      property.properties[propName] = analyzeSchemaProperty(
        propName,
        propSchema,
        requiredFields.includes(propName),
        propPath,
      )
    }
  }

  // 处理 allOf、oneOf、anyOf
  if (schema.allOf && Array.isArray(schema.allOf)) {
    const mergedSchema = mergeSchemas(schema.allOf)
    return analyzeSchemaProperty(name, mergedSchema, required, path)
  }

  if (schema.oneOf && Array.isArray(schema.oneOf)) {
    property.description = `${property.description || ""}\n\n可能类型之一：`
    schema.oneOf.forEach((subSchema: any, index: number) => {
      property.description += `\n- 选项 ${index + 1}: ${subSchema.type || "unknown"}`
      if (subSchema.description) {
        property.description += ` - ${subSchema.description}`
      }
    })
  }

  if (schema.anyOf && Array.isArray(schema.anyOf)) {
    property.description = `${property.description || ""}\n\n可以是以下任意类型：`
    schema.anyOf.forEach((subSchema: any, index: number) => {
      property.description += `\n- 类型 ${index + 1}: ${subSchema.type || "unknown"}`
      if (subSchema.description) {
        property.description += ` - ${subSchema.description}`
      }
    })
  }

  // 处理 additionalProperties
  if (schema.additionalProperties === true) {
    property.description = `${property.description || ""}\n\n允许额外的属性`
  } else if (schema.additionalProperties) {
    if (typeof schema.additionalProperties === "object") {
      property.description =
        (property.description || "") +
        `\n\n额外属性：${JSON.stringify(schema.additionalProperties)}`
    } else {
      property.description = `${property.description || ""}\n\n额外属性值类型：${schema.additionalProperties}`
    }
  }

  return property
}

/**
 * 合并 allOf 模式
 */
function mergeSchemas(schemas: any[]): any {
  const merged: any = {
    type: "object",
    properties: {},
    required: [],
  }

  for (const schema of schemas) {
    if (schema.type) merged.type = schema.type
    if (schema.properties) {
      Object.assign(merged.properties, schema.properties)
    }
    if (schema.required) {
      merged.required.push(...schema.required)
    }
    if (schema.description) merged.description = schema.description
    if (schema.example) merged.example = schema.example
    if (schema.enum) merged.enum = schema.enum
    if (schema.format) merged.format = schema.format
    if (schema.nullable !== undefined) merged.nullable = schema.nullable
  }

  // 删除必需数组中的重复项
  merged.required = [...new Set(merged.required)]

  return merged
}

/**
 * 为API端点生成详细的中文提示
 */
function generateEndpointPrompt(endpoint: ApiEndpoint): string {
  const { path, method, operation, parameters, requestBody, responses } = endpoint

  let prompt = `## ${method.toUpperCase()} ${path}\n\n`

  // 添加概要和描述
  if (operation.summary) {
    prompt += `**概要：** ${operation.summary}\n\n`
  }

  if (operation.description) {
    prompt += `**描述：** ${operation.description}\n\n`
  }

  // 添加操作ID（如果可用）
  if (operation.operationId) {
    prompt += `**操作ID：** ${operation.operationId}\n\n`
  }

  // 添加标签
  if (operation.tags && operation.tags.length > 0) {
    prompt += `**标签：** ${operation.tags.join(", ")}\n\n`
  }

  // 添加废弃标记
  if (operation.deprecated) {
    prompt += `⚠️ **已废弃**\n\n`
  }

  // 添加参数
  if (parameters && parameters.length > 0) {
    prompt += `### 请求参数\n\n`

    const groupedParams = parameters.reduce(
      (acc, param) => {
        if (!acc[param.in]) {
          acc[param.in] = []
        }
        acc[param.in].push(param)
        return acc
      },
      {} as Record<string, OpenAPIParameter[]>,
    )

    for (const [location, params] of Object.entries(groupedParams)) {
      const paramList = params as OpenAPIParameter[]
      const locationMap: Record<string, string> = {
        query: "查询参数",
        path: "路径参数",
        header: "请求头参数",
        cookie: "Cookie参数",
      }

      prompt += `#### ${locationMap[location] || location}：\n\n`

      for (const param of paramList) {
        prompt += `- **${param.name}**`
        if (param.required) {
          prompt += `（必需）`
        }
        if (param.deprecated) {
          prompt += ` ⚠️ 已废弃`
        }

        // 从 schema 获取类型信息
        if (param.schema) {
          if (param.schema.type) {
            prompt += ` - ${param.schema.type}`
          }
          if (param.schema.format) {
            prompt += ` (${param.schema.format})`
          }
          if (param.schema.nullable) {
            prompt += ` 可为 null`
          }
          if (param.schema.enum) {
            prompt += `\n  - *枚举值：* ${param.schema.enum.join(", ")}`
          }
          if (param.schema.default !== undefined) {
            prompt += `\n  - *默认值：* ${JSON.stringify(param.schema.default)}`
          }
        }

        if (param.description) {
          prompt += `\n  - *描述：* ${param.description}`
        }

        if (param.style) {
          prompt += `\n  - *样式：* ${param.style}`
        }

        if (param.explode !== undefined) {
          prompt += `\n  - *展开：* ${param.explode}`
        }

        if (param.allowEmptyValue) {
          prompt += `\n  - *允许空值：* 是`
        }

        prompt += `\n`
      }
      prompt += "\n"
    }
  }

  // 添加请求体（OpenAPI 3.0 特有）
  if (requestBody) {
    prompt += `### 请求体\n\n`

    if (requestBody.description) {
      prompt += `${requestBody.description}\n\n`
    }

    if (requestBody.required) {
      prompt += `**必需：** 是\n\n`
    }

    if (requestBody.content) {
      for (const [contentType, content] of Object.entries(requestBody.content)) {
        prompt += `#### 内容类型：${contentType}\n\n`

        const contentObj = content as any
        if (contentObj.schema) {
          const schemaAnalysis = analyzeSchemaProperty("body", contentObj.schema)
          prompt += formatSchemaAsMarkdown(schemaAnalysis)
        }

        // 添加示例
        if (contentObj.example) {
          prompt += `**示例：**\n\`\`\`json\n${JSON.stringify(contentObj.example, null, 2)}\n\`\`\`\n\n`
        }

        // 添加多个示例
        if (contentObj.examples) {
          for (const [exampleName, example] of Object.entries(contentObj.examples)) {
            const ex = example as any
            prompt += `**示例 - ${exampleName}：**\n`
            if (ex.summary) {
              prompt += `${ex.summary}\n`
            }
            if (ex.description) {
              prompt += `${ex.description}\n`
            }
            if (ex.value) {
              prompt += `\`\`\`json\n${JSON.stringify(ex.value, null, 2)}\n\`\`\`\n\n`
            }
          }
        }
      }
    }
  }

  // 添加响应
  if (responses) {
    prompt += `### 响应\n\n`

    for (const [statusCode, response] of Object.entries(responses)) {
      prompt += `#### ${statusCode}`
      if (response.description) {
        prompt += ` - ${response.description}`
      }
      prompt += "\n\n"

      // 添加响应头
      if (response.headers) {
        prompt += `**响应头：**\n`
        for (const [headerName, header] of Object.entries(response.headers)) {
          const h = header as any
          prompt += `- ${headerName}`
          if (h.description) {
            prompt += `: ${h.description}`
          }
          if (h.required) {
            prompt += `（必需）`
          }
          prompt += "\n"
        }
        prompt += "\n"
      }

      if (response.content) {
        for (const [contentType, content] of Object.entries(response.content)) {
          prompt += `**内容类型：**${contentType}\n\n`

          const contentObj = content as any
          if (contentObj.schema) {
            const schemaAnalysis = analyzeSchemaProperty("response", contentObj.schema)
            prompt += formatSchemaAsMarkdown(schemaAnalysis)
          }

          // 添加响应示例
          if (contentObj.example) {
            prompt += `**示例：**\n\`\`\`json\n${JSON.stringify(contentObj.example, null, 2)}\n\`\`\`\n\n`
          }

          // 添加多个示例
          if (contentObj.examples) {
            for (const [exampleName, example] of Object.entries(contentObj.examples)) {
              const ex = example as any
              prompt += `**示例 - ${exampleName}：**\n`
              if (ex.summary) {
                prompt += `${ex.summary}\n`
              }
              if (ex.description) {
                prompt += `${ex.description}\n`
              }
              if (ex.value) {
                prompt += `\`\`\`json\n${JSON.stringify(ex.value, null, 2)}\n\`\`\`\n\n`
              }
            }
          }
        }
      }

      // 添加链接（OpenAPI 3.0 特有）
      if (response.links) {
        prompt += `**相关链接：**\n`
        for (const [linkName, link] of Object.entries(response.links)) {
          prompt += `- ${linkName}`
          const l = link as any
          if (l.operationRef || l.operationId) {
            prompt += ` -> ${l.operationRef || l.operationId}`
          }
          if (l.description) {
            prompt += `: ${l.description}`
          }
          prompt += "\n"
        }
        prompt += "\n"
      }
    }
  }

  return prompt
}

/**
 * 将模式属性格式化为 Markdown（中文）
 */
function formatSchemaAsMarkdown(property: SchemaProperty, indent: number = 0): string {
  const spaces = "  ".repeat(indent)
  let markdown = ""

  markdown += `${spaces}- **${property.name}**`
  if (property.required) {
    markdown += `（必需）`
  }
  markdown += `：\`${property.type}\``

  if (property.format) {
    markdown += `（格式：${property.format}）`
  }

  if (property.nullable) {
    markdown += `（可为 null）`
  }

  if (property.enum) {
    markdown += `\n  - *枚举值：* ${property.enum.join(", ")}`
  }

  if (property.default !== undefined) {
    markdown += `\n  - *默认值：* ${JSON.stringify(property.default)}`
  }

  if (property.description) {
    markdown += ` - *${property.description}*`
  }

  markdown += "\n"

  // 添加嵌套属性
  if (property.properties) {
    for (const nestedProp of Object.values(property.properties)) {
      markdown += formatSchemaAsMarkdown(nestedProp, indent + 1)
    }
  }

  // 添加数组项属性
  if (property.items) {
    markdown += `${spaces}  - 数组项：\n`
    markdown += formatSchemaAsMarkdown(property.items, indent + 2)
  }

  return markdown
}

/**
 * 从 OpenAPI 3.0 文档解析所有 API 端点并生成详细的提示
 */
export async function parseApiEndpoints(
  document: OpenAPIDocument,
): Promise<Record<string, string>> {
  const endpoints: Record<string, string> = {}

  if (!document.paths) {
    console.error("[警告] OpenAPI文档中未找到路径定义")
    return endpoints
  }

  try {
    // 使用 json-schema-ref-parser 解析所有引用
    console.error("[信息] 正在解析 JSON Schema 引用...")
    const dereferencedDocument = await $RefParser.dereference(document, {
      mutateInputSchema: false, // 不修改原始文档
      continueOnError: true, // 即使有部分引用解析失败也继续
      resolve: {
        // 不解析外部引用，只解析内部引用
        external: false,
      },
    })

    console.error("[信息] JSON Schema 引用解析完成")

    const dereferencedDoc = dereferencedDocument as any

    if (!dereferencedDoc.paths) {
      console.error("[警告] 解析后未找到路径定义")
      return endpoints
    }

    for (const [path, pathItem] of Object.entries(dereferencedDoc.paths)) {
      const pathItemObj = pathItem as any
      const methods: Array<{ method: string; operation: OpenAPIOperation }> = []

      // 收集该路径的所有 HTTP 方法
      if (pathItemObj.get) methods.push({ method: "get", operation: pathItemObj.get })
      if (pathItemObj.post) methods.push({ method: "post", operation: pathItemObj.post })
      if (pathItemObj.put) methods.push({ method: "put", operation: pathItemObj.put })
      if (pathItemObj.patch) methods.push({ method: "patch", operation: pathItemObj.patch })
      if (pathItemObj.delete) methods.push({ method: "delete", operation: pathItemObj.delete })
      if (pathItemObj.head) methods.push({ method: "head", operation: pathItemObj.head })
      if (pathItemObj.options) methods.push({ method: "options", operation: pathItemObj.options })
      if (pathItemObj.trace) methods.push({ method: "trace", operation: pathItemObj.trace })

      // 处理每个方法
      for (const { method, operation } of methods) {
        const endpoint: ApiEndpoint = {
          path,
          method,
          operation,
          parameters: [...(pathItemObj.parameters || []), ...(operation.parameters || [])],
          requestBody: operation.requestBody,
          responses: operation.responses || {},
          document: dereferencedDoc as OpenAPIDocument,
        }

        const key = `${method.toUpperCase()} ${path}`
        const prompt = generateEndpointPrompt(endpoint)
        endpoints[key] = prompt
      }
    }

    console.error(`[信息] 成功解析 ${Object.keys(endpoints).length} 个API端点`)
    return endpoints
  } catch (error) {
    console.error("[错误] 解析JSON Schema引用时出错:", (error as Error).message)
    // 降级处理：不使用引用解析，直接处理原始文档
    return parseApiEndpointsFallback(document)
  }
}

/**
 * 降级处理：不使用引用解析的备用解析方法
 */
function parseApiEndpointsFallback(document: OpenAPIDocument): Record<string, string> {
  const endpoints: Record<string, string> = {}

  console.error("[警告] 使用降级模式解析API端点（不解析引用）")

  if (!document.paths) {
    return endpoints
  }

  for (const [path, pathItem] of Object.entries(document.paths)) {
    const methods: Array<{ method: string; operation: OpenAPIOperation }> = []

    // 收集该路径的所有 HTTP 方法
    if (pathItem.get) methods.push({ method: "get", operation: pathItem.get })
    if (pathItem.post) methods.push({ method: "post", operation: pathItem.post })
    if (pathItem.put) methods.push({ method: "put", operation: pathItem.put })
    if (pathItem.patch) methods.push({ method: "patch", operation: pathItem.patch })
    if (pathItem.delete) methods.push({ method: "delete", operation: pathItem.delete })
    if (pathItem.head) methods.push({ method: "head", operation: pathItem.head })
    if (pathItem.options) methods.push({ method: "options", operation: pathItem.options })
    if (pathItem.trace) methods.push({ method: "trace", operation: pathItem.trace })

    // 处理每个方法
    for (const { method, operation } of methods) {
      const endpoint: ApiEndpoint = {
        path,
        method,
        operation,
        parameters: [...(pathItem.parameters || []), ...(operation.parameters || [])],
        requestBody: operation.requestBody,
        responses: operation.responses || {},
        document,
      }

      const key = `${method.toUpperCase()} ${path}`
      const prompt = generateEndpointPrompt(endpoint)
      endpoints[key] = prompt
    }
  }

  console.error(`[信息] 降级模式解析了 ${Object.keys(endpoints).length} 个API端点`)
  return endpoints
}

/**
 * 将解析的端点保存到独立的 Markdown 文件
 */
export async function saveEndpointsToFiles(
  endpoints: Record<string, string>,
  saveDir: string,
): Promise<string[]> {
  const { promises: fs } = await import("node:fs")
  const { join } = await import("node:path")

  // 确保保存目录存在
  await fs.mkdir(saveDir, { recursive: true })

  const savedFiles: string[] = []

  for (const [endpointKey, prompt] of Object.entries(endpoints)) {
    // 从端点创建安全的文件名
    const filename = `${endpointKey
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")}.md`

    const filePath = join(saveDir, filename)
    await fs.writeFile(filePath, prompt, "utf-8")
    savedFiles.push(filePath)
  }

  console.error(`[信息] 已保存 ${savedFiles.length} 个端点文档文件`)
  return savedFiles
}
