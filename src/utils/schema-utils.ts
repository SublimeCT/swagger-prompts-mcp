import type { JSONSchema } from "../types/api.js"

/**
 * Schema 工具类
 */
export class SchemaUtils {
  /**
   * 深度复制对象
   */
  static deepClone<T>(obj: T): T {
    if (obj === null || typeof obj !== "object") {
      return obj
    }

    if (obj instanceof Date) {
      return new Date(obj.getTime()) as any
    }

    if (Array.isArray(obj)) {
      return obj.map((item) => SchemaUtils.deepClone(item)) as any
    }

    if (typeof obj === "object") {
      const cloned = {} as any
      for (const key in obj) {
        if (Object.hasOwn(obj, key)) {
          cloned[key] = SchemaUtils.deepClone(obj[key])
        }
      }
      return cloned
    }

    return obj
  }

  /**
   * 合并多个 Schema
   */
  static mergeSchemas(schemas: JSONSchema[]): JSONSchema {
    const merged: JSONSchema = {
      type: "object",
      properties: {},
      required: [],
    }

    for (const schema of schemas) {
      // 合并类型
      if (schema.type && schema.type !== merged.type) {
        if (merged.type === "object") {
          merged.type = schema.type
        }
      }

      // 合并属性
      if (schema.properties) {
        Object.assign(merged.properties!, schema.properties)
      }

      // 合并必需字段
      if (schema.required) {
        merged.required?.push(...schema.required)
      }

      // 合并其他字段
      if (schema.description) merged.description = schema.description
      if (schema.example) merged.example = schema.example
      if (schema.enum) merged.enum = schema.enum
      if (schema.format) merged.format = schema.format
      if (schema.nullable !== undefined) merged.nullable = schema.nullable
    }

    // 去重必需字段
    if (merged.required) {
      merged.required = [...new Set(merged.required)]
    }

    return merged
  }

  /**
   * 检查是否为简单类型
   */
  static isSimpleType(type?: string): boolean {
    return (
      type === "string" ||
      type === "number" ||
      type === "integer" ||
      type === "boolean" ||
      type === "null"
    )
  }

  /**
   * 获取 Schema 的显示类型
   */
  static getDisplayType(schema: JSONSchema): string {
    let type = schema.type || "unknown"

    if (schema.nullable) {
      type += " | null"
    }

    if (schema.enum) {
      const enumValues = schema.enum.map((v: any) => (typeof v === "string" ? `"${v}"` : String(v)))
      type = `${type} (enum: ${enumValues.join(" | ")})`
    }

    if (schema.format) {
      type += ` (${schema.format})`
    }

    if (schema.const !== undefined) {
      const constValue =
        typeof schema.const === "string" ? `"${schema.const}"` : String(schema.const)
      type = `${type} (const: ${constValue})`
    }

    return type
  }

  /**
   * 获取 Schema 的默认值
   */
  static getDefaultValue(schema: JSONSchema): any {
    if (schema.default !== undefined) {
      return schema.default
    }

    if (schema.const !== undefined) {
      return schema.const
    }

    // 根据类型提供默认值
    switch (schema.type) {
      case "string":
        return schema.enum ? schema.enum[0] : ""
      case "number":
      case "integer":
        return 0
      case "boolean":
        return false
      case "array":
        return []
      case "object":
        return {}
      default:
        return null
    }
  }

  /**
   * 验证 Schema 是否有效
   */
  static validateSchema(schema: any): { valid: boolean; errors: string[] } {
    const errors: string[] = []

    if (!schema || typeof schema !== "object") {
      errors.push("Schema must be an object")
      return { valid: false, errors }
    }

    if (!schema.type && !schema.$ref && !schema.allOf && !schema.oneOf && !schema.anyOf) {
      errors.push("Schema must have one of: type, $ref, allOf, oneOf, anyOf")
    }

    if (schema.type === "object" && schema.properties) {
      for (const [propName, propSchema] of Object.entries(schema.properties)) {
        const validation = SchemaUtils.validateSchema(propSchema)
        if (!validation.valid) {
          errors.push(`Invalid property "${propName}": ${validation.errors.join(", ")}`)
        }
      }
    }

    if (schema.type === "array" && schema.items) {
      const validation = SchemaUtils.validateSchema(schema.items)
      if (!validation.valid) {
        errors.push(`Invalid items: ${validation.errors.join(", ")}`)
      }
    }

    return { valid: errors.length === 0, errors }
  }

