import test from 'node:test';
import assert from 'node:assert/strict';
const mod = await import('../dist/tools/architecture.js').catch(() => ({}));
const run = (...args) => { assert.equal(typeof mod.updateArchitecture, 'function', 'architecture update tool exists'); return mod.updateArchitecture(...args); };
const graph = () => ({version:1, nodes:[{id:'api',label:'聊天接口'},{id:'svc',label:'聊天服务'},{id:'db',label:'Redis'}], edges:[{id:'call',from:'api',to:'svc',label:'调用'}], tasks:[{id:'1',title:'校验',node_ids:['svc'],edge_ids:['call'],status:'pending'},{id:'2',title:'扣费',node_ids:['svc','db'],edge_ids:[],status:'pending'}]});
test('shared nodes stay partial while completed edge and current scope are highlighted', () => {
 const original=graph(); const r=run(original,{task_id:'1',status:'completed',evidence:'unit tests passed'});
 assert.equal(original.tasks[0].status,'pending');
 assert.equal(r.node_status.svc,'in_progress'); assert.equal(r.node_status.api,'context');
 assert.equal(r.edge_status.call,'completed'); assert.deepEqual(r.focus.node_ids,['svc']);
 assert.match(r.mermaid,/stroke:#2563eb/); assert.match(r.mermaid,/linkStyle 0/);
 const next=run(JSON.parse(JSON.stringify(r.state)),{task_id:'2',status:'completed',evidence:'integration test passed'});
 assert.equal(next.node_status.svc,'completed'); assert.equal(next.completed_tasks,2);
 assert.deepEqual(next.focus.node_ids,['svc','db']);
});
test('restored graph renders identically and can reopen task',()=>{
 const r=run(graph(),{task_id:'1',status:'completed',evidence:'checked'});
 assert.equal(run(JSON.parse(JSON.stringify(r.state))).mermaid,r.mermaid);
 const reopened=run(r.state,{task_id:'1',status:'in_progress'});
 assert.equal(reopened.edge_status.call,'in_progress'); assert.equal(reopened.state.tasks[0].evidence,undefined);
});
test('completion requires evidence and unknown tasks are rejected',()=>{
 assert.throws(()=>run(graph(),{task_id:'1',status:'completed'}),/evidence/);
 assert.throws(()=>run(graph(),{task_id:'99',status:'completed',evidence:'ok'}),/Unknown task/);
});
test('invalid graph references, IDs, statuses and duplicate tasks are rejected',()=>{
 for(const mutate of [g=>g.edges[0].to='missing',g=>g.tasks[0].node_ids=['missing'],g=>g.tasks[0].edge_ids=['missing'],g=>g.nodes.push(g.nodes[0]),g=>g.tasks.push(g.tasks[0]),g=>g.tasks[0].status='done',g=>g.nodes[0].id='bad\nID',g=>g.tasks[0].status='completed']) {
  const g=graph();mutate(g);assert.throws(()=>run(g));
 }
});
test('empty task mapping and invalid input fail clearly',()=>{
 const g=graph();g.tasks[0].node_ids=[];g.tasks[0].edge_ids=[];assert.throws(()=>run(g),/mapping/);
 assert.throws(()=>run(null),/state/);assert.throws(()=>run({...graph(),version:2}),/version/);
});
test('labels cannot inject Mermaid directives or HTML',()=>{
 const g=graph();g.nodes[0].label='a"\n```<script>&';const r=run(g);
 assert.ok(!r.mermaid.includes('<script>'));assert.ok(!r.mermaid.includes('```'));
 assert.match(r.mermaid,/#34;/);
});
