import type {
  ApiEndpoint,
  EndpointPrompt,
  JSONSchema,
  OpenAPIParameter,
  OpenAPIRequestBody,
  OpenAPIResponse,
  ParameterPrompt,
  PromptGenerationOptions,
  RequestBodyPrompt,
  ResponsePrompt,
  SchemaPrompt,
} from "../types/index.js"

/**
 * 提示词生成器
 */
export class PromptGenerator {
  private options: PromptGenerationOptions

  constructor(options: PromptGenerationOptions = {}) {
    this.options = {
      template: {
        includeSummary: true,
        includeDescription: true,
        includeParameters: true,
        includeRequestBody: true,
        includeResponses: true,
        includeExamples: true,
        ...options.template,
      },
      locale: "zh-CN",
      format: "text",
      includeNullables: true,
      includeExamples: true,
      includeDeprecated: false,
      ...options,
    }
  }

  /**
   * 生成接口提示词
   */
  generatePrompt(endpoint: ApiEndpoint): string {
    const prompt: EndpointPrompt = {
      path: endpoint.path,
      method: endpoint.method,
      summary: endpoint.operation.summary,
      description: endpoint.operation.description,
      operationId: endpoint.operation.operationId,
      tags: endpoint.operation.tags,
      parameters: endpoint.parameters?.map((p: any) => this.generateParameterPrompt(p)) || [],
      requestBody: endpoint.requestBody
        ? this.generateRequestBodyPrompt(endpoint.requestBody)
        : undefined,
      responses: Object.entries(endpoint.responses).map(([code, response]) =>
        this.generateResponsePrompt(code, response as any),
      ),
      deprecated: endpoint.deprecated,
      security: endpoint.security,
    }

    return this.formatPrompt(prompt)
  }

  /**
   * 生成参数提示词
   */
  private generateParameterPrompt(parameter: OpenAPIParameter): ParameterPrompt {
    return {
      name: parameter.name,
      in: parameter.in,
      description: parameter.description,
      required: parameter.required || false,
      deprecated: parameter.deprecated || false,
      allowEmptyValue: parameter.allowEmptyValue,
      style: parameter.style,
      explode: parameter.explode,
      schema: parameter.schema ? this.generateSchemaPrompt(parameter.schema) : undefined,
      example: parameter.example,
      examples: parameter.examples,
    }
  }

  /**
   * 生成请求体提示词
   */
  private generateRequestBodyPrompt(requestBody: OpenAPIRequestBody): RequestBodyPrompt {
    const contentPrompts: Record<string, any> = {}

    for (const [contentType, content] of Object.entries(requestBody.content)) {
      contentPrompts[contentType] = {
        schema: content.schema ? this.generateSchemaPrompt(content.schema) : undefined,
        example: content.example,
        examples: content.examples,
      }
    }

    return {
      description: requestBody.description,
      required: requestBody.required || false,
      content: contentPrompts,
    }
  }

  /**
   * 生成响应提示词
   */
  private generateResponsePrompt(statusCode: string, response: OpenAPIResponse): ResponsePrompt {
    const contentPrompts: Record<string, any> = {}

    if (response.content) {
      for (const [contentType, content] of Object.entries(response.content)) {
        contentPrompts[contentType] = {
          schema: content.schema ? this.generateSchemaPrompt(content.schema) : undefined,
          example: content.example,
          examples: content.examples,
        }
      }
    }

    return {
      statusCode,
      description: response.description,
      content: Object.keys(contentPrompts).length > 0 ? contentPrompts : undefined,
      headers: response.headers,
    }
  }