  /**
   * 转换 Schema 为示例值
   */
  static generateExample(schema: JSONSchema | JSONSchema[], depth: number = 0): any {
    // 处理数组形式的 schema
    if (Array.isArray(schema)) {
      return schema.length > 0 ? SchemaUtils.generateExample(schema[0], depth) : null
    }

    if (depth > 3) {
      return schema.type === "array" ? [] : schema.type === "object" ? {} : null
    }

    // 使用示例值
    if (schema.example !== undefined) {
      return schema.example
    }

    // 使用常量值
    if (schema.const !== undefined) {
      return schema.const
    }

    // 使用枚举值
    if (schema.enum && schema.enum.length > 0) {
      return schema.enum[0]
    }

    // 使用默认值
    if (schema.default !== undefined) {
      return schema.default
    }

    switch (schema.type) {
      case "string":
        if (schema.format === "date-time") {
          return "2024-01-01T00:00:00.000Z"
        } else if (schema.format === "date") {
          return "2024-01-01"
        } else if (schema.format === "email") {
          return "example@example.com"
        } else if (schema.format === "uri") {
          return "https://example.com"
        } else if (schema.format === "uuid") {
          return "550e8400-e29b-41d4-a716-446655440000"
        } else {
          return "example"
        }

      case "number":
      case "integer":
        if (schema.minimum !== undefined) {
          return schema.minimum
        } else if (schema.maximum !== undefined) {
          return Math.min(schema.maximum, 100)
        }
        return schema.type === "integer" ? 1 : 1.0

      case "boolean":
        return true

      case "array":
        if (schema.items) {
          const items = Array.isArray(schema.items) ? schema.items[0] : schema.items
          const itemExample = SchemaUtils.generateExample(items, depth + 1)
          return [itemExample]
        }
        return []

      case "object": {
        const obj: any = {}
        if (schema.properties) {
          for (const [key, propSchema] of Object.entries(schema.properties)) {
            obj[key] = SchemaUtils.generateExample(propSchema as JSONSchema, depth + 1)
          }
        }
        return obj
      }

      case "null":
        return null

      default:
        return null
    }
  }

  /**
   * 计算 Schema 的复杂度
   */
  static getComplexity(schema: JSONSchema): number {
    let complexity = 0

    // 基础类型分数
    if (SchemaUtils.isSimpleType(schema.type)) {
      complexity = 1
    } else {
      complexity = schema.type === "array" ? 2 : 3
    }

    // 属性增加复杂度
    if (schema.properties) {
      complexity += Object.keys(schema.properties).length
    }

    // 嵌套增加复杂度
    if (schema.items) {
      const items = Array.isArray(schema.items) ? schema.items[0] : schema.items
      complexity += SchemaUtils.getComplexity(items)
    }

    if (schema.properties) {
      for (const prop of Object.values(schema.properties)) {
        complexity += SchemaUtils.getComplexity(prop)
      }
    }

    // 组合模式增加复杂度
    if (schema.allOf) {
      complexity += schema.allOf.length * 2
    }

    if (schema.oneOf || schema.anyOf) {
      complexity += ((schema.oneOf || schema.anyOf) as any[])?.length * 2
    }

    return complexity
  }

  /**
   * 简化 Schema（移除元数据）
   */
  static simplifySchema(schema: JSONSchema): JSONSchema {
    const simplified: any = {
      type: schema.type,
    }

    if (schema.description) simplified.description = schema.description
    if (schema.properties) {
      simplified.properties = {}
      for (const [key, value] of Object.entries(schema.properties)) {
        simplified.properties[key] = SchemaUtils.simplifySchema(value)
      }
    }
    if (schema.required) simplified.required = [...schema.required]
    if (schema.items) {
      const items = Array.isArray(schema.items) ? schema.items[0] : schema.items
      simplified.items = SchemaUtils.simplifySchema(items)
    }
    if (schema.enum) simplified.enum = [...schema.enum]
    if (schema.default !== undefined) simplified.default = schema.default
    if (schema.$ref) simplified.$ref = schema.$ref

    return simplified
  }
}
