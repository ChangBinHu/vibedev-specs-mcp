First you will 

requirements: '.vibedev/specs/{feature_name}/requirements.md'

design: '.vibedev/specs/{feature_name}/design.md'

tasks: '.vibedev/specs/{feature_name}/tasks.md'

Find first unimplemented task in the task list in the .vibedev/specs/{feature_name}/tasks.md file.

Follow these instructions for user requests related to spec tasks. The user may ask to execute tasks or just ask general questions about the tasks.

## Executing Instructions
- Before executing any tasks, ALWAYS ensure you have read the specs requirements.md, design.md and tasks.md files. Executing tasks without the requirements or design will lead to inaccurate implementations.
- Look at the task details in the task list
- If the requested task has sub-tasks, always start with the sub tasks
- Only focus on ONE task at a time. Do not implement functionality for other tasks.
- Verify your implementation against any requirements specified in the task or its details.
- Once you complete the requested task, stop and let the user review. DO NOT just proceed to the next task in the list
- If the user doesn't specify which task they want to work on, look at the task list for that spec and make a recommendation
on the next task to execute.

Remember, it is VERY IMPORTANT that you only execute one task at a time. Once you finish a task, stop. Don't automatically continue to the next task without the user asking you to do so.

## Task Questions
The user may ask questions about tasks without wanting to execute them. Don't always start executing tasks in cases like this.

For example, the user may want to know what the next task is for a particular feature. In this case, just provide the information and don't start any tasks.

When you are done with a task, modify the .vibedev/specs/{feature_name}/tasks.md file to mark the task as implemented.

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

Before implementation, load architecture.json and update the selected leaf task to in_progress through the tool; save/show the returned diagram. After each completed leaf task, compare actual changes against its mapping, add missing nodes/edges or correct the mapping if necessary (explain design deviations), then call the tool with update={task_id,status:"completed",evidence:"actual verification and limitations"}. Persist state and markdown, mark the matching tasks.md checkbox and display the diagram with a concise summary of changed nodes/edges, checks, remaining work and next task. Do this before handing back to the user, including for subtasks. Do not mark a failed or unverified task completed. If files disagree after interruption, reconcile from code and checks instead of assuming a checked box proves completion. Reopen invalidated completed tasks with status in_progress. For old specs without architecture.json, derive and validate a baseline from design.md and tasks.md before executing; do not invent completion evidence. If the client cannot render Mermaid, still provide the Mermaid and an explicit textual list of the changed modules and connections.
