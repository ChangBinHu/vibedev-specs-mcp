# [项目/需求名称]-技术方案

> 风格约束：
> 1. **少写段落，多用表格/伪码/图**。每个章节默认用结构化表达；禁止超过 3 行的纯文字描述。
> 2. **代码化表达**。伪码使用 `if/else`、`&&`、`||`、`!`、`==`、`!=`、`>=`、`<=`、`return`、`nil`、`""` 等程序员熟悉的语法；不要用数学符号（`∅ ∧ ∨ ¬ ⇒ ←` 等）。
> 3. **复杂图按功能模块拆分**。单图节点 > 12 或跨越 > 2 个业务域时，拆为「总览图 + 子图」，每张子图聚焦一个模块，子图之间通过命名或端口对齐。
> 4. **命名贴代码**。方案中出现的模块/函数/字段/常量/表名/接口路径，**一律使用代码仓库中已有的真实标识**（`package.Type.Method`、`tblXxx.column`、`DefineXxx`、`POST /service/xxx`），用反引号标注；新增实体需明确所属 package/文件路径。非代码层面的业务词放括号作注释（如 `sv_message.resolveStatusBar()（统一状态栏决策）`）。

---

## 一、背景与目标

一句话描述：解决 xxx 问题，达成 xxx 目标。

- **PRD**：[《xxx》](链接)
- **依赖方案**：[《xxx》](链接)

---

## 二、方案设计

### 2.1 试用人群

> 说明功能对哪些用户开放；若通过 AB 实验控制，附带实验参数与降级策略。

| 项 | 值 |
| --- | --- |
| 目标用户 | 版本 `>= N` && 语言 `∈ {zh-TW, en}` && 注册时长 `>= 7d` |
| 承载方式 | AB 实验 / 开关 / 白名单 |
| 实验名 | `C_xxx_vN`（如走 AB） |
| 过滤参数 | `current_lang, register_time, version` |
| 分组 | `Control` \| `Exp` |
| 互斥关系 | 互斥：`{实验A}`；不互斥：`{实验B}` |
| 异常降级 | `if ab == ERR: return Control` |

### 2.2 架构图

> 复杂场景按「总览 → 子图」拆；子图聚焦单个模块。

**2.2.1 总览**

```mermaid
flowchart LR
  M1[[M1 入口]] --> M2[[M2 决策]]
  M2 --> M3[[M3 执行]]
  M3 --> M4[[M4 下游消费]]
```

**2.2.2 M2 决策（子图，按需展开）**

```mermaid
flowchart TB
  In[入口] --> J{判定}
  J -->|cond1| A[分支A]
  J -->|cond2| B[分支B]
  A --> Out[(下游)]
  B --> Out
```

**2.2.3 M3 执行（子图，按需展开）**

```mermaid
flowchart TB
  Start --> Step1 --> Step2 --> End
```

> 子图之间通过**同名节点**（如 `Out` / `In`）或**显式端口**对齐，避免重绘全链路。

### 2.3 决策逻辑（伪码）

> 变量/字段名直接引用代码实体，方便读者跳转到实现。

```go
// 位置：service/sv_message/completion_stream.go
// 入参：user *tblUser, chat *tblChat, role *tblCharacter, ab AbGroup
// 出参：finalField string

func Resolve(user, chat, role, ab) string {
    if ab == AbGroupControl {
        return legacy(ctx)                     // ds_abtest.AbGroupControl
    }
    if chat.StatusBarUserCustom != "" {
        return chat.StatusBarUserCustom        // 用户 > 创作者 > 兜底
    }
    if chat.StatusBarUseCreator == 1 && role.StatusBar != "" {
        return role.StatusBar
    }
    return events.Extract(ctx)                 // 现网兜底
}
```

### 2.4 时序图

> 按「场景」拆分：每个典型链路（首发 / 重试 / 异步 / 降级）一张小图，避免所有 alt 分支堆一张图里。
> participant 命名使用代码中的 package/struct；消息文字使用真实函数名/接口路径，不写抽象动词。

**2.4.1 主链路（首发）**

```mermaid
sequenceDiagram
    participant App
    participant CTL as ctl_message
    participant SVC as sv_message
    participant DS as ds_chat / ds_character
    participant API as api_xxx

    App->>CTL: POST /service/message/completion-stream
    CTL->>SVC: CompletionStream(req)
    SVC->>DS: GetChatInfoByChatId / GetCharacter
    DS-->>SVC: tblChat, tblCharacter
    SVC->>SVC: Resolve()
    SVC->>API: Call(req{NewField})
    API-->>SVC: resp
    SVC-->>App: SSE(delta...)
```

**2.4.2 降级链路（对照组 / 异常）**

