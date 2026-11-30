import test from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
test('stdio exposes graph tool, renders a task update, rejects invalid state, and preserves old tools',async()=>{
 const client=new Client({name:'smoke',version:'1'},{capabilities:{}});
 const transport=new StdioClientTransport({command:process.execPath,args:['dist/index.js'],stderr:'pipe'});
 try {
  await client.connect(transport);
  const list=await client.listTools();assert.equal(list.tools.length,10);
  const state={version:1,nodes:[{id:'n',label:'模块'}],edges:[],tasks:[{id:'1',title:'开发',node_ids:['n'],edge_ids:[],status:'pending'}]};
  const result=await client.callTool({name:'vibedev_specs_architecture_progress',arguments:{state,update:{task_id:'1',status:'completed',evidence:'test passed'}}});
  assert.ok(!result.isError);const data=JSON.parse(result.content[0].text);assert.equal(data.node_status.n,'completed');assert.match(data.markdown,/```mermaid/);
  const bad=await client.callTool({name:'vibedev_specs_architecture_progress',arguments:{state:{}}});assert.equal(bad.isError,true);
  const old=await client.callTool({name:'vibedev_specs_execute_start',arguments:{feature_name:'demo',session_id:'test'}});
  assert.ok(!old.isError);assert.match(old.content[0].text,/vibedev_specs_architecture_progress/);
 } finally {await client.close();}
});