  /**
   * 生成 JSON Schema 提示词
   */
  private generateSchemaPrompt(schema: JSONSchema): SchemaPrompt {
    const prompt: SchemaPrompt = {
      type: schema.type || "unknown",
      description: schema.description,
      title: schema.title,
      default: schema.default,
      required: schema.required,
      nullable: schema.nullable,
      const: schema.const,
      enum: schema.enum,
      $ref: schema.$ref,
    }

    // 处理对象类型
    if (schema.type === "object" && schema.properties) {
      prompt.properties = {}
      for (const [key, value] of Object.entries(schema.properties)) {
        prompt.properties[key] = this.generateSchemaPrompt(value)
      }
    }

    // 处理数组类型
    if (schema.type === "array" && schema.items) {
      prompt.items = Array.isArray(schema.items)
        ? this.generateSchemaPrompt(schema.items[0]) // 取第一个
        : this.generateSchemaPrompt(schema.items)
    }

    // 处理组合模式
    if (schema.allOf && schema.allOf.length > 0) {
      prompt.allOf = schema.allOf.map((s: JSONSchema) => this.generateSchemaPrompt(s))
    }

    if (schema.oneOf && schema.oneOf.length > 0) {
      prompt.oneOf = schema.oneOf.map((s: JSONSchema) => this.generateSchemaPrompt(s))
    }

    if (schema.anyOf && schema.anyOf.length > 0) {
      prompt.anyOf = schema.anyOf.map((s: JSONSchema) => this.generateSchemaPrompt(s))
    }

    // 处理额外属性
    if (schema.additionalProperties !== undefined) {
      if (typeof schema.additionalProperties === "boolean") {
        prompt.additionalProperties = schema.additionalProperties
      } else {
        prompt.additionalProperties = this.generateSchemaPrompt(schema.additionalProperties)
      }
    }

    return prompt
  }

  /**
   * 格式化提示词
   */
  private formatPrompt(prompt: EndpointPrompt): string {
    let result = ""

    // 标题
    result += `# ${prompt.method.toUpperCase()} ${prompt.path}\n\n`

    // 基本信息
    if (this.options.template?.includeSummary && prompt.summary) {
      result += `**摘要**: ${prompt.summary}\n\n`
    }

    if (this.options.template?.includeDescription && prompt.description) {
      result += `**描述**: ${prompt.description}\n\n`
    }

    if (prompt.operationId) {
      result += `**操作ID**: ${prompt.operationId}\n\n`
    }

    if (prompt.tags && prompt.tags.length > 0) {
      result += `**标签**: ${prompt.tags.join(", ")}\n\n`
    }

    if (prompt.deprecated) {
      result += `⚠️ **已废弃**\n\n`
    }

    // 请求参数
    if (
      this.options.template?.includeParameters &&
      prompt.parameters &&
      prompt.parameters.length > 0
    ) {
      result += this.formatParameters(prompt.parameters)
    }

    // 请求体
    if (this.options.template?.includeRequestBody && prompt.requestBody) {
      result += this.formatRequestBody(prompt.requestBody)
    }

    // 响应
    if (this.options.template?.includeResponses && prompt.responses) {
      result += this.formatResponses(prompt.responses)
    }

    // 安全要求
    if (prompt.security && prompt.security.length > 0) {
      result += this.formatSecurity(prompt.security)
    }

    return result
  }

  /**
   * 格式化参数
   */
  private formatParameters(parameters: ParameterPrompt[]): string {
    let result = "## 请求参数\n\n"

    // 按位置分组
    const grouped = parameters.reduce(
      (acc, param) => {
        if (!acc[param.in]) {
          acc[param.in] = []
        }
        acc[param.in].push(param)
        return acc
      },
      {} as Record<string, ParameterPrompt[]>,
    )

    const locationNames: Record<string, string> = {
      query: "查询参数",
      path: "路径参数",
      header: "请求头参数",
      cookie: "Cookie参数",
    }

    for (const [location, params] of Object.entries(grouped)) {
      result += `### ${locationNames[location as keyof typeof locationNames] || location}\n\n`

      for (const param of params) {
        result += `- **${param.name}**`
        if (param.required) {
          result += ` (必需)`
        }
        if (param.deprecated) {
          result += ` ⚠️ 已废弃`
        }

        // 类型信息
        if (param.schema) {
          result += this.formatSchemaType(param.schema)
        }

        if (param.description) {
          result += `\n  - 描述: ${param.description}`
        }

        if (param.example) {
          result += `\n  - 示例: \`${JSON.stringify(param.example)}\``
        }

        result += "\n"
      }
      result += "\n"
    }

    return result
  }

