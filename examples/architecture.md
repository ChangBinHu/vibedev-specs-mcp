# 架构进度示例（模拟数据）

已完成 1/2 个任务。蓝色描边/连线表示本次任务范围；绿色为完成，黄色为部分完成或进行中，灰色为待完成或背景。

```mermaid
flowchart LR
  N0["聊天接口 · 背景"]
  N1["聊天服务 · 背景"]
  N2["额度校验 · 已完成 · 本次"]
  N3["Redis · 已完成 · 本次"]
  N4["模型调用 · 待完成"]
  N0 -->|"请求 · 背景"| N1
  N1 -->|"校验额度 · 已完成 · 本次"| N2
  N2 -->|"读取额度 · 已完成 · 本次"| N3
  N1 -->|"生成回复 · 待完成"| N4
  style N0 fill:#f8fafc,color:#111827,stroke:#64748b,stroke-width:1px
  style N1 fill:#f8fafc,color:#111827,stroke:#64748b,stroke-width:1px
  style N2 fill:#dcfce7,color:#111827,stroke:#2563eb,stroke-width:3px
  style N3 fill:#dcfce7,color:#111827,stroke:#2563eb,stroke-width:3px
  style N4 fill:#f3f4f6,color:#111827,stroke:#64748b,stroke-width:1px
  linkStyle 0 stroke:#64748b,stroke-width:1px
  linkStyle 1 stroke:#2563eb,stroke-width:3px
  linkStyle 2 stroke:#2563eb,stroke-width:3px
  linkStyle 3 stroke:#64748b,stroke-width:1px
```

本次任务：1 实现额度校验
验证说明（执行者提供）：演示数据：实际需求执行时必须填写真实验证结果
