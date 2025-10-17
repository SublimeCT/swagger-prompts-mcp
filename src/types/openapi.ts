/**
 * OpenAPI 3.0 type definitions
 */

export interface OpenAPIParameter {
  name: string
  in: "query" | "path" | "header" | "cookie"
  description?: string
  required?: boolean
  deprecated?: boolean
  allowEmptyValue?: boolean
  style?: "matrix" | "label" | "form" | "simple" | "spaceDelimited" | "pipeDelimited" | "deepObject"
  explode?: boolean
  allowReserved?: boolean
  schema?: {
    type?: string
    format?: string
    items?: {
      type?: string
      properties?: Record<string, any>
      items?: any
      $ref?: string
    }
    properties?: Record<string, any>
    required?: string[]
    $ref?: string
    allOf?: any[]
    oneOf?: any[]
    anyOf?: any[]
    not?: any
    additionalProperties?: any
    nullable?: boolean
    enum?: any[]
    default?: any
    example?: any
  }
  example?: any
  examples?: {
    [exampleName: string]: {
      summary?: string
      description?: string
      value?: any
      externalValue?: string
    }
  }
  content?: {
    [mediaType: string]: {
      schema?: any
      example?: any
      examples?: any
    }
  }
  // 兼容 Swagger 2.0 的字段
  type?: string
  format?: string
  items?: {
    type?: string
    properties?: Record<string, any>
    items?: any
    $ref?: string
  }
  collectionFormat?: string
  enum?: any[]
  default?: any
  maximum?: number
  minimum?: number
  maxLength?: number
  minLength?: number
  pattern?: string
  maxItems?: number
  minItems?: number
  uniqueItems?: boolean
  multipleOf?: number
}

export interface OpenAPIResponse {
  description: string
  headers?: {
    [headerName: string]: {
      description?: string
      required?: boolean
      deprecated?: boolean
      allowEmptyValue?: boolean
      style?:
        | "simple"
        | "matrix"
        | "label"
        | "form"
        | "spaceDelimited"
        | "pipeDelimited"
        | "deepObject"
      explode?: boolean
      allowReserved?: boolean
      schema?: any
      example?: any
      examples?: any
    }
  }
  content?: {
    [mediaType: string]: {
      schema?: {
        type?: string
        format?: string
        items?: {
          type?: string
          properties?: Record<string, any>
          items?: any
          $ref?: string
        }
        properties?: Record<string, any>
        required?: string[]
        $ref?: string
        allOf?: any[]
        oneOf?: any[]
        anyOf?: any[]
        not?: any
        additionalProperties?: any
        nullable?: boolean
        enum?: any[]
        default?: any
        example?: any
      }
      example?: any
      examples?: {
        [exampleName: string]: {
          summary?: string
          description?: string
          value?: any
          externalValue?: string
        }
      }
    }
  }
  links?: {
    [linkName: string]: {
      operationRef?: string
      operationId?: string
      parameters?: {
        [parameterName: string]: any
      }
      requestBody?: any
      description?: string
      server?: {
        url: string
        description?: string
        variables?: {
          [variableName: string]: {
            enum?: string[]
            default: string
            description?: string
          }
        }
      }
    }
  }
}

export interface OpenAPIRequestBody {
  description?: string
  content: {
    [mediaType: string]: {
      schema?: {
        type?: string
        format?: string
        items?: {
          type?: string
          properties?: Record<string, any>
          items?: any
          $ref?: string
        }
        properties?: Record<string, any>
        required?: string[]
        $ref?: string
        allOf?: any[]
        oneOf?: any[]
        anyOf?: any[]
        not?: any
        additionalProperties?: any
        nullable?: boolean
        enum?: any[]
        default?: any
        example?: any
      }
      example?: any
      examples?: {
        [exampleName: string]: {
          summary?: string
          description?: string
          value?: any
          externalValue?: string
        }
      }
      encoding?: {
        [propertyName: string]: {
          contentType?: string
          headers?: {
            [headerName: string]: any
          }
          style?: "form" | "spaceDelimited" | "pipeDelimited" | "deepObject"
          explode?: boolean
          allowReserved?: boolean
        }
      }
    }
  }
  required?: boolean
}

