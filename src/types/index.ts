/**
 * 类型定义导出
 */

// 导出所有类型
export * from "./api.js"
export * from "./prompt.js"

// 导出 swagger 兼容类型（只导出兼容别名，避免重复导出）
export {
  ApiEndpoint,
  SchemaProperty,
  SwaggerDocument,
  SwaggerInfo,
  SwaggerOperation,
  SwaggerParameter,
  SwaggerPathItem,
  SwaggerRequestBody,
  SwaggerResponse,
} from "./swagger.js"
