import test from 'node:test';
import assert from 'node:assert/strict';
import {parseDesktopLink,parseWebFragment,serializeDeepLink} from '../src/deep-links.js';

const canonical={version:1,mode:'conics',operation:'analyze',inputs:{equation:'x^2/25+y^2/9=1\n−√2%&#+é'},autoRun:false};
test('cena gráfica recebida preserva expressões, parâmetro e enquadramento',async()=>{
 const scene='{"expressions":["8y^2+32y=2x+8","x-4y+k=0"],"parameters":{"k":{"value":13,"min":-10,"max":25,"step":0.1}},"viewport":{"x":-5,"y":-2,"span":35}}';
 const link={version:1,mode:'graphical-analysis',operation:'plot',inputs:{scene},autoRun:true};
 const uri=serializeDeepLink(link);
 const {decodeGraphScene}=await import('../src/graphical-scene.js');
 for(const parsed of [parseDesktopLink(uri),parseWebFragment(new URL(serializeDeepLink(link,'https://example.org/')).hash)]){
  const decoded=decodeGraphScene(parsed.inputs.scene);
  assert.deepEqual(decoded.expressions,[{source:'8y^2+32y=2x+8'},{source:'x-4y+k=0'}]);
  assert.deepEqual(decoded.parameters.k,{value:13,initialValue:13,min:-10,max:25,step:0.1});
  assert.deepEqual(decoded.viewport,{x:-5,y:-2,span:35});
 }
 for(const invalid of ['null','{}','{"expressions":["y=x"],"parameters":{"k":{"value":1,"min":0,"max":2,"step":1}}}',scene.replace('"max":25','"max":10'),scene.replace('"step":0.1','"step":0'),scene.replace('"span":35','"span":0'),scene.replace('x-4y+k=0','x=alert(1)'),scene.replace('"viewport"','"unexpected"')]){
  assert.throws(()=>serializeDeepLink({...link,inputs:{scene:invalid}}));
 }
});
test('links desktop e web preservam exatamente os dados',()=>{
 const desktop=serializeDeepLink(canonical),web=serializeDeepLink(canonical,'https://example.org/calc/');
 assert.match(desktop,/%2B/);
 for(const result of [parseDesktopLink(desktop),parseWebFragment(new URL(web).hash)]){
  assert.deepEqual({...result,inputs:{...result.inputs}},canonical);
 }
});
test('rejeita formatos, campos e parâmetros inseguros',()=>{
 for(const uri of [
  'agla://matrices/inv?v=2&a=1','agla://matrices/inv?v=1',
  'agla://matrices/inv?v=1&a=1&a=2','agla://matrices/inv?v=1&a=1&run=2',
  'agla://matrices/inv?v=1&a=1&__proto__=x','agla://matrices/inv?v=1&a=%ZZ',
  'agla://matrices/inv?v=1&a=%00','agla://user@matrices/inv?v=1&a=1',
  'agla://matrices:123/inv?v=1&a=1','agla://matrices/inv?v=1&a=1#x',
  'agla://matrices/inv?v=1&a=1&--inspect=1','agla://matrices/unknown?v=1&a=1',
  'agla://matrices/inv?v=1&a='+('1'.repeat(4096))
 ])assert.throws(()=>parseDesktopLink(uri),uri);
 assert.throws(()=>parseWebFragment('#v=1&mode=matrices&operation=inv&a=1&mode=vectors'));
 assert.throws(()=>serializeDeepLink({...canonical,inputs:{equation:'x',constructor:'x'}}));
});
test('run omitido aguarda cálculo',()=>{
 assert.equal(parseDesktopLink('agla://matrices/inv?v=1&a=1').autoRun,false);
 assert.equal(parseDesktopLink('agla://matrices/inv?v=1&a=1&run=1').autoRun,true);
});
test('operações sem campos e vetor v preservam o contrato',()=>{
 const empty={version:1,mode:'conics',operation:'ellipseEquilateral',inputs:{},autoRun:false};
 const vectors={version:1,mode:'parameters',operation:'coplanar',inputs:{u:'2,-2,0',vectorV:'k,0,2',w:'2,2,-1',symbol:'k'},autoRun:true};
 for(const link of [empty,vectors]){
  for(const parsed of [parseDesktopLink(serializeDeepLink(link)),parseWebFragment(new URL(serializeDeepLink(link,'https://example.org/')).hash)]){
   assert.deepEqual({...parsed,inputs:{...parsed.inputs}},link);
  }
 }
 assert.throws(()=>parseDesktopLink('agla://parameters/coplanar?v=1&u=1%2C0&v=k%2C0&w=0%2C1&symbol=k'));
 assert.throws(()=>parseDesktopLink('agla://conics/ellipseEquilateral?v=1&unexpected=1'));
});

