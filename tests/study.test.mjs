import {evaluateAlgebra} from '../src/algebra.js';
import {formatLineEquation} from '../src/result-presentation.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {STUDY_MODES,conicFromEquation,studyInputKeys} from '../src/study.js';
import {linearSystemFromEquations} from '../src/parameters.js';
import {solveDetailed} from '../src/algebra.js';

test('relações métricas podem ser consultadas sem medidas nem equação em x e y',()=>{
 const config=STUDY_MODES.conics,op=config.operations.find(operation=>operation.id==='metricRelations');
 assert.ok(op,'Falta Relações métricas das cônicas');
 const raw=Object.fromEntries(Object.keys(config.fields).map(key=>[key,'']));raw.metricType='hyperbola';
 assert.deepEqual(studyInputKeys('conics','metricRelations',raw),['metricType','metricA','metricB']);
 assert.equal(op.run(raw).value['Condição para e'],'e > 1');
});

test('campos das relações métricas se adaptam ao tipo da cônica',()=>{
 const op=STUDY_MODES.conics.operations.find(operation=>operation.id==='metricRelations');
 for(const [type,keys,want] of [
  ['circle',['metricType','metricRadius'],'e = 0'],
  ['parabola',['metricType','metricP'],'e = 1'],
  ['ellipse',['metricType','metricA','metricB'],'0 ≤ e < 1']
 ]){
  const raw={metricType:type,metricA:'inválido',metricB:'inválido',metricRadius:'',metricP:''};
  if(type==='ellipse'){raw.metricA='';raw.metricB='';}
  assert.deepEqual(studyInputKeys('conics','metricRelations',raw),keys);
  assert.equal(op.run(raw).value['Condição para e'],want);
 }
});

test('completar quadrado exige somente a expressão, sem equação ou valores de x',()=>{
 const config=STUDY_MODES.conics,op=config.operations.find(operation=>operation.id==='completeSquare');
 assert.ok(op,'Falta operação Completar quadrado');
 const raw=Object.fromEntries(Object.keys(config.fields).map(key=>[key,'']));
 raw.quadraticExpression='x^2-6x';
 assert.deepEqual(op.keys,['quadraticExpression']);
 assert.equal(op.run(raw).value,'(x - 3)² - 9');
});

test('ferramentas conceituais não exigem coordenadas nem parâmetros',()=>{
 const config=STUDY_MODES.parameters;
 for(const [id,key,input,label,want] of [
  ['interpretTriple','tripleCondition','zero','Estão no mesmo plano','Sim'],
  ['vectorAxioms','vectorProperty','innerProduct','É axioma de espaço vetorial','Não']
 ]){
  const op=config.operations.find(operation=>operation.id===id);
  assert.ok(op,`Falta operação ${id}`);
  const raw=Object.fromEntries(Object.keys(config.fields).map(key=>[key,'']));raw[key]=input;
  assert.deepEqual(op.keys,[key]);
  const result=op.run(raw);
  assert.equal(result.value[label],want);assert.ok(result.extra.steps.length);
 }
});

test('dimensões do produto dependem apenas dos quatro tamanhos informados',()=>{
 const config=STUDY_MODES.constraints,operation=config.operations.find(op=>op.id==='productDimensions');
 assert.ok(operation,'Falta a operação de dimensões de um produto');
 const raw=Object.fromEntries(Object.keys(config.fields).map(key=>[key,'']));
 Object.assign(raw,{aRows:'2',aCols:'3',bRows:'3',bCols:'5'});
 assert.deepEqual(operation.keys,['aRows','aCols','bRows','bCols']);
 assert.equal(operation.run(raw).value['A × B'],'2 × 5');
 raw.bRows='4';
 assert.equal(operation.run(raw).value['A × B'],'O produto não existe');
});