  /**
   * 格式化请求体
   */
  private formatRequestBody(requestBody: RequestBodyPrompt): string {
    let result = "## 请求体\n\n"

    if (requestBody.description) {
      result += `${requestBody.description}\n\n`
    }

    if (requestBody.required) {
      result += `**必需**: 是\n\n`
    }

    for (const [contentType, content] of Object.entries(requestBody.content)) {
      result += `### 内容类型: ${contentType}\n\n`

      if (content.schema) {
        result += this.formatSchemaPromptAsJson(content.schema)
      }

      if (content.example && this.options.includeExamples) {
        result += `\n**示例**:\n\`\`\`json\n${JSON.stringify(content.example, null, 2)}\n\`\`\n\n`
      }
    }

    return result
  }

  /**
   * 格式化响应
   */
  private formatResponses(responses: ResponsePrompt[]): string {
    let result = "## 响应\n\n"

    for (const response of responses) {
      result += `### ${response.statusCode}`
      if (response.description) {
        result += ` - ${response.description}`
      }
      result += "\n\n"

      if (response.content) {
        for (const [contentType, content] of Object.entries(response.content)) {
          result += `**内容类型**: ${contentType}\n\n`

          if (content.schema) {
            result += this.formatSchemaPromptAsJson(content.schema)
          }

          if (content.example && this.options.includeExamples) {
            result += `\n**示例**:\n\`\`\`json\n${JSON.stringify(content.example, null, 2)}\n\`\`\n\n`
          }
        }
      }
    }

    return result
  }

  /**
   * 格式化安全要求
   */
  private formatSecurity(security: any[]): string {
    let result = "## 安全要求\n\n"

    for (const sec of security) {
      const schemes = Object.keys(sec)
      for (const scheme of schemes) {
        result += `- **${scheme}**`
        const scopes = sec[scheme]
        if (Array.isArray(scopes) && scopes.length > 0) {
          result += `: ${scopes.join(", ")}`
        }
        result += "\n"
      }
    }

    return `${result}\n`
  }

  /**
   * 格式化类型信息
   */
  private formatSchemaType(schema: SchemaPrompt): string {
    let typeInfo = ` - \`${schema.type}\``

    if (schema.format) {
      typeInfo += ` (${schema.format})`
    }

    if (schema.nullable) {
      typeInfo += ` (可为 null)`
    }

    if (schema.enum) {
      typeInfo += `\n  - 枚举值: ${schema.enum.join(", ")}`
    }

    return typeInfo
  }

  /**
   * 格式化 Schema 为 JSON
   */
  private formatSchemaPromptAsJson(schema: SchemaPrompt): string {
    const jsonSchema = this.convertPromptToSchema(schema)
    return `**JSON Schema**:\n\`\`\`json\n${JSON.stringify(jsonSchema, null, 2)}\n\`\`\n\n`
  }

  /**
   * 将 SchemaPrompt 转换为 JSON Schema
   */
  private convertPromptToSchema(prompt: SchemaPrompt): JSONSchema {
    const schema: JSONSchema = {
      type: prompt.type,
    }

    if (prompt.description) schema.description = prompt.description
    if (prompt.title) schema.title = prompt.title
    if (prompt.default !== undefined) schema.default = prompt.default
    if (prompt.nullable) schema.nullable = prompt.nullable
    if (prompt.const !== undefined) schema.const = prompt.const
    if (prompt.enum) schema.enum = prompt.enum
    if (prompt.$ref) schema.$ref = prompt.$ref

    if (prompt.required) schema.required = prompt.required
    if (prompt.properties) {
      schema.properties = {}
      for (const [key, value] of Object.entries(prompt.properties)) {
        schema.properties[key] = this.convertPromptToSchema(value)
      }
    }

    if (prompt.items) {
      schema.items = this.convertPromptToSchema(prompt.items)
    }

    if (prompt.allOf) {
      schema.allOf = prompt.allOf.map((s) => this.convertPromptToSchema(s))
    }

    if (prompt.oneOf) {
      schema.oneOf = prompt.oneOf.map((s) => this.convertPromptToSchema(s))
    }

    if (prompt.anyOf) {
      schema.anyOf = prompt.anyOf.map((s) => this.convertPromptToSchema(s))
    }

    if (prompt.additionalProperties !== undefined) {
      if (typeof prompt.additionalProperties === "boolean") {
        schema.additionalProperties = prompt.additionalProperties
      } else {
        schema.additionalProperties = this.convertPromptToSchema(prompt.additionalProperties)
      }
    }

    return schema
  }
}