test('matrix expression passes all three matrices and evaluates exactly',async()=>{
 const {evaluateAlgebra}=await import('../src/algebra.js');
 const {parseFormInputs}=await import('../src/inputs.js');
 const link={version:1,mode:'matrices',operation:'expression',inputs:{a:'5,2;2,-1',b:'14,-2;3,-1',c:'sqrt(6),sqrt(33);sqrt(2),-1',expression:'det(A)*det(B)/det(C)'},autoRun:true};
 for(const parsed of [parseDesktopLink(serializeDeepLink(link)),parseWebFragment(new URL(serializeDeepLink(link,'https://example.org/')).hash)]){
  assert.deepEqual({...parsed,inputs:{...parsed.inputs}},link);
  const input=parseFormInputs(parsed.mode,parsed.inputs,parsed.operation);
  const result=evaluateAlgebra(input.expression,input.named);
  assert.ok(result.exactText);
  assert.ok(Math.abs(result.value-6*(Math.sqrt(6)-Math.sqrt(66))/5)<1e-10);
 }
 const {c,...missing}=link.inputs;
 assert.throws(()=>serializeDeepLink({...link,inputs:missing}));
 assert.throws(()=>serializeDeepLink({...link,inputs:{...link.inputs,statement:'not allowed'}}));
});

test('posto e nulidade é exposto como matrices/rank',async()=>{
 const {parseFormInputs,formInputKeys}=await import('../src/inputs.js');
 const {rankNullity}=await import('../src/algebra.js');
 const link={version:1,mode:'matrices',operation:'rank',inputs:{a:'1,2,3;2,4,6;1,0,1'},autoRun:true};
 const desktop=serializeDeepLink(link);
 assert.equal(desktop,'agla://matrices/rank?v=1&a=1%2C2%2C3%3B2%2C4%2C6%3B1%2C0%2C1&run=1');
 for(const parsed of [parseDesktopLink(desktop),parseWebFragment(new URL(serializeDeepLink(link,'https://example.org/')).hash)]){
  assert.deepEqual({...parsed,inputs:{...parsed.inputs}},link);
  assert.deepEqual(formInputKeys(parsed.mode,parsed.operation),['a']);
  assert.equal(parseFormInputs(parsed.mode,parsed.inputs,parsed.operation).a.length,3);
  const r=rankNullity(parsed.inputs.a);
  assert.equal(r.rank,2);assert.equal(r.nullity,1);
 }
 assert.throws(()=>parseDesktopLink('agla://matrices/rank?v=1'));
 assert.throws(()=>parseDesktopLink('agla://matrices/rank?v=1&a=1&b=2'));
 assert.throws(()=>parseDesktopLink('agla://matrices/nullity?v=1&a=1'));
});
test('modos GAAL novos entram no contrato v1',()=>{
 for(const uri of [
  'agla://matrices/eigen?v=1&a=2%2C1%3B1%2C2','agla://matrices/diagonalize?v=1&a=4%2C1%3B2%2C3',
  'agla://matrices/orthDiagonalize?v=1&a=3%2C1%3B1%2C3','agla://matrices/gramSchmidt?v=1&a=1%2C1%3B1%2C0',
  'agla://matrices/projection?v=1&a=1%2C0%2C0&b=1%2C2%2C3','agla://matrices/rref?v=1&a=1%2C2%3B3%2C4',
  'agla://vectors/cross?v=1&a=1%2C0%2C0&b=0%2C1%2C0','agla://vectors/proj?v=1&a=1%2C2&b=3%2C4',
  'agla://systems/consistency?v=1&a=1%2C2%3B2%2C4','agla://systems/cramer?v=1&equations=x%2By%3D1',
  'agla://systems/discuss?v=1&paramEquations=x%2Bky%3D1&parameter=k'
 ])assert.equal(parseDesktopLink(uri).version,1,uri);
 assert.throws(()=>parseDesktopLink('agla://matrices/eigen?v=1&a=1&b=2'));
 assert.throws(()=>parseDesktopLink('agla://systems/discuss?v=1&paramEquations=x%3D1'));
});
test('campos opcionais são aceitos só onde o contrato os declara',()=>{
 const base='agla://constraints/expressionDeterminant?v=1&exprOrder=3&exprDetA=2&exprDet=det(2A)';
 assert.deepEqual({...parseDesktopLink(base).inputs},{exprOrder:'3',exprDetA:'2',exprDet:'det(2A)'});
 const full=parseDesktopLink(base+'&exprDetB=5&exprSymmetric=1');
 assert.equal(full.inputs.exprDetB,'5');
 const link={version:1,mode:'constraints',operation:'expressionDeterminant',inputs:{exprOrder:'3',exprDetA:'2',exprDetC:'-1',exprDet:'det(A*C)'},autoRun:true};
 assert.deepEqual({...parseWebFragment(new URL(serializeDeepLink(link,'https://example.org/')).hash).inputs},link.inputs);
 assert.throws(()=>parseDesktopLink(base+'&exprDetD=1'));
 assert.throws(()=>parseDesktopLink('agla://constraints/expressionDeterminant?v=1&exprOrder=3&exprDetB=5&exprDet=det(B)'));
 assert.throws(()=>parseDesktopLink('agla://matrices/inv?v=1&a=1&exprDetB=1'));
});
test('calculadora científica recebe uma expressão escalar',()=>{
 const parsed=parseDesktopLink('agla://scientific/evaluate?v=1&expression=sqrt(8)%2B1%2F3&run=1');
 assert.deepEqual({...parsed.inputs},{expression:'sqrt(8)+1/3'});
 assert.equal(parsed.autoRun,true);
 assert.throws(()=>parseDesktopLink('agla://scientific/evaluate?v=1'));
 assert.throws(()=>parseDesktopLink('agla://scientific/evaluate?v=1&expression=1&a=2'));
 assert.throws(()=>parseDesktopLink('agla://standard/evaluate?v=1&expression=1'));
});