test('novas operações funcionam com campos próprios e com os exemplos',async()=>{
 const {OPERATION_EXAMPLES}=await import('../src/examples.js');
 for(const [mode,id,want] of [['constraints','matrixConditions','-9'],['spatial','lineAnalysis','2']]){
  const config=STUDY_MODES[mode],op=config.operations.find(item=>item.id===id);
  assert.ok(op);
  const raw=Object.fromEntries(Object.entries(config.fields).map(([key,field])=>[key,op.keys.includes(key)?field.defaultValue:'inválido']));
  let result=op.run(raw);
  assert.equal(id==='matrixConditions'?result.exactText:result.value.valorDaExpressao,want);
  result=op.run({...raw,...OPERATION_EXAMPLES[mode][id]});
  assert.equal(id==='matrixConditions'?result.exactText:result.value.valorDaExpressao,id==='matrixConditions'?'-12':'2');
 }
});

/** Entradas fixas usadas só nos testes (antigos exercícios), identificadas pelo número original. */
const FIXTURES={
 4:{"mode":"conics","operation":"analyze","inputs":{"equation":"(x-4)^2+(y+2)^2=49"}},
 5:{"mode":"conics","operation":"ellipseEquilateral","inputs":{}},
 6:{"mode":"conics","operation":"hyperbolaEquilateral","inputs":{}},
 9:{"mode":"conics","operation":"analyze","inputs":{"equation":"y^2=12x"}},
 10:{"mode":"conics","operation":"analyze","inputs":{"equation":"(y-3)^2/9-(x+2)^2/16=1"}},
 13:{"mode":"conics","operation":"batch","inputs":{"equations":"2x^2+2y^2-4xy-4y+10=0\nx^2+y^2-5x+4y+10=0\n2x^2+y^2-5x+4y+10=0\n2x^2+y^2+xy-5x+4y+10=0\n2x^2-y^2-4xy-5x+4y+10=0"}},
 16:{"mode":"matrices","operation":"matmul","inputs":{"a":"1,0,2;4,-1,-1","b":"0,1;1,0;2,-1"}},
 17:{"mode":"matrices","operation":"expression","inputs":{"a":"5,2;2,-1","b":"14,-2;3,-1","c":"sqrt(6),sqrt(33);sqrt(2),-1","expression":"det(A)*det(B)/det(C)"}},
 18:{"mode":"matrices","operation":"det","inputs":{"a":"6,3;2,-4"}},
 21:{"mode":"matrices","operation":"classify","inputs":{"a":"0,-1,-4;1,0,2;4,-2,0"}},
 25:{"mode":"matrices","operation":"inv","inputs":{"a":"3,1;2,2"}},
 26:{"mode":"constraints","operation":"complete","inputs":{"a":"1,a,b;2,2,c;3,2,1","propertyA":"symmetric","b":"2,1,2;d,1,1;e,f,1","propertyB":"upper","expression":"2*transpose(A+B)"}},
 27:{"mode":"matrices","operation":"expression","inputs":{"a":"2,1;1,-2","b":"","c":"","expression":"det(2*inv(A))"}},
 28:{"mode":"constraints","operation":"dimensions","inputs":{"nRows":"3","nCols":"2","pCols":"7"}},
 30:{"mode":"systems","operation":"equations","inputs":{"equations":"3x+4y=8\ny=2x-1"}},
 32:{"mode":"systems","operation":"equations","inputs":{"equations":"-3x+2y-z=0\n4x-y+2z=0\nx-3y+4z=0"}},
 34:{"mode":"systems","operation":"equations","inputs":{"equations":"8x-2y=0\n2y+4x=3"}},
 35:{"mode":"transform","operation":"apply","inputs":{"a":"2,-1;1,1","b":"3,4","k":"2"}},
 37:{"mode":"systems","operation":"equations","inputs":{"equations":"x-y+z=3\nx+y+z=7\nx+2y-z=7"}},
 38:{"mode":"systems","operation":"equations","inputs":{"equations":"x-2y+3z=1\nx+y+z=5\n2x-4y+6z=3"}},
 40:{"mode":"parameters","operation":"coplanar","inputs":{"u":"2,-2,0","v":"k,0,2","w":"2,2,-1","symbol":"k"}},
 42:{"mode":"parameters","operation":"angle","inputs":{"u":"p,p-4,0","v":"2,0,-2","angle":"45","symbol":"p"}},
 46:{"mode":"parameters","operation":"directed","inputs":{"u":"-1,0,2","direction":"1,1,1","magnitude":"4*sqrt(3)","sign":"positive","alpha":"3","beta":"2"}},
 50:{"mode":"parameters","operation":"orthogonal","inputs":{"u":"3,4,-5","v":"5k+2,1,7-k","symbol":"k"}},
 51:{"mode":"spatial","operation":"intersect","inputs":{"point":"1,2,5","direction":"1,-2,-3","plane":"2,-1,1,-3"}},
 53:{"mode":"spatial","operation":"angle","inputs":{"direction":"1,1,-2","direction2":"-2,1,1"}},
 54:{"mode":"spatial","operation":"distancePlane","inputs":{"point":"1,3,0","plane":"-1,1,2,4"}},
 55:{"mode":"spatial","operation":"distanceLine","inputs":{"point":"0,2,0","point2":"0,0,1","direction":"2,2,1"}},
 57:{"mode":"spatial","operation":"intersect","inputs":{"point":"0,0,0","direction":"-1,1,2","plane":"1,1,1,-1"}},
 59:{"mode":"spatial","operation":"distancePlane","inputs":{"point":"-4,2,5","plane":"2,1,-2,8"}},
 60:{"mode":"spatial","operation":"linePoints","inputs":{"point":"1,2","point2":"3,-1"}},
 61:{"mode":"spatial","operation":"intersect","inputs":{"point":"1,2,3","direction":"4-1,5-2,6-3","plane":"2,-1,3,-7"}},
 62:{"mode":"spatial","operation":"planeRelation","inputs":{"plane":"2,-1,1,-1","plane2":"1,-1/2,1/2,-9"}}
};
const run=id=>{
 const exercise=FIXTURES[id],mode=STUDY_MODES[exercise.mode];
 const raw={...Object.fromEntries(Object.entries(mode.fields).map(([key,field])=>[key,field.defaultValue])),...exercise.inputs};
 return mode.operations.find(operation=>operation.id===exercise.operation).run(raw);
};

