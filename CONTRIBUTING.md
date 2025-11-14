# 贡献指南

感谢您对 Swagger Prompts MCP 项目的关注！我们欢迎各种形式的贡献。

## 开发环境设置

### 前置要求

- Node.js 18 或更高版本
- pnpm 10 或更高版本

### 安装步骤

1. Fork 项目到您的 GitHub 账户
2. 克隆您的 fork：
   ```bash
   git clone git@github.com:SublimeCT/swagger-prompts-mcp.git
   cd swagger-prompts-mcp
   ```
3. 安装依赖：
   ```bash
   pnpm install
   ```
4. 构建项目：
   ```bash
   pnpm build
   ```

## 开发流程

### 代码规范

项目使用 [Biome](https://biomejs.dev/) 进行代码格式化和 linting：

- 使用 2 个空格缩进
- 不使用分号
- 使用双引号
- VSCode 配置了保存时自动格式化

### 可用脚本

- `pnpm dev` - 开发模式（使用 FastMCP）
- `pnpm build` - 构建项目
- `pnpm start` - 生产模式运行
- `pnpm lint` - 运行 Biome 检查并修复
- `pnpm lint:check` - 仅检查，不修复
- `pnpm format` - 格式化代码
- `pnpm test` - 运行测试
- `pnpm inspect` - 使用 MCP Inspector 调试

### 提交规范

使用 [Conventional Commits](https://www.conventionalcommits.org/) 规范：

- `feat:` - 新功能
- `fix:` - 修复 bug
- `docs:` - 文档更新
- `style:` - 代码格式化（不影响功能）
- `refactor:` - 代码重构
- `test:` - 测试相关
- `chore:` - 构建工具或依赖更新

示例：
```
feat: 添加 CLI 工具支持
fix: 修复路径前缀解析问题
docs: 更新 README
```

## Pull Request 流程

1. 创建新分支：
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. 提交您的更改：
   ```bash
   git add .
   git commit -m "feat: 添加新功能"
   ```

3. 推送到您的 fork：
   ```bash
   git push origin feature/your-feature-name
   ```

4. 在 GitHub 上创建 Pull Request

### PR 要求

- 标题清晰描述更改内容
- 提交信息遵循规范
- 通过所有测试
- 代码风格符合项目规范
- 包含必要的文档更新

## 测试

运行测试确保您的更改不会破坏现有功能：

```bash
# 运行所有测试
pnpm test

# 运行特定测试
node test/test.mjs
```

## 报告问题

如果您发现了 bug，请：

1. 检查是否已有相关 issue
2. 创建新 issue，包含：
   - 问题描述
   - 复现步骤
   - 期望行为
   - 实际行为
   - 环境信息（Node.js 版本、操作系统等）

## 功能请求

提出新功能时，请：

1. 先检查是否已有相关讨论
2. 创建 issue 详细描述：
   - 功能的用途
   - 使用场景
   - 预期的实现方式
   - 是否愿意实现

## 开发提示

### 项目结构

```
src/
├── index.ts              # MCP 服务器主入口
├── cli.ts                # CLI 工具入口
├── core/                 # 核心模块
│   ├── api-parser.ts     # API 解析器
│   └── prompt-generator.ts # 提示词生成器
├── types/                # 类型定义
│   ├── api.ts            # API 相关类型
│   ├── openapi.ts        # OpenAPI 类型
│   ├── prompt.ts         # 提示词类型
│   ├── swagger.ts        # Swagger 类型
│   └── index.ts          # 类型导出
└── utils/                # 工具函数
    ├── fetchSwagger.ts   # 获取文档
    ├── parseApiEndpoints.ts # 解析 API 接口
    ├── parseOpenApiEndpoints.ts # 解析 OpenAPI 接口
    ├── parseSchema.ts    # 解析 Schema
    └── schema-utils.ts   # Schema 工具
```

### 调试技巧

1. 使用 MCP Inspector：
   ```bash
   pnpm inspect
   ```

2. 开发模式运行：
   ```bash
   pnpm dev
   ```

3. 直接运行 CLI：
   ```bash
   node dist/cli.js parse-endpoint -u <url> -p <path> -m <method>
   ```

## 许可证

通过贡献代码，您同意您的贡献将在 [MIT 许可证](LICENSE) 下发布。