```mermaid
sequenceDiagram
    participant App
    participant SVC as sv_message
    participant API as api_xxx

    App->>SVC: CompletionStream(req)
    SVC->>SVC: ds_abtest.IsXxxEnabled() == false
    SVC->>API: LegacyCall(req)
    API-->>SVC: resp
    SVC-->>App: SSE
```

**2.4.3 异步补偿（按需）**

```mermaid
sequenceDiagram
    participant Timer as cron_xxx
    participant EX as Executor
    participant DS as ds_session_memory

    Timer->>EX: Scan(status=Pending)
    EX->>DS: LockBySessionId
    EX->>EX: Backfill()
    EX->>DS: CASUpdate(status=Done)
```

### 2.5 状态机（按需）

```mermaid
stateDiagram-v2
    [*] --> Init: -1
    Init --> Running: 0
    Running --> Done: 1
    Running --> Pending: 2
    Pending --> Retry: 3
    Retry --> Done: ok
    Retry --> Pending: fail
```

| 状态 | 值 | 触发条件 | 转入 |
| --- | --- | --- | --- |
| Init | -1 | create | Running |
| Running | 0 | start | Done / Pending |
| Done | 1 | ok | — |
| Pending | 2 | backfill | Retry |
| Retry | 3 | schedule | Done / Pending |

---

## 三、数据模型

> **写本节前必做**：用 `zyb-db-plugin` skill 摸清现状再动笔——拍脑袋写 DDL 容易撞上「字段已存在 / 索引重复 / 漏识别分表」。

### 3.1 现状摸底（执行后填本表）

调用 skill：`python3 ~/.claude/skills/zyb-db-plugin/scripts/query.py --db <db> "<sql>"`

| 检查项 | 用到的 SQL | 填什么 |
| --- | --- | --- |
| 表归属 schema | `SELECT TABLE_SCHEMA, TABLE_NAME FROM information_schema.TABLES WHERE TABLE_NAME LIKE '%关键字%'` | 真实库名（注意 `database=homework` 是路由别名） |
| 是否分表 | 同上，看是否有 `tblXxx0..N` 形态 | 分片数 N；后续 DDL 写「N 张同步」 |
| 表结构 | `SHOW CREATE TABLE tblXxx0` | 现有列、类型、CHARSET、ENGINE |
| 现有索引 | `SHOW INDEX FROM tblXxx0` | 列出 Key_name + 列序，避免新索引与现有重复或包含 |
| 数据量级 | `SELECT TABLE_ROWS, DATA_LENGTH FROM information_schema.TABLES WHERE ...`（粗估）；要精确再走 `UNION ALL COUNT(*)` | 总行数、单分片均值，决定加索引是否要 `ALGORITHM=INPLACE`/分批 |

> **注意**：`TABLE_ROWS` 是 InnoDB 估算值，实测可偏 5–15%。容量决策（是否需要分批 DDL、是否要新建分表）必须 `COUNT(*)`。

### 3.2 字段变更

- `tblXxx.new_field`：用途简述
- `tblXxx.status`：状态机值，见 §2.5

```sql
ALTER TABLE `tblXxx`
  ADD COLUMN `new_field` varchar(64) NOT NULL DEFAULT '' COMMENT 'xxx' AFTER `existing`,
  ADD COLUMN `status` tinyint(4) NOT NULL DEFAULT -1 COMMENT '状态';

-- 约束
UNIQUE KEY `uk` (`uid`, `session_id`, `delete_time`),
-- len(new_field) <= 1000

-- 分表（按需）：先确认 3.1 的现状，再决定 N
-- N = ceil(rows / 单表阈值)，hash = uid % N
CREATE TABLE `tblXxx0` ( ... ) ENGINE=InnoDB;
-- tblXxx1 .. tblXxxN-1 LIKE tblXxx0
```

### 3.3 索引设计

> 写之前**先看 §3.1 列出的现有索引**。新索引必须解决具体查询，不能凭直觉加。

| 索引名 | 列（顺序） | 类型 | 服务的查询（见 §3.4 编号） | 与现有索引差异 |
| --- | --- | --- | --- | --- |
| `idx_uid_status_create` | `uid, status, create_time` | 普通 BTREE | Q1, Q3 | 现有 `idx_uid_create` 缺 `status`，命中后还要回表过滤 |
| `idx_session_msg` | `session_id, msg_id` | 普通 BTREE | Q2 | 新增 |

**Checklist**：
- [ ] 新索引列顺序遵循「等值列 → 范围/排序列」
- [ ] 没有被现有索引的最左前缀完全覆盖（如已有 `(a,b,c)` 就不要加 `(a)` 或 `(a,b)`）
- [ ] 选择性低的列（如 status only `0/1`）不单独建索引
- [ ] 分表场景下，所有 N 张分片同步加（DDL 脚本里循环 / 模板化）
- [ ] 大表加索引评估 `ALGORITHM=INPLACE, LOCK=NONE` 可行性，或走 pt-osc / gh-ost

