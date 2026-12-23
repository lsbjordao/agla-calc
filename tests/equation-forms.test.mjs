import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/spatial.js';
import {conicFromEquation} from '../src/study.js';
import {evaluateAlgebra} from '../src/algebra.js';

/** Calcula um lado de equação escrito como na tela, com os valores das letras. */
const side=(text,vars)=>evaluateAlgebra(text.replace(/²/g,'^2').replace(/([\d)])(?=[xyzst(])/g,'$1*').replace(/([xyzst])(?=[xyzst])/g,'$1*').replace(/[xyzst](?![a-z])/g,name=>`(${vars[name]})`)).value;
const holds=(equation,vars,label)=>{const values=equation.split(' = ').map(text=>side(text,vars));for(const value of values)assert.ok(Math.abs(value-values[0])<1e-8,`${label??''} ${equation} em ${JSON.stringify(vars)}: ${values}`);};
const fails=(equations,vars)=>equations.some(equation=>{const values=equation.split(' = ').map(text=>side(text,vars));return values.some(value=>Math.abs(value-values[0])>1e-6);});
const numbers=raw=>raw.split(',').map(text=>evaluateAlgebra(text).value);
const at=point=>Object.fromEntries(['x','y','z'].slice(0,point.length).map((name,i)=>[name,point[i]]));

test('todas as formas da reta passam pelos dois pontos e só por eles',()=>{
 for(const [a,b] of [['1,2','4,6'],['0,0','3,-6'],['1/2,-2/3','5,1/7'],['sqrt(2),1','3,-sqrt(5)'],['3,1','3,5'],['-2,4','7,4'],['1,2,3','4,6,3'],['1,0,-2','0,5,1/3'],['0,0,0','2,-1,sqrt(3)'],['1,1,1','1,1,4']]){
  const {exactElements,approximateElements}=S.lineElements(a,b),forms=exactElements['Equação da reta'],p=numbers(a),q=numbers(b);
  assert.equal(approximateElements,false);
  const on=t=>p.map((x,i)=>x+t*(q[i]-x)),off=on(.3).map((x,i)=>x+[.7,1.9,-1.3][i]);
  for(const [name,equations] of Object.entries(forms)){
   for(const t of [0,1,-1.5])for(const equation of equations)holds(equation,{...at(on(t)),t},`${a} ${b} ${name}`);
   assert.ok(fails(equations,{...at(off),t:.3}),`${name} aceita um ponto fora da reta ${a} ${b}`);
  }
 }
});

test('formas da reta que não existem ficam de fora',()=>{
 const names=(a,b)=>Object.keys(S.lineElements(a,b).exactElements['Equação da reta']);
 assert.deepEqual(names('1,2','4,6'),['Geral','Reduzida','Ponto-inclinação','Paramétrica','Simétrica']);
 assert.deepEqual(names('3,1','3,5'),['Geral','Paramétrica']);
 assert.deepEqual(names('1,2,3','4,6,3'),['Paramétrica','Simétrica','Geral']);
 assert.deepEqual(S.lineElements('1,2,3','4,6,3').exactElements['Equação da reta'],{
  Paramétrica:['x = 1 + 3t','y = 2 + 4t','z = 3'],Simétrica:['(x - 1)/3 = (y - 2)/4','z = 3'],Geral:['4x - 3y + 2 = 0','z - 3 = 0'],
 });
 assert.deepEqual(S.lineFromEquation('(x-1)/2=(y+3)/4=z').exactElements['Equação da reta'].Simétrica,['(x - 1)/2 = (y + 3)/4 = z']);
});

test('todas as formas do plano contêm os três pontos',()=>{
 const forms=(...points)=>S.planeElements(...points).exactElements['Equação do plano'];
 assert.deepEqual(forms('1,0,0','0,2,0','0,0,3'),{Geral:['6x + 3y + 2z - 6 = 0'],Paramétrica:['x = 1 - s - t','y = 2s','z = 3t'],Segmentária:['x + y/2 + z/3 = 1']});
 assert.deepEqual(Object.keys(forms('0,0,0','1,2,0','0,1,3')),['Geral','Paramétrica']);
 assert.deepEqual(forms('0,0,5','1,0,5','0,1,5').Geral,['z - 5 = 0']);
 for(const points of [['1,2,3','4,-1,0','1/2,5,2'],['sqrt(2),0,1','0,1,0','3,2,-1'],['-1,-2,-3','2,0,1','0,4,-5']]){
  const equations=forms(...points),[a,b,c]=points.map(numbers);
  for(const [s,t] of [[0,0],[1,0],[0,1],[2,-1.5]]){const point=a.map((x,i)=>x+s*(b[i]-x)+t*(c[i]-x));for(const list of Object.values(equations))for(const equation of list)holds(equation,{...at(point),s,t});}
  for(const name of ['Geral','Segmentária'])if(equations[name])assert.ok(fails(equations[name],at(a.map((x,i)=>x+[.7,1.9,-1.3][i]))),name);
 }
 assert.throws(()=>forms('0,0,0','1,1,1','2,2,2'));
});

test('as formas da circunferência passam pelos três pontos',()=>{
 const elements=(...points)=>S.circleElements(...points).exactElements;
 assert.deepEqual(elements('1,0','0,1','-1,0'),{'Equação da circunferência':{Reduzida:['x² + y² = 1'],Geral:['x² + y² - 1 = 0']},Centro:'(0, 0)',Raio:'1'});
 for(const points of [['1,2','4,6','-3,0'],['1/2,0','0,3','5,-1'],['sqrt(2),0','0,1','3,3']]){
  const forms=elements(...points)['Equação da circunferência'];
  for(const list of Object.values(forms)){for(const point of points)holds(list[0],at(numbers(point)));assert.ok(fails(list,{x:20,y:-30}));}
 }
 assert.throws(()=>elements('0,0','1,1','2,2'));
});

test('a forma geral da cônica é a mesma curva, com coeficientes inteiros',()=>{
 const general=equation=>conicFromEquation(equation).exactElements['Equação da cônica'].Geral[0];
 assert.equal(general('(x+1)^2/9-(y-2)^2/16=1'),'16x² - 9y² + 32x + 36y - 164 = 0');
 assert.equal(general('(x-4)^2+(y+2)^2=49'),'x² + y² - 8x + 4y - 29 = 0');
 assert.equal(general('y=-2x^2+4x'),'2x² - 4x + y = 0');
 assert.equal(general('x^2/3+y^2/7=1/4'),'28x² + 12y² - 21 = 0');
});

test('entradas sem valor exato são marcadas como aproximadas',()=>{
 const result=S.lineElements('sin(1),0','2,3');
 assert.equal(result.approximateElements,true);
 assert.match(result.exactElements['Equação da reta'].Geral[0],/ = 0$/);
});
