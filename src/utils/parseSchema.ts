import $RefParser from "@apidevtools/json-schema-ref-parser"
import type { OpenAPIDocument } from "../types/openapi.js"

/**
 * 递归解析指定的 Schema，生成完整的 JSON Schema
 */
export async function parseSchema(document: OpenAPIDocument, schemaName: string): Promise<string> {
  // 检查文档中是否有 components.schemas (OpenAPI 3.0) 或 definitions (Swagger 2.0)
  const schemas = (document.components?.schemas || document.definitions) as Record<string, any>

  if (!schemas) {
    throw new Error("文档中未找到 schemas 或 definitions")
  }

  // 查找指定的 Schema
  const schema = schemas[schemaName]
  if (!schema) {
    const availableSchemas = Object.keys(schemas)
    throw new Error(
      `Schema "${schemaName}" 不存在。\n可用的 Schema: ${availableSchemas.join(", ")}`,
    )
  }

  try {
    // 使用 json-schema-ref-parser 解析所有 $ref 引用
    // 将文档作为根，这样能解析所有内部引用
    const dereferencedSchema = await $RefParser
      .dereference(document, {
        resolve: {
          // 解析文档内部的引用
          internal: true,
        },
        dereference: {
          // 解析循环引用
          circular: true,
        },
      })
      .then((doc: any) => {
        // 从完整的文档中提取指定的 schema
        if (doc.definitions?.[schemaName]) {
          return doc.definitions[schemaName]
        } else if (doc.components?.schemas?.[schemaName]) {
          return doc.components.schemas[schemaName]
        }
        throw new Error(`Schema "${schemaName}" 未找到`)
      })

    // 生成中文说明
    let result = `# Schema: ${schemaName}\n\n`

    // 添加 Schema 说明
    if (dereferencedSchema.title) {
      result += `**标题：** ${dereferencedSchema.title}\n\n`
    }
    if (dereferencedSchema.description) {
      result += `**描述：** ${dereferencedSchema.description}\n\n`
    }

    // 添加类型信息
    result += `**类型：** ${dereferencedSchema.type || "object"}\n\n`

    // 格式化 JSON Schema
    const formattedSchema = JSON.stringify(dereferencedSchema, null, 2)

    result += `## 完整 JSON Schema\n\n`
    result += "```json\n"
    result += formattedSchema
    result += "\n```\n\n"

    // 如果是对象类型，添加属性说明
    if (dereferencedSchema.type === "object" && dereferencedSchema.properties) {
      result += "## 属性说明\n\n"

      const properties = Object.entries(dereferencedSchema.properties)
      const required = Array.isArray(dereferencedSchema.required) ? dereferencedSchema.required : []

      for (const [propName, propSchema] of properties) {
        const schema = propSchema as any
        const isRequired = required.includes(propName)
        result += `### ${propName}\n\n`
        result += `- **类型：** ${schema.type || "any"}\n`
        if (schema.format) {
          result += `- **格式：** ${schema.format}\n`
        }
        if (isRequired) {
          result += `- **必需：** 是\n`
        }
        if (schema.description) {
          result += `- **描述：** ${schema.description}\n`
        }
        if (schema.enum) {
          result += `- **枚举值：** ${schema.enum.join(", ")}\n`
        }
        result += "\n"
      }
    }

    // 如果是数组类型，添加元素说明
    if (dereferencedSchema.type === "array" && dereferencedSchema.items) {
      result += "## 数组元素\n\n"
      const items = dereferencedSchema.items as any
      result += `**元素类型：** ${items.type || "any"}\n\n`
      if (items.description) {
        result += `**描述：** ${items.description}\n\n`
      }
    }

    return result
  } catch (error) {
    throw new Error(`解析 Schema "${schemaName}" 时出错: ${(error as Error).message}`)
  }
}
