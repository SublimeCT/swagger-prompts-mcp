/**
 * 提示词生成相关类型定义
 */

/**
 * JSON Schema 提示词格式
 */
export interface SchemaPrompt {
  type: string
  format?: string
  description?: string
  title?: string
  default?: any
  examples?: any[]
  required?: string[]
  properties?: Record<string, SchemaPrompt>
  items?: SchemaPrompt
  allOf?: SchemaPrompt[]
  oneOf?: SchemaPrompt[]
  anyOf?: SchemaPrompt[]
  not?: SchemaPrompt
  additionalProperties?: boolean | SchemaPrompt
  patternProperties?: Record<string, SchemaPrompt>
  enum?: any[]
  nullable?: boolean
  const?: any
  $ref?: string
}

/**
 * 参数提示词格式
 */
export interface ParameterPrompt {
  name: string
  in: string
  description?: string
  required: boolean
  deprecated?: boolean
  allowEmptyValue?: boolean
  style?: string
  explode?: boolean
  schema?: SchemaPrompt
  example?: any
  examples?: Record<string, any>
}

/**
 * 请求体提示词格式
 */
export interface RequestBodyPrompt {
  description?: string
  required: boolean
  content: Record<
    string,
    {
      schema?: SchemaPrompt
      example?: any
      examples?: Record<string, any>
    }
  >
}

/**
 * 响应提示词格式
 */
export interface ResponsePrompt {
  statusCode: string
  description: string
  content?: Record<
    string,
    {
      schema?: SchemaPrompt
      example?: any
      examples?: Record<string, any>
    }
  >
  headers?: Record<string, any>
}

/**
 * 接口提示词格式
 */
export interface EndpointPrompt {
  path: string
  method: string
  summary?: string
  description?: string
  operationId?: string
  tags?: string[]
  parameters?: ParameterPrompt[]
  requestBody?: RequestBodyPrompt
  responses: ResponsePrompt[]
  deprecated?: boolean
  security?: any[]
}

/**
 * 提示词模板
 */
export interface PromptTemplate {
  includeSummary?: boolean
  includeDescription?: boolean
  includeParameters?: boolean
  includeRequestBody?: boolean
  includeResponses?: boolean
  includeExamples?: boolean
  customSections?: Record<string, string>
}

/**
 * 提示词生成选项
 */
export interface PromptGenerationOptions {
  template?: PromptTemplate
  locale?: string
  format?: "json" | "text" | "markdown"
  includeNullables?: boolean
  includeExamples?: boolean
  includeDeprecated?: boolean
  customInstructions?: string
}
