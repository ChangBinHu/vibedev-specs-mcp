import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {designStart} from '../dist/tools/design.js';
test('design response bundles the designated technical format for clients without repository access', async()=>{
 const output=await designStart({feature_name:'example',session_id:'test'});
 assert.match(output, /## 一、背景与目标/);
 const format=await readFile(new URL('../templates/technical-design.md',import.meta.url),'utf8');
 assert.ok(output.includes(format),'full bundled format must be returned');
 assert.match(output,/example\/design.md/);
 assert.match(output,/vibedev_specs_architecture_progress/);
 assert.ok(!output.includes('  - Overview\n  - Architecture'),'obsolete competing outline must be removed');
});
