/**
 * OpenAPI 3.0 type definitions (兼容 Swagger 2.0)
 */

// 主要导出 OpenAPI 3.0 类型
export * from "./openapi"

import { ApiEndpoint } from "./api.js"
// 同时导出兼容的类型别名
import {
  OpenAPIDocument,
  OpenAPIInfo,
  OpenAPIOperation,
  OpenAPIParameter,
  OpenAPIPathItem,
  OpenAPIRequestBody,
  OpenAPIResponse,
  SchemaProperty,
} from "./openapi"

// 导出兼容的类型
export {
  OpenAPIParameter as SwaggerParameter,
  OpenAPIResponse as SwaggerResponse,
  OpenAPIOperation as SwaggerOperation,
  OpenAPIPathItem as SwaggerPathItem,
  OpenAPIInfo as SwaggerInfo,
  OpenAPIDocument as SwaggerDocument,
  OpenAPIRequestBody as SwaggerRequestBody,
  ApiEndpoint,
  SchemaProperty,
}