test('extrair ponto e diretor pede somente a equação da reta',()=>{
 const config=STUDY_MODES.spatial,operation=config.operations.find(op=>op.id==='lineEquation');
 assert.ok(operation,'Falta a operação de equação da reta');
 const raw=Object.fromEntries(Object.keys(config.fields).map(key=>[key,'']));
 raw.lineEquation='(x-1)/2 = (y+3)/(-1) = z/4';
 assert.deepEqual(operation.keys,['lineEquation']);
 assert.deepEqual(operation.run(raw).value.point,[1,-3,0]);
 assert.deepEqual(operation.run(raw).value.direction,[2,-1,4]);
});

test('presets de cônicas interpretam as equações originais, inclusive xy implícito',()=>{
 assert.equal(run(4).value.raio,7);
 assert.equal(run(5).exactText,'√2/2');assert.equal(run(6).exactText,'√2');
 assert.deepEqual(run(9).value.foco,[3,0]);
 assert.ok(Math.abs(run(10).value.excentricidade-5/3)<1e-12);
 assert.equal(run(10).exactElements.Excentricidade,'5/3');
 assert.equal(run(4).exactElements.Raio,'7');
 assert.equal(run(9).exactElements.Foco,'(3, 0)');
 assert.deepEqual(Object.values(run(13).value).map(value=>value.tipo),['parábola','circunferência','conjunto vazio','elipse','hipérbole']);
 assert.equal(conicFromEquation('x²+y²=4').value.raio,2);
 assert.throws(()=>conicFromEquation('x^3+y=1'),/grau/);
});

test('presets de matrizes com condições determinam letras e dimensões',()=>{
 assert.deepEqual(run(26).value,[[6,4,6],[6,6,4],[10,6,4]]);
 assert.equal(run(28).value.M,'7 × 2');
});

test('presets vetoriais encontram os parâmetros e constroem o vetor pedido',()=>{
 assert.deepEqual(run(40).value,[-8]);assert.deepEqual(run(42).value,[4]);
 assert.deepEqual(run(46).value,[5,8,14]);assert.deepEqual(run(50).value,[1.25]);
});

