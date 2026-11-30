# Architecture Progress Implementation Plan

Goal: Show stable architecture diagrams and highlight the nodes and edges changed by each completed task.
Architecture: A stateless MCP tool validates a graph and task state, applies an optional update and returns updated state plus deterministic Mermaid. The coding agent persists architecture.json and architecture.md beside tasks.md. Completion evidence is agent-reported, not independently proven by the server.
Tech stack: TypeScript, existing MCP SDK, Node test runner.

1. Add failing tests in tests/architecture.test.mjs for shared nodes, edge mapping, evidence, invalid references, escaping, state round trips and MCP registration.
2. Implement src/tools/architecture.ts; register in src/server.ts.
3. Extend design/tasks/execute templates with stable IDs, persistence and inline display; document schema and usage.
4. Run npm test and a stdio MCP smoke test, inspect diff, configure Codex to launch the local build with backup.

Design: pending/in_progress/completed statuses; shared elements complete only when all mapped tasks complete; blue outline marks current task independently of status fill. Unmapped elements are context. Leaf tasks only, evidence required for completed tasks. No UI dependency or automatic server file writes.

Source: recovered npm package vibedev-specs-mcp 0.1.4; upstream unavailable. No upstream Git history.
