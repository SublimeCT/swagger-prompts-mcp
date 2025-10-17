/**
 * API 相关类型定义
 */

// 导入 OpenAPI 3.0 类型
import type {
  OpenAPIDocument,
  OpenAPIOperation,
  OpenAPIParameter,
  OpenAPIRequestBody,
  OpenAPIResponse,
} from "./openapi.js"

// 重新导出 OpenAPI 3.0 类型
export {
  OpenAPIComponents,
  OpenAPIDocument,
  OpenAPIInfo,
  OpenAPIOperation,
  OpenAPIParameter,
  OpenAPIPathItem,
  OpenAPIRequestBody,
  OpenAPIResponse,
  OpenAPIServer,
} from "./openapi.js"

/**
 * JSON Schema 类型定义
 */
export interface JSONSchema {
  type?: string
  format?: string
  title?: string
  description?: string
  default?: any
  example?: any
  enum?: any[]
  const?: any
  nullable?: boolean
  readOnly?: boolean
  writeOnly?: boolean
  $ref?: string
  definitions?: Record<string, JSONSchema>
  allOf?: JSONSchema[]
  oneOf?: JSONSchema[]
  anyOf?: JSONSchema[]
  not?: JSONSchema
  items?: JSONSchema | JSONSchema[]
  properties?: Record<string, JSONSchema>
  additionalProperties?: JSONSchema | boolean
  required?: string[]
  minItems?: number
  maxItems?: number
  uniqueItems?: boolean
  minLength?: number
  maxLength?: number
  pattern?: string
  minimum?: number
  maximum?: number
  exclusiveMinimum?: number | boolean
  exclusiveMaximum?: number | boolean
  multipleOf?: number
  minProperties?: number
  maxProperties?: number
}

/**
 * API 接口信息
 */
export interface ApiEndpoint {
  path: string
  method: string
  operation: OpenAPIOperation
  parameters: OpenAPIParameter[]
  requestBody?: OpenAPIRequestBody
  responses: Record<string, OpenAPIResponse>
  servers?: Array<{
    url: string
    description?: string
  }>
  security?: any[]
  deprecated?: boolean
  document?: OpenAPIDocument
}

/**
 * 接口列表项
 */
export interface EndpointListItem {
  path: string
  method: string
  summary?: string
  description?: string
  tags?: string[]
  deprecated?: boolean
  operationId?: string
}

/**
 * 文档统计信息
 */
export interface DocumentStats {
  title: string
  version: string
  description?: string
  endpointCount: number
  operationCounts: {
    get: number
    post: number
    put: number
    delete: number
    patch: number
    head: number
    options: number
    trace: number
  }
  tagCounts: Record<string, number>
  schemaCount?: number
}

/**
 * 文档验证结果
 */
export interface DocumentValidation {
  valid: boolean
  errors: string[]
  warnings: string[]
}

/**
 * 导出格式选项
 */
export interface ExportFormat {
  format: "json" | "yaml" | "markdown"
}

/**
 * 搜索过滤器
 */
export interface SearchFilter {
  query?: string
  tags?: string[]
  methods?: string[]
  includeDeprecated?: boolean
  pathPattern?: string
}
