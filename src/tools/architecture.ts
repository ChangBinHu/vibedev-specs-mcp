type Status = 'pending' | 'in_progress' | 'completed';
type ElementStatus = Status | 'context';
interface Node { id: string; label: string }
interface Edge extends Node { from: string; to: string }
interface Task { id: string; title: string; node_ids: string[]; edge_ids: string[]; status: Status; evidence?: string }
interface State { version: 1; nodes: Node[]; edges: Edge[]; tasks: Task[]; focus_task_id?: string }
interface Update { task_id: string; status: Status; evidence?: string }
const statuses = ['pending', 'in_progress', 'completed'];
function check(ok: unknown, message: string): asserts ok { if (!ok) throw new Error(message); }
function text(value: unknown): value is string { return typeof value === 'string' && value.trim().length > 0; }
function ids(items: Node[], name: string) {
  const set = new Set<string>();
  for (const item of items) {
    check(item && typeof item.id === 'string' && /^[a-zA-Z0-9_.-]+$/.test(item.id), `Invalid ${name} id`);
    check(!set.has(item.id), `Duplicate ${name} id: ${item.id}`);
    set.add(item.id);
  }
  return set;
}
function validate(state: State) {
  check(state && typeof state === 'object', 'Invalid state');
  check(state.version === 1, 'Unsupported state version');
  check(Array.isArray(state.nodes) && state.nodes.length > 0 && Array.isArray(state.edges) && Array.isArray(state.tasks), 'Invalid graph arrays');
  const nodes = ids(state.nodes, 'node');
  const edges = ids(state.edges, 'edge');
  const tasks = ids(state.tasks.map(t => ({...t, label:t?.title})), 'task');
  for (const n of [...state.nodes, ...state.edges]) check(text(n.label), 'Invalid element label');
  for (const e of state.edges) check(nodes.has(e.from) && nodes.has(e.to), `Unknown edge endpoint: ${e.id}`);
  for (const t of state.tasks) {
    check(text(t.title) && statuses.includes(t.status), `Invalid task: ${t.id}`);
    check(Array.isArray(t.node_ids) && Array.isArray(t.edge_ids) && t.node_ids.length + t.edge_ids.length > 0, `Missing task mapping: ${t.id}`);
    check(t.node_ids.every(id => nodes.has(id)) && t.edge_ids.every(id => edges.has(id)), `Unknown task mapping: ${t.id}`);
    check(new Set(t.node_ids).size === t.node_ids.length && new Set(t.edge_ids).size === t.edge_ids.length, 'Duplicate task mapping');
    check(t.status !== 'completed' || text(t.evidence), `Completion requires evidence: ${t.id}`);
  }
  check(state.focus_task_id === undefined || tasks.has(state.focus_task_id), 'Unknown focus task');
}
function aggregate(tasks: Task[]): ElementStatus {
  if (!tasks.length) return 'context';
  if (tasks.every(t => t.status === 'completed')) return 'completed';
  return tasks.some(t => t.status !== 'pending') ? 'in_progress' : 'pending';
}
// Encode Mermaid-sensitive characters without allowing labels to introduce syntax.
function label(value: string) {
  return value.replace(/[\r\n\t]/g, ' ').replace(/[^\p{L}\p{N} _.,:/-]/gu, c => `#${c.codePointAt(0)};`);
}
export function updateArchitecture(input: State, update?: Update) {
  validate(input);
  const state: State = JSON.parse(JSON.stringify(input));
  if (update) {
    const task = state.tasks.find(t => t.id === update.task_id);
    check(task, `Unknown task: ${update.task_id}`);
    check(statuses.includes(update.status), 'Invalid update status');
    check(update.status !== 'completed' || text(update.evidence), 'Completion requires evidence');
    task.status = update.status;
    if (update.status === 'completed') task.evidence = update.evidence;
    else delete task.evidence;
    state.focus_task_id = task.id;
  }
  validate(state);
  const focusTask = state.tasks.find(t => t.id === state.focus_task_id);
  const focus = {node_ids: focusTask?.node_ids ?? [], edge_ids: focusTask?.edge_ids ?? []};
  const node_status = Object.fromEntries(state.nodes.map(n => [n.id, aggregate(state.tasks.filter(t => t.node_ids.includes(n.id)))]));
  const edge_status = Object.fromEntries(state.edges.map(e => [e.id, aggregate(state.tasks.filter(t => t.edge_ids.includes(e.id)))]));
  const colors: Record<ElementStatus, string> = {context:'#f8fafc',pending:'#f3f4f6',in_progress:'#fef3c7',completed:'#dcfce7'};
  const captions: Record<ElementStatus, string> = {context:'背景',pending:'待完成',in_progress:'部分完成/进行中',completed:'已完成'};
  const nodeIndex = new Map(state.nodes.map((n,i) => [n.id, `N${i}`]));
  const lines = ['flowchart LR'];
  for (const n of state.nodes) lines.push(`  ${nodeIndex.get(n.id)}["${label(n.label)} · ${captions[node_status[n.id]]}${focus.node_ids.includes(n.id) ? ' · 本次' : ''}"]`);
  for (const e of state.edges) lines.push(`  ${nodeIndex.get(e.from)} -->|"${label(e.label)} · ${captions[edge_status[e.id]]}${focus.edge_ids.includes(e.id) ? ' · 本次' : ''}"| ${nodeIndex.get(e.to)}`);
  for (const n of state.nodes) lines.push(`  style ${nodeIndex.get(n.id)} fill:${colors[node_status[n.id]]},color:#111827,stroke:${focus.node_ids.includes(n.id) ? '#2563eb' : '#64748b'},stroke-width:${focus.node_ids.includes(n.id) ? 3 : 1}px`);
  state.edges.forEach((e,i) => lines.push(`  linkStyle ${i} stroke:${focus.edge_ids.includes(e.id) ? '#2563eb' : edge_status[e.id] === 'completed' ? '#16a34a' : '#64748b'},stroke-width:${focus.edge_ids.includes(e.id) ? 3 : 1}px`));
  const mermaid = lines.join('\n');
  const completed_tasks = state.tasks.filter(t => t.status === 'completed').length;
  const markdown = `已完成 ${completed_tasks}/${state.tasks.length} 个任务。蓝色描边/连线表示本次任务范围；绿色为完成，黄色为部分完成或进行中，灰色为待完成或背景。\n\n\`\`\`mermaid\n${mermaid}\n\`\`\`\n\n${focusTask ? `本次任务：${focusTask.id} ${focusTask.title}\n验证说明（执行者提供）：${focusTask.evidence ?? '尚未完成验证'}` : '当前为架构基线。'}`;
  return {state, node_status, edge_status, focus, completed_tasks, mermaid, markdown};
}
const str = {type:'string'};
const strings = {type:'array',items:str};
const node = {type:'object',properties:{id:str,label:str},required:['id','label'],additionalProperties:false};
export const architectureTool = {
  name:'vibedev_specs_architecture_progress',
  description:'Validate architecture/task mappings, optionally update one task, and render a stable Mermaid progress diagram. Stateless: load state from architecture.json; persist returned state and markdown and show markdown inline. Completion evidence is agent-reported.',
  inputSchema:{type:'object',additionalProperties:false,required:['state'],properties:{
    state:{type:'object',additionalProperties:false,required:['version','nodes','edges','tasks'],properties:{
      version:{type:'integer',enum:[1]},focus_task_id:str,
      nodes:{type:'array',minItems:1,items:node},
      edges:{type:'array',items:{...node,properties:{id:str,label:str,from:str,to:str},required:['id','label','from','to']}},
      tasks:{type:'array',items:{type:'object',additionalProperties:false,required:['id','title','node_ids','edge_ids','status'],properties:{id:str,title:str,node_ids:strings,edge_ids:strings,status:{type:'string',enum:statuses},evidence:str}}}
    }},
    update:{type:'object',additionalProperties:false,required:['task_id','status'],properties:{task_id:str,status:{type:'string',enum:statuses},evidence:str}}
  }}
};
