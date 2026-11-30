# VibeDev Specs MCP：架构进度增强版

[English](README.md) | 简体中文

一个从需求到代码实现的 MCP 工作流服务。在需求设计时绘制功能架构图，将开发任务关联到图中的模块和调用关系，每完成一个任务，就展示本次改动的位置与整体进度。

本仓库基于作者 **yinwm** 发布的 `vibedev-specs-mcp@0.1.4` npm 包恢复并扩展，不包含原仓库的 Git 历史。恢复时原 GitHub 仓库不可访问；原包的作者和许可证元数据予以保留。

## 功能

- 五阶段工作流：目标确认 → 需求收集 → 技术设计 → 任务拆分 → 代码执行。
- 设计阶段先生成架构基线，任务规划阶段建立任务与节点、连线的映射。
- 每次更新任务，生成带进度和本次改动高亮的 Mermaid 图。
- 多个任务共用一个模块时，只有全部关联任务完成，模块才显示完成。
- 使用 JSON 保存架构和任务状态，供 AI 在新聊天中读取并恢复。
- 保留原有 9 个工具，增加 `vibedev_specs_architecture_progress`。

## 安装与构建

需要 Node.js 18 或以上版本、npm，以及此仓库的访问权限。

```bash
git clone git@github.com:ChangBinHu/vibedev-specs-mcp.git
cd vibedev-specs-mcp
npm ci
npm run build
```

本增强版尚未作为独立 npm 包发布。`npx vibedev-specs-mcp@latest` 获取的是原包，不会启用这里的增强功能。

## 配置 MCP 客户端

在支持 stdio MCP 的客户端配置中，将启动命令指向本仓库构建后的入口。以下为 JSON 配置示例，将路径替换为你本机的**绝对路径**：

```json
{
  "mcpServers": {
    "vibedev-specs": {
      "command": "node",
      "args": ["/absolute/path/to/vibedev-specs-mcp/dist/index.js"]
    }
  }
}
```

如果客户端无法找到 `node`，使用 `command -v node` 查询路径，并将其填入 `command`。保存配置后重连或重启 MCP 服务，工具列表应包含 10 个工具。不同客户端的配置文件位置和格式可能不同。

## 如何使用

可以向 AI 提出：

> 使用 VibeDev Specs 开发这个需求。先生成技术方案和改动架构图，将每个开发任务映射到模块与连线，每完成一个任务就展示对应改动和验证结果。

工作流如下：

1. **确认目标和需求**：明确范围，生成 `requirements.md`。
2. **设计方案**：生成 `design.md`、架构基线及固定节点/连线编号。
3. **拆分任务**：生成 `tasks.md`，把每个可执行的末级任务映射到节点或连线。
4. **执行任务**：开始时标为进行中；完成并验证后更新状态、保存文件并在聊天中展示架构图。
5. **恢复进度**：读取已有状态，结合任务清单、代码和验证结果核对后继续。

默认执行模板要求一次执行一个任务，完成后交由用户查看。设计和任务规划也保留原有的确认步骤；具体交互由 AI 客户端执行。

生成的需求目录：

```text
.vibedev/specs/<feature_name>/
├── requirements.md   # 需求说明
├── design.md         # 技术方案及架构设计
├── tasks.md          # 任务清单与映射
├── architecture.json # 可恢复的架构和任务状态
└── architecture.md   # 当前架构进度图
```

## 架构图如何表达进度

| 表达方式 | 含义 |
| --- | --- |
| 绿色节点 | 全部关联任务已完成 |
| 黄色节点 | 部分完成或正在进行 |
| 灰色节点 | 待完成或仅作为背景，文字标签区分两者 |
| 蓝色描边或连线 | 最近更新的任务所涉及的范围，与完成状态独立 |
| 连线文字 | 标注待完成、进行中、已完成或背景 |

[查看完整架构图示例](examples/architecture.md)。示例使用模拟数据，不代表真实需求已完成。

## 架构进度工具示例

调用 `vibedev_specs_architecture_progress`，传入当前 `state` 和可选的任务 `update`：

