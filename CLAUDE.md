# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Swagger Prompts MCP 是一个基于 FastMCP 框架构建的 MCP（Model Context Protocol）服务器，用于抓取和解析 Swagger/OpenAPI 文档，生成详细的中文 API 文档。

## Core Functionality

该工具提供四个主要功能：

1. **fetchSwagger**: 从指定 URL 获取 Swagger/OpenAPI JSON 文档
   - 支持自定义请求头和超时设置
   - 内置重试机制
   - 自动验证文档格式
   - 支持 Swagger 2.0 和 OpenAPI 3.0

2. **saveJsonData**: 将 Swagger JSON 数据保存到本地目录
   - 自动生成规范的文件名
   - 支持美化格式输出
   - 自动创建目录

3. **parseApiEndpoints**: 解析 API 端点并生成详细的中文 Markdown 文档
   - 使用 @apidevtools/json-schema-ref-parser 递归解析 $ref 引用
   - 生成完整的中文提示词
   - 支持复杂嵌套对象结构

4. **processSwaggerComplete**: 一键完成整个工作流程
   - 自动执行：获取 → 保存 → 解析
   - 实时进度报告

## Development Stack

- **TypeScript**: 主要开发语言
- **FastMCP**: MCP 服务器框架
- **Zod**: 参数验证
- **@apidevtools/json-schema-ref-parser**: JSON Schema 引用解析
- **esno**: TypeScript 运行时（开发环境）
- **pnpm**: 包管理器（版本 10.11.1）

## Development Commands

- `pnpm install`: 安装依赖
- `pnpm build`: 构建项目
- `pnpm dev`: 开发模式运行（使用 FastMCP）
- `pnpm inspect`: 使用 MCP Inspector 调试
- `pnpm start`: 生产模式运行
- `esno <file>.ts`: 直接运行 TypeScript 文件

## Key Features

### 中文支持
- 所有工具描述、提示和输出都使用中文
- 生成的 Markdown 文档为中文格式

### 引用解析
- 自动解析 $ref 引用，生成完整的文档
- 支持循环引用检测
- 降级处理机制

### MCP 标准兼容
- 基于 FastMCP 框架，完全符合 MCP 规范
- 使用 stdio 传输协议
- 支持工具注释和元数据

## Project Structure

```
swagger-prompts-mcp/
├── src/
│   ├── index.ts              # MCP 服务器主入口
│   ├── types/
│   │   ├── swagger.ts        # Swagger/OpenAPI 类型定义
│   │   └── index.ts          # 类型导出
│   └── utils/
│       ├── fetchSwagger.ts   # 获取 Swagger 文档
│       ├── saveJsonData.ts   # 保存 JSON 数据
│       └── parseApiEndpoints.ts # 解析 API 端点（使用 json-schema-ref-parser）
├── examples/
│   ├── example.ts            # 基础使用示例
│   ├── demo.mjs              # MCP 演示脚本
│   └── demo-complete.mjs     # 完整功能演示
├── test/
│   └── test.mjs              # MCP 服务器测试
├── dist/                     # 编译输出目录
├── .env.example              # 环境变量示例
├── config.example.json       # 配置文件示例
├── tsconfig.json            # TypeScript 配置
├── package.json             # 项目配置
└── README.md               # 项目文档
```

## Usage Examples

### Basic Usage
1. 使用 fetchSwagger 获取文档
2. 使用 saveJsonData 保存到本地
3. 使用 parseApiEndpoints 生成中文文档

### Complete Workflow
使用 processSwaggerComplete 一键完成所有操作

## Environment Variables

- `DEFAULT_SAVE_DIR`: 默认保存目录（./swagger-data）
- `LOG_LEVEL`: 日志级别（error, warn, info, debug）

## Testing

运行测试脚本验证功能：
```bash
node test/test.mjs
```

运行演示查看功能：
```bash
node examples/demo-complete.mjs
```

## Notes

- 项目以 stdio 形式提供 MCP 服务，不提供 HTTP 版本
- 所有输出和提示均为中文
- 使用 FastMCP 框架确保与 MCP 标准兼容