test('presets de retas e planos executam distâncias, interseções e formas',()=>{
 assert.deepEqual(run(51).value,[-1,6,11]);assert.ok(Math.abs(run(53).value-60)<1e-10);
 assert.equal(run(54).exactText,'√6');assert.equal(run(55).value,2);
 assert.deepEqual(run(57).value,[-0.5,0.5,1]);assert.equal(run(59).exactText,'8/3');
 assert.deepEqual(run(60).value.direction,[2,-3]);
 assert.equal(run(61).classification,'unique');assert.equal(run(62).classification,'parallel');
});

test('presets de sistemas aceitam as equações sem transposição manual',()=>{
 for(const [id,want] of [[30,'unique'],[32,'unique'],[34,'unique'],[37,'unique'],[38,'inconsistent']]){
  const exercise=FIXTURES[id],r=linearSystemFromEquations(exercise.inputs.equations);
  const result=solveDetailed(r.a,r.b);assert.equal(result.classification,want);
  if(id===30)assert.equal(result.exactText,'[12/11, 13/11]');
  if(id===34)assert.equal(result.exactText,'[1/4, 1]');
  if(id===37)assert.equal(result.exactText,'[4, 2, 1]');
 }
});

test('os modos de estudo só usam campos declarados',()=>{
 for(const [mode,config] of Object.entries(STUDY_MODES))for(const operation of config.operations){
  assert.deepEqual(studyInputKeys(mode,operation.id),operation.keys);
  for(const key of operation.keys)assert.ok(Object.hasOwn(config.fields,key),`${mode}/${operation.id}: ${key}`);
 }
});

test('elipses e hipérboles mostram vértices, focos, diretrizes e assíntotas exatos',()=>{
 const elements=equation=>conicFromEquation(equation).exactElements;
 const shifted=elements('x^2-4y^2-2x-16y-19=0');
 assert.deepEqual(shifted.Vértices,['(-1, -2)','(3, -2)']);
 assert.deepEqual(shifted.Assíntotas,{
  'Ponto-inclinação':['y + 2 = -(1/2)(x - 1)','y + 2 = (1/2)(x - 1)'],
  Reduzida:['y = -(1/2)x - 3/2','y = (1/2)x - 5/2'],
  Geral:['x + 2y + 3 = 0','x - 2y - 5 = 0'],
 });
 assert.deepEqual(elements('(x+1)^2/9-(y-2)^2/16=1').Assíntotas.Geral,['4x + 3y - 2 = 0','4x - 3y + 10 = 0']);
 assert.equal(shifted['Semidistância focal'],'√5');
 const vertical=elements('9y^2-16x^2=144');
 assert.deepEqual(vertical.Focos,['(0, -5)','(0, 5)']);
 assert.deepEqual(vertical.Assíntotas,{'Ponto-inclinação':['y = -(4/3)x','y = (4/3)x'],Reduzida:['y = -(4/3)x','y = (4/3)x'],Geral:['4x + 3y = 0','4x - 3y = 0']});
 assert.deepEqual(vertical.Diretrizes,['y = -16/5','y = 16/5']);
 assert.deepEqual(elements('x^2-y^2=1').Assíntotas.Reduzida,['y = -x','y = x']);
 const ellipse=elements('(x-1)^2/25+(y+2)^2/9=1');
 assert.deepEqual(ellipse.Focos,['(-3, -2)','(5, -2)']);
 assert.deepEqual(ellipse.Diretrizes,['x = -21/4','x = 29/4']);
 assert.equal(ellipse.Assíntotas,undefined);
 assert.equal(elements('x^2+y^2=4').Focos,undefined);
});

test('elementos exatos concordam com os calculados numericamente',()=>{
 const number=text=>evaluateAlgebra(text).value;
 for(const equation of ['x^2/3+y^2/7=1/4','2x^2-3y^2+5x-7y=11','5y^2-2x^2+3y+x=4','3x^2+5y^2-7x+2y=9']){
  const {value,exactElements}=conicFromEquation(equation);
  for(const [name,key] of [['Vértices','vertices'],['Focos','focos']]){
   assert.equal(exactElements[name].length,2,equation);
   const points=exactElements[name].map(text=>text.slice(1,-1).split(', ').map(number));
   for(const point of points)assert.ok(value[key].some(other=>Math.hypot(point[0]-other[0],point[1]-other[1])<1e-9),`${equation} ${name}`);
  }
  if(value.assintotas)for(const text of exactElements.Assíntotas.Reduzida){
   const at=x=>number(text.replace('y = ','').replace(/x/,`*(${x})`).replace(/^(-?)\*/,'$1'));
   assert.ok(value.assintotas.some(({a,b,c})=>[0,1].every(x=>Math.abs(a*x+b*at(x)+c)<1e-9)),`${equation} ${text}`);
  }
 }
});