```json
{
  "state": {
    "version": 1,
    "nodes": [
      {"id": "api", "label": "聊天接口"},
      {"id": "quota", "label": "额度校验"}
    ],
    "edges": [
      {"id": "check", "from": "api", "to": "quota", "label": "校验额度"}
    ],
    "tasks": [
      {
        "id": "1.1",
        "title": "实现额度校验",
        "node_ids": ["quota"],
        "edge_ids": ["check"],
        "status": "pending"
      }
    ]
  },
  "update": {
    "task_id": "1.1",
    "status": "in_progress"
  }
}
```

完成时将 `status` 改为 `completed`，并填写 `evidence`，说明实际执行的验证及其限制。允许的状态为 `pending`、`in_progress` 和 `completed`。不传 `update` 时，只校验和渲染当前状态。

返回字段包括：

- `state`：更新后的状态，由 AI 客户端写入 `architecture.json`。
- `markdown`：进度说明和 Mermaid 代码块，保存为 `architecture.md` 并在聊天中展示。
- `mermaid`：单独的图表代码。
- `node_status`、`edge_status`：节点和连线的聚合状态。
- `focus`、`completed_tasks`：本次任务范围和已完成任务数量。

节点、连线和任务 ID 应保持稳定；每个可执行任务至少关联一个节点或连线。父级汇总任务不计入进度，背景元素可以不关联任务。

## 能力边界

- MCP 工具负责校验、状态计算和图表生成；项目文件读写与代码执行由 AI 客户端完成。
- 完成证据由调用者提供，工具不会自行运行测试或验证证据真实性。
- `tasks.md` 与架构文件之间没有跨文件事务；中断后应核对状态，不能仅凭勾选认定完成。
- Mermaid 的显示与布局取决于客户端。无法渲染时，AI 应提供图表代码及改动模块、连线的文字说明。

## 工具列表

| 工具 | 用途 |
| --- | --- |
| `vibedev_specs_workflow_start` | 启动工作流 |
| `vibedev_specs_goal_confirmed` | 确认功能目标 |
| `vibedev_specs_requirements_start` | 开始需求收集 |
| `vibedev_specs_requirements_confirmed` | 确认需求完成 |
| `vibedev_specs_design_start` | 开始技术设计 |
| `vibedev_specs_design_confirmed` | 确认技术设计 |
| `vibedev_specs_tasks_start` | 开始任务规划 |
| `vibedev_specs_tasks_confirmed` | 确认任务规划 |
| `vibedev_specs_execute_start` | 开始执行任务 |
| `vibedev_specs_architecture_progress` | 更新并展示架构进度 |

## 开发与定制

```bash
npm run dev    # 从 TypeScript 源码启动
npm run build  # 构建 dist
npm test       # 构建，并运行单元测试与 stdio MCP 集成测试
```

| 路径 | 用途 |
| --- | --- |
| `templates/gen-design.md` | 技术方案与架构基线要求 |
| `templates/gen-tasks.md` | 任务拆分与架构映射要求 |
| `templates/execute-task.md` | 任务执行、验证和图表展示要求 |
| `src/tools/architecture.ts` | 状态校验、聚合与 Mermaid 生成 |
| `src/server.ts` | MCP 工具注册与调用分发 |
| `tests/` | 自动化验证 |

设计阶段默认使用 [指定技术方案模板](templates/technical-design.md)，按背景与目标、方案设计、数据模型、接口、任务拆分、测试、上线节奏、回滚、上线 CheckList、待确认这十节生成；架构进度图放在 2.2 节。模板原文单独保存，设计工具会把全文返回给 AI，无需访问本机下载目录。需要调整格式时修改 `templates/technical-design.md`，流程约束位于 `templates/gen-design.md`。更多说明见 [架构进度文档](docs/architecture-progress.md)。

## 来源与许可证

原包作者：yinwm。原包 `package.json` 声明许可证为 MIT；本仓库保留该声明和原作者信息。此版本为基于 npm 包恢复的独立扩展，不表示原作者维护或认可了新增功能。
