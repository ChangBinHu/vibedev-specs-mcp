# 任务与架构图联动

开发副本来自本机 npm 缓存 0.1.4，保留原始包；无上游 Git 历史。

新增 MCP 工具 `vibedev_specs_architecture_progress`。参数为 `state` 和可选 `update`；返回 JSON 包含 state、markdown、mermaid、节点/连线状态和完成任务数。完整 schema 由 tools/list 提供。工作流模板已接入设计、任务拆分和执行阶段。

工具不读写项目文件：AI 客户端读取需求目录内 architecture.json，把返回 state 保存回该文件，把 markdown 保存为 architecture.md，并在聊天中展示。任务和图状态写入不是跨文件事务；中断恢复须核对 tasks.md 与代码/测试。完成证据由调用者提供，不代表工具运行了测试。相同节点关联多个任务时，全部完成才显示绿色；蓝色描边表示最近更新任务，黄色表示部分完成/进行中。节点和边均可独立关联任务。

## 开发与使用

```sh
npm install
npm test
node /Users/zyb/projects/vibedev-specs-mcp/dist/index.js
```

将需要使用此副本的 MCP 客户端启动命令改为 node，args 为以上 dist/index.js 的绝对路径，重连 MCP 后可见第 10 个工具。原缓存、原 MCP 配置不会被开发脚本修改。

## 验证

Node 测试覆盖共享节点、连线高亮、恢复、重开、证据校验、错误引用、标签转义和真实 stdio MCP 调用。示例输出见 examples/architecture.md；Mermaid 的实际展示依赖客户端渲染支持。