test('assíntotas de xy=1 saem sem resíduo de arredondamento',()=>{
 const lines=conicFromEquation('x*y=1').value.assintotas.map(line=>formatLineEquation(line)).sort();
 assert.deepEqual(lines,['x = 0','y = 0']);
});

test('equação reduzida das cônicas',()=>{
 const reduced=equation=>conicFromEquation(equation).exactElements['Equação da cônica'].Reduzida[0];
 for(const [equation,expected] of [
  ['x^2-4y^2-2x-16y-19=0','(x - 1)²/4 - (y + 2)² = 1'],
  ['9y^2-16x^2=144','y²/16 - x²/9 = 1'],
  ['9(x-1)^2+25(y+2)^2=225','(x - 1)²/25 + (y + 2)²/9 = 1'],
  ['4x^2+y^2=1','x²/(1/4) + y² = 1'],
  ['x^2+y^2-8x+4y-29=0','(x - 4)² + (y + 2)² = 49'],
  ['x^2=12y-24','x² = 12(y - 2)'],
  ['y^2+2y+8x-23=0','(y + 1)² = -8(x - 3)'],
  ['y=x^2','x² = y'],['y=-(x-1)^2+3','(x - 1)² = -(y - 3)'],
 ])assert.equal(reduced(equation),expected,equation);
 assert.equal(conicFromEquation('x*y=1').exactElements,undefined);
});

test('equação reduzida e assíntotas ponto-inclinação representam a mesma cônica e as mesmas retas',()=>{
 const at=(text,x,y)=>evaluateAlgebra(text.replace(/²/g,'^2').replace(/([\d)])(?=[(xy])/g,'$1*').replace(/x/g,`(${x})`).replace(/y/g,`(${y})`)).value;
 const difference=(equation,x,y)=>{const [left,right]=equation.split(' = ');return at(left,x,y)-at(right,x,y);};
 const points=[[0,0],[1,0],[0,1],[2,-3],[-1.5,2.5],[3,4]];
 for(const equation of ['2x^2-3y^2+5x-7y=11','5y^2-2x^2+3y+x=4','3x^2+5y^2-7x+2y=9','x^2/3+y^2/7=1/4','2x^2+2y^2-3x+5y=1','3x^2-5x+2y=7','-2y^2+3y+5x=1','x^2-2*sqrt(5)*x-y^2=1','x^2-2*(1+sqrt(5))*x+y^2=1']){
  const {value,exactElements}=conicFromEquation(equation),[left,right]=equation.split('=');
  const original=(x,y)=>{const f=side=>evaluateAlgebra(side.replace(/(\d)(?=[xy])/g,'$1*').replace(/x/g,`(${x})`).replace(/y/g,`(${y})`)).value;return f(left)-f(right);};
  const text=exactElements['Equação da cônica'].Reduzida[0];assert.ok(text,equation);
  const pairs=points.map(([x,y])=>[original(x,y),difference(text,x,y)]),[p,q]=pairs.find(([p])=>Math.abs(p)>.1);
  for(const [a,b] of pairs)assert.ok(Math.abs(a*q-b*p)<1e-7*(1+Math.abs(p*q)),`${equation}: ${text}`);
  for(const line of [...exactElements.Assíntotas?.['Ponto-inclinação']??[],...exactElements.Assíntotas?.Geral??[]]){
   assert.ok(value.assintotas.some(({a,b,c})=>points.slice(0,3).every(([x])=>{const y=-(a*x+c)/b;return Math.abs(difference(line,x,y))<1e-9;})),`${equation}: ${line}`);
  }
 }
});
