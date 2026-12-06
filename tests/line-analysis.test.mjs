import test from 'node:test';
import assert from 'node:assert/strict';
import * as spatial from '../src/spatial.js';

const analyze=(...args)=>{assert.equal(typeof spatial.analyzeLinePair,'function','Falta o motor de análise de duas retas');return spatial.analyzeLinePair(...args);};
const r='(x-4)/2=y/2=(z+5)/1',s='x=2t;y=1-t;z=-2-2t';

test('Q74 mostra interseção exata, ângulo, ortogonalidade e p=-8 numa única análise',()=>{
 const result=analyze(r,s,'3x+3y+3z');
 assert.equal(result.classification,'intersecting');
 assert.equal(result.exactPoint,'[10/3, -2/3, -16/3]');
 assert.equal(result.value.anguloEntreRetas,90);
 assert.equal(result.value.diretoresOrtogonais,'Sim');
 assert.equal(result.value.retasPerpendiculares,'Sim');
 assert.equal(result.value.produtoEscalar,'0');
 assert.equal(result.value.valorDaExpressao,'-8');
 assert.equal(result.view,'3d');assert.equal(result.scene.lines3d.length,2);
 assert.ok(result.extra.steps.length>8);
});

test('aceita lambda e λ como parâmetros independentes e recalcula expressões',()=>{
 const result=analyze(r,s.replaceAll('t','λ'),'x+y+z');
 assert.equal(result.value.valorDaExpressao,'-8/3');
 assert.equal(analyze(r,s.replaceAll('t','lambda'),'x^2').value.valorDaExpressao,'100/9');
});

test('analisa concorrentes não ortogonais em 2D e não depende dos exemplos',()=>{
 const result=analyze('(t,t)','(1,2t)','x*y');
 assert.equal(result.classification,'intersecting');
 assert.equal(result.exactPoint,'[1, 1]');
 assert.ok(Math.abs(result.value.anguloEntreRetas-45)<1e-10);
 assert.equal(result.value.diretoresOrtogonais,'Não');
 assert.equal(result.value.retasPerpendiculares,'Não');
 assert.equal(result.value.valorDaExpressao,'1');
 assert.equal(result.view,'2d');assert.equal(result.scene.lines.length,2);
});

test('diretores ortogonais de retas reversas não são apresentados como retas perpendiculares',()=>{
 const result=analyze('(t,0,0)','(0,t,1)','x+y+z');
 assert.equal(result.classification,'skew');
 assert.equal(result.value.anguloEntreRetas,90);
 assert.equal(result.value.diretoresOrtogonais,'Sim');
 assert.equal(result.value.retasPerpendiculares,'Não');
 assert.equal(result.exactPoint,undefined);
 assert.match(result.value.valorDaExpressao,/interseção única/);
});

test('paralelas e coincidentes não avaliam expressão num ponto arbitrário',()=>{
 for(const [second,want] of [['(t,t+1)','parallel'],['(2t,2t)','coincident']]){
  const result=analyze('(t,t)',second,'x-y');
  assert.equal(result.classification,want);
  assert.equal(result.value.anguloEntreRetas,0);
  assert.equal(result.value.retasPerpendiculares,'Não');
  assert.equal(result.exactPoint,undefined);
  assert.match(result.value.valorDaExpressao,/interseção única/);
 }
});

test('preserva radicais nas coordenadas e na avaliação polinomial do ponto',()=>{
 const result=analyze('(t,0)','(sqrt(2),t)','x^2+x+y');
 assert.equal(result.exactPoint,'[√2, 0]');
 assert.equal(result.value.valorDaExpressao,'2 + √2');
 assert.equal(Object.hasOwn(analyze('(t,0)','(0,t)').value,'valorDaExpressao'),false);
});

test('preserva a procedência aproximada quando um cálculo excede o domínio exato',()=>{
 const result=analyze('(t,sqrt(100003)*t)','(sqrt(100019)*t,1+t)','x');
 assert.equal(result.classification,'intersecting');
 assert.equal(result.exactPoint,null);
 assert.equal(result.expressionResult.exactText,null);
 assert.match(result.value.valorDaExpressao,/aproximado/);
 assert.match(result.value.point,/aproximado/);
 assert.ok(result.extra.steps.some(step=>/\(aproximado\)/.test(step)));
});

test('rejeita dimensões diferentes, vetores nulos e expressões fora do domínio',()=>{
 for(const args of [
  ['(t,t)','(t,t,0)',''],['(1,2)','(t,t)',''],
  ['(t,t)','(0,t)','z'],['(t,t)','(0,t)','1/x'],
  ['(t,t)','(0,t)','x^5'],['(t,t)','(t,t+1)','unknown'],
  ['globalThis.alert(1)','(0,t)',''],['(t,t)','(0,t)','alert(1)']
 ])assert.throws(()=>analyze(...args),Error,JSON.stringify(args));
});