### 3.4 高频查询 SQL

> 列方案中**所有**会跑的查询（CTL → DS → SQL），逐条标命中的索引；写代码时直接对照本节。

| # | 触发场景 | SQL（伪化，仅保留 WHERE / ORDER / LIMIT） | 期望命中索引 | 备注 |
| --- | --- | --- | --- | --- |
| Q1 | 列表页 / 拉取活跃 | `SELECT ... FROM tblXxx WHERE uid=? AND status=? ORDER BY create_time DESC LIMIT 20` | `idx_uid_status_create` | 主调用，QPS 最高 |
| Q2 | 详情页 | `SELECT ... FROM tblXxx WHERE session_id=? AND msg_id=?` | `idx_session_msg` | 单点查询 |
| Q3 | 后台导出 | `SELECT ... FROM tblXxx WHERE uid=? AND status IN (?,?) AND create_time >= ?` | `idx_uid_status_create` | 低频但扫描量大，需 `LIMIT` |
| Q4 | 定时任务扫表 | `SELECT id FROM tblXxx WHERE status=? AND create_time < ? LIMIT 1000` | `(status, create_time)` 待评估 | 评估是否值得为此加索引；可考虑改走变更流 |

**EXPLAIN 自检**（联调阶段对每条 Qn 跑一遍）：

```bash
python3 ~/.claude/skills/zyb-db-plugin/scripts/query.py --db <db> \
  "EXPLAIN SELECT ... FROM tblXxx WHERE uid=123 AND status=1 ORDER BY create_time DESC LIMIT 20"
```

关注：`key` 是否命中预期索引、`rows` 估算量级、`Extra` 有无 `Using filesort` / `Using temporary`。

---

## 四、接口

### 4.1 变更清单

| 类型 | Method & Path | 变更点 | YApi |
| --- | --- | --- | --- |
| 新增 | `POST /service/xxx/yyy` | — | [link] |
| 改 | `POST /app/xxx` | `+field, +valid` | [link] |
| 改 | `GET /service/user/detail` | `+showXxx` | [link] |

### 4.2 关键字段

| 字段 | 类型 | 必填 | 取值 | 说明 |
| --- | --- | --- | --- | --- |
| `showXxx` | int | Y | `0\|1` | 入口展示 |
| `xxx` | string | N | `len <= 1000` | 内容 |
| `validXxx` | int | Y | `0\|1` | 校验结果 |

### 4.3 外部服务

| 服务 | 域名 | timeout | retry | 协议 |
| --- | --- | --- | --- | --- |
| `xxx_svc` | `xxx.nlp:8080` | 1000ms | 1 | http+json |

---

## 五、任务拆分

| # | Task | 人日 | 负责人 | 状态 |
| --- | --- | --- | --- | --- |
| 1 | DDL | 0.5 | @x | todo |
| 2 | 接口改造 | 1 | @x | todo |
| 3 | 核心决策 | 2 | @x | todo |
| 4 | AB 接入 | 0.5 | @x | todo |
| 5 | 联调+自测 | 1 | @x | todo |
| — | **合计** | **5** | — | — |

---

## 六、测试

- 分支：`feature-xxx`
- 环境：[ship 链接]
- 账号：`uid=xxx`
- 调试入口：`/service/debug/xxx`
- 关键日志：`abtest-hit uid=`、`xxx request`、`xxx response`、`xxx fallback`

---

## 七、上线节奏

联调 MM-DD → 提测 MM-DD → QA MM-DD ~ MM-DD → tips 上线 MM-DD → 发版 MM-DD

---

## 八、回滚

- L1 代码：回退 commit
- L2 AB：流量 → 0%
- L3 开关：`xxxSwitch = false`
- L4 数据：默认值兼容，无需回滚

---

## 九、上线 CheckList

- [ ] DDL 执行：字段变更（§3.2）+ 索引（§3.3），分表场景所有分片同步执行
- [ ] EXPLAIN 自检通过（§3.4，每条 Qn 都命中预期索引）
- [ ] 配置中心
  ```yaml
  xxx_svc:
    domain: http://xxx.nlp:8080
    timeout: 1000ms
    retry: 1
  ```
- [ ] AB 实验 `C_xxx_vN` 上线 @产品
- [ ] 开关默认值 `xxxSwitch = ?`
- [ ] 外部服务 ready 确认
- [ ] 分支合入 `feature-xxx`
- [ ] 监控 / 告警
- [ ] 端上发版协同

---

## 十、待确认

- [ ] xxx 参数 @产品  MM-DD
- [ ] 模型效果评估 @算法  MM-DD
- [ ] 外部服务交付 @xxx  MM-DD
