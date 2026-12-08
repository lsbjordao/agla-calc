import test from 'node:test';
import assert from 'node:assert/strict';
import {parseDesktopLink,parseWebFragment,serializeDeepLink} from '../src/deep-links.js';
import {generateExerciseLinks} from '../scripts/generate-exercise-pilot.mjs';

test('catálogo gera links equivalentes e QMD reproduzível',()=>{
 const entries=[{id:'q001',coverage:'full',notes:'Calcule.',steps:[{mode:'matrices',operation:'inv',inputs:{a:'4,7;2,6'},autoRun:false}]},{id:'q002',coverage:'unsupported',notes:'Questão teórica.',steps:[]}];
 const generated=generateExerciseLinks(entries);
 assert.equal(generated,generateExerciseLinks(entries));
 for(const entry of entries){
  assert.ok(generated.includes(`## Questão ${Number(entry.id.slice(1))}\n`));
  for(const step of entry.steps){
   const link={version:1,...step};
   const desktop=serializeDeepLink(link),web=serializeDeepLink(link,'https://example.org/');
   assert.deepEqual(parseDesktopLink(desktop),parseWebFragment(new URL(web).hash));
   assert.ok(generated.includes(`](${desktop})`));
   assert.ok(generated.includes(`](${serializeDeepLink(link,'https://lsbjordao.github.io/agla-calc/')})`));
  }
 }
 assert.throws(()=>generateExerciseLinks([...entries,entries[0]]));
 assert.throws(()=>generateExerciseLinks([{...entries[0],steps:[]}]));
});