export interface OpenAPIOperation {
  tags?: string[]
  summary?: string
  description?: string
  operationId?: string
  parameters?: OpenAPIParameter[]
  requestBody?: OpenAPIRequestBody
  responses: {
    [statusCode: string]: OpenAPIResponse
  }
  callbacks?: {
    [callbackName: string]: {
      [callbackUrl: string]: {
        summary?: string
        description?: string
        parameters?: OpenAPIParameter[]
        requestBody?: OpenAPIRequestBody
        responses?: {
          [statusCode: string]: OpenAPIResponse
        }
        deprecated?: boolean
        security?: any[]
        servers?: Array<{
          url: string
          description?: string
          variables?: {
            [variableName: string]: {
              enum?: string[]
              default: string
              description?: string
            }
          }
        }>
      }
    }
  }
  deprecated?: boolean
  security?: any[]
  servers?: Array<{
    url: string
    description?: string
    variables?: {
      [variableName: string]: {
        enum?: string[]
        default: string
        description?: string
      }
    }
  }>
}

export interface OpenAPIPathItem {
  summary?: string
  description?: string
  get?: OpenAPIOperation
  put?: OpenAPIOperation
  post?: OpenAPIOperation
  delete?: OpenAPIOperation
  options?: OpenAPIOperation
  head?: OpenAPIOperation
  patch?: OpenAPIOperation
  trace?: OpenAPIOperation
  parameters?: OpenAPIParameter[]
  servers?: Array<{
    url: string
    description?: string
    variables?: {
      [variableName: string]: {
        enum?: string[]
        default: string
        description?: string
      }
    }
  }>
}

export interface OpenAPIInfo {
  title: string
  description?: string
  termsOfService?: string
  contact?: {
    name?: string
    url?: string
    email?: string
  }
  license?: {
    name: string
    url?: string
  }
  version: string
}

export interface OpenAPIServer {
  url: string
  description?: string
  variables?: {
    [variableName: string]: {
      enum?: string[]
      default: string
      description?: string
    }
  }
}

export interface OpenAPIComponents {
  schemas?: Record<string, any>
  responses?: Record<string, OpenAPIResponse>
  parameters?: Record<string, OpenAPIParameter>
  examples?: Record<string, any>
  requestBodies?: Record<string, OpenAPIRequestBody>
  headers?: Record<string, any>
  securitySchemes?: Record<string, any>
  links?: Record<string, any>
  callbacks?: Record<string, any>
}

export interface OpenAPIDocument {
  openapi?: string // OpenAPI 3.0
  swagger?: string // Swagger 2.0
  info: OpenAPIInfo
  host?: string // Swagger 2.0
  basePath?: string // Swagger 2.0
  schemes?: string[] // Swagger 2.0
  servers?: OpenAPIServer[]
  paths: Record<string, OpenAPIPathItem>
  components?: OpenAPIComponents // OpenAPI 3.0
  definitions?: Record<string, any> // Swagger 2.0
  security?: any[]
  tags?: Array<{
    name: string
    description?: string
    externalDocs?: {
      description?: string
      url: string
    }
  }>
  externalDocs?: {
    description?: string
    url: string
  }
}

// 保持向后兼容的别名
export interface SwaggerParameter extends OpenAPIParameter {}
export interface SwaggerResponse extends OpenAPIResponse {}
export interface SwaggerOperation extends OpenAPIOperation {}
export interface SwaggerPathItem extends OpenAPIPathItem {}
export interface SwaggerInfo extends OpenAPIInfo {}
export interface SwaggerDocument extends OpenAPIDocument {}

export interface SchemaProperty {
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
