import type {
  ApiEndpoint,
  EndpointListItem,
  OpenAPIDocument,
  OpenAPIOperation,
  OpenAPIPathItem,
} from "../types/api.js"
import { fetchSwagger } from "../utils/fetchSwagger.js"

/**
 * API 解析器核心类
 */
export class ApiParser {
  private document: OpenAPIDocument | null = null
  private dereferencedDocument: any = null

  /**
   * 加载 OpenAPI 文档
   */
  async loadDocument(urlOrPath: string): Promise<OpenAPIDocument> {
    if (urlOrPath.startsWith("http://") || urlOrPath.startsWith("https://")) {
      // 从 URL 加载
      this.document = await fetchSwagger(urlOrPath)
    } else {
      // 从本地文件加载
      const { readFileSync } = await import("node:fs")
      const { resolve } = await import("node:path")
      const content = readFileSync(resolve(urlOrPath), "utf-8")
      this.document = JSON.parse(content)
    }

    // 验证文档
    this.validateDocument(this.document!)

    return this.document!
  }

  /**
   * 设置文档对象
   */
  setDocument(document: OpenAPIDocument): void {
    this.document = document
    this.validateDocument(document)
  }

  /**
   * 验证文档格式
   */
  private validateDocument(doc: OpenAPIDocument): void {
    if (!doc.openapi) {
      throw new Error('Missing "openapi" field in document')
    }

    if (!doc.info || !doc.info.title || !doc.info.version) {
      throw new Error('Missing required "info" field in document')
    }

    if (!doc.paths || typeof doc.paths !== "object") {
      throw new Error('Missing or invalid "paths" field in document')
    }
  }

  /**
   * 获取所有接口列表
   */
  listEndpoints(): EndpointListItem[] {
    if (!this.document) {
      throw new Error("No document loaded. Call loadDocument() or setDocument() first.")
    }

    const endpoints: EndpointListItem[] = []
    const paths = this.document.paths

    for (const [path, pathItem] of Object.entries(paths)) {
      const methods = this.getMethodsFromPathItem(pathItem)

      for (const { method, operation } of methods) {
        // 检查是否包含 deprecated（根据配置决定是否跳过）
        const isDeprecated = operation.deprecated || false

        endpoints.push({
          path,
          method,
          summary: operation.summary,
          description: operation.description,
          tags: operation.tags || [],
          operationId: operation.operationId,
          deprecated: isDeprecated,
        })
      }
    }

    // 按路径和方法排序
    return endpoints.sort((a, b) => {
      const pathCompare = a.path.localeCompare(b.path)
      if (pathCompare !== 0) return pathCompare
      return a.method.localeCompare(b.method)
    })
  }

  /**
   * 根据路径和方法获取接口信息
   */
  getEndpoint(path: string, method: string): ApiEndpoint | null {
    if (!this.document) {
      throw new Error("No document loaded. Call loadDocument() or setDocument() first.")
    }

    const pathItem = this.document.paths[path]
    if (!pathItem) {
      return null
    }

    const operation = pathItem[method.toLowerCase() as keyof OpenAPIPathItem] as OpenAPIOperation
    if (!operation) {
      return null
    }

    return this.createEndpointObject(path, method, operation, pathItem)
  }

  /**
   * 根据操作ID获取接口信息
   */
  getEndpointByOperationId(operationId: string): ApiEndpoint | null {
    if (!this.document) {
      throw new Error("No document loaded. Call loadDocument() or setDocument() first.")
    }

    for (const [path, pathItem] of Object.entries(this.document.paths)) {
      const methods = this.getMethodsFromPathItem(pathItem)

      for (const { method, operation } of methods) {
        if (operation.operationId === operationId) {
          return this.createEndpointObject(path, method, operation, pathItem)
        }
      }
    }

    return null
  }

  /**
   * 根据标签获取接口列表
   */
  getEndpointsByTag(tag: string): ApiEndpoint[] {
    if (!this.document) {
      throw new Error("No document loaded. Call loadDocument() or setDocument() first.")
    }

    const endpoints: ApiEndpoint[] = []

    for (const [path, pathItem] of Object.entries(this.document.paths)) {
      const methods = this.getMethodsFromPathItem(pathItem)

      for (const { method, operation } of methods) {
        if (operation.tags?.includes(tag)) {
          endpoints.push(this.createEndpointObject(path, method, operation, pathItem))
        }
      }
    }

    return endpoints
  }

  /**
   * 从路径项提取方法
   */
  private getMethodsFromPathItem(
    pathItem: OpenAPIPathItem,
  ): Array<{ method: string; operation: OpenAPIOperation }> {
    const methods: Array<{ method: string; operation: OpenAPIOperation }> = []

    const httpMethods = ["get", "post", "put", "patch", "delete", "head", "options", "trace"]

    for (const method of httpMethods) {
      const operation = pathItem[method as keyof OpenAPIPathItem] as OpenAPIOperation
      if (operation) {
        methods.push({ method, operation })
      }
    }

    return methods
  }

  /**
   * 创建接口对象
   */
  private createEndpointObject(
    path: string,
    method: string,
    operation: OpenAPIOperation,
    pathItem: OpenAPIPathItem,
  ): ApiEndpoint {
    // 合并路径级和操作级参数
    const parameters = [...(pathItem.parameters || []), ...(operation.parameters || [])]

    return {
      path,
      method,
      operation,
      parameters,
      requestBody: operation.requestBody,
      responses: operation.responses,
      servers: operation.servers,
      security: operation.security,
      deprecated: operation.deprecated || false,
    }
  }

  /**
   * 解析引用
   */
  async resolveReferences(): Promise<void> {
    if (!this.document) {
      throw new Error("No document loaded. Call loadDocument() or setDocument() first.")
    }

    const $RefParser = await import("@apidevtools/json-schema-ref-parser")

    try {
      console.error("[INFO] Resolving JSON Schema references...")
      this.dereferencedDocument = await $RefParser.dereference(this.document, {
        mutateInputSchema: false,
        continueOnError: true,
        resolve: {
          external: false,
        },
      })
      console.error("[INFO] JSON Schema references resolved successfully")
    } catch (error) {
      console.error("[ERROR] Failed to resolve references:", error)
      throw error
    }
  }

  /**
   * 获取解析后的文档
   */
  getDereferencedDocument(): any {
    return this.dereferencedDocument || this.document
  }

  /**
   * 获取原始文档
   */
  getOriginalDocument(): OpenAPIDocument | null {
    return this.document
  }
}
