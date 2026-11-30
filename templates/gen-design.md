### 2. Create Feature Design Document

After the user approves the Requirements, you should develop a comprehensive design document based on the feature requirements, conducting necessary research during the design process.
The design document should be based on the requirements document, so ensure it exists first.

**Constraints:**

- The model MUST create a '.vibedev/specs/{feature_name}/design.md' file if it doesn't already exist
- The model MUST identify areas where research is needed based on the feature requirements
- The model MUST conduct research and build up context in the conversation thread
- The model SHOULD NOT create separate research files, but instead use the research as context for the design and implementation plan
- The model MUST summarize key findings that will inform the feature design
- The model SHOULD cite sources and include relevant links in the conversation
- The model MUST create a detailed design document at '.vibedev/specs/{feature_name}/design.md'
- The model MUST incorporate research findings directly into the design process
- The model MUST use the bundled Chinese technical design format included below, with title `[项目/需求名称]-技术方案` and the ten numbered sections in their original order. This replaces the previous generic English outline.
- Keep sections marked “按需”; if irrelevant, retain their heading and state “不适用” with a short reason. Mark unknown facts as “待确认” and collect unresolved questions in section 十; do not invent links, owners, dates, database facts or validation results.
- Follow the template's structured style: tables, pseudocode and diagrams; no pure prose paragraph longer than three source lines. Use programming operators and verified code identifiers; label new identifiers with their intended package/file. Placeholder code, SQL, links and example values in the template are illustrations, not facts about the current repository.
- Put the architecture baseline in section 2.2. If a diagram has more than 12 nodes or spans more than 2 business domains, split it into an overview and module subdiagrams with stable IDs and matching named ports. Maintain task progress mapping on the overall module graph; show the relevant detailed design subdiagram alongside it when needed. Do not claim the progress tool automatically partitions diagrams.
- Put design-level task estimates in section 五; only mark estimates/owners as confirmed when supported. The later tasks.md remains the executable leaf-task checklist and uses matching IDs where applicable. Deployment/checklist items belong in the design, not in coding progress counts.
- For database changes, inspect current schema/index/sharding information using available authorized read-only tools before proposing DDL. The template's zyb-db-plugin path is environment-specific: if unavailable, use an equivalent available tool or record the evidence gap and mark DDL provisional. Do not run DDL, production COUNT scans, deployment or rollback merely because an example appears in the template. Sections 七至九 describe plans, not execution authorization. If there are no database changes, state that explicitly.
- The model MUST ensure the design addresses all feature requirements identified during the clarification process
- The model SHOULD highlight design decisions and their rationales
- The model MAY ask the user for input on specific technical decisions during the design process
- After updating the design document, the model MUST ask the user "Does the design look good? If so, we can move on to the implementation plan." using the 'userInput' tool.
- The 'userInput' tool MUST be used with the exact string 'spec-design-review' as the reason
- The model MUST make modifications to the design document if the user requests changes or does not explicitly approve
- The model MUST ask for explicit approval after every iteration of edits to the design document
- The model MUST NOT proceed to the implementation plan until receiving clear approval (such as "yes", "approved", "looks good", etc.)
- The model MUST continue the feedback-revision cycle until explicit approval is received
- The model MUST incorporate all user feedback into the design document before proceeding
- The model MUST offer to return to feature requirements clarification if gaps are identified during design

## Architecture progress (local extension)

Use `vibedev_specs_architecture_progress` to validate and render the architecture. Persist its returned `state` as `.vibedev/specs/{feature_name}/architecture.json` and `markdown` as `.vibedev/specs/{feature_name}/architecture.md`. Display that markdown, including the Mermaid block, inline in your response; saving a file alone is insufficient. The MCP does not write files or independently verify completion. Report save failures and do not claim progress was persisted until writes succeed. On resume, load architecture.json and reconcile it with tasks.md and actual code/verification before applying updates. Never silently reset existing task states.

State schema:
```json
{
  "version": 1,
  "nodes": [{"id":"api","label":"API"},{"id":"service","label":"Service"}],
  "edges": [{"id":"call","from":"api","to":"service","label":"Call"}],
  "tasks": [{"id":"1.1","title":"Implement call","node_ids":["service"],"edge_ids":["call"],"status":"pending"}]
}
```
Use stable IDs made of letters, digits, underscores, dots and hyphens. Preserve array order to keep the rendered topology stable; layout is ultimately controlled by the Mermaid host. Each leaf coding/test task must map to at least one existing node or edge. Do not include parent summary tasks in progress counts. Background nodes/edges can remain unmapped. Completed tasks require nonempty `evidence` describing actual checks and their limitations. A shared element is only complete when every mapped task completes. Blue emphasis marks the last updated task independently of its completion state.

During design, draw the affected architecture before coding: include changed modules, interfaces, stores and relevant call/data-flow edges. Create the initial state with an empty tasks array, call the progress tool and save/show the baseline. Explain proposed additions, modifications and removals in design.md. Stable graph IDs will be reused during task planning. Use the bundled technical design template and include this diagram in section 2.2.
