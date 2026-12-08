import test from 'node:test';
import assert from 'node:assert/strict';

const solve=async input=>(await import('../src/matrix-conditions.js')).solveMatrixConditions(input);
const question={a:'a,0,0;1-3*2,b,0;1-3*3,2-3*3,c',propertyA:'lower',b:'-A',propertyB:'none',conditions:'trace(A)=14\nA[1,1]=2*A[2,2]\nA[1,1]=4*A[3,3]',expression:'B[1,3]+B[2,2]+B[3,1]'};

test('resolve Q73 diretamente pelo traço, relações de elementos e B=-A',async()=>{
 const r=await solve(question);
 assert.equal(r.value,4);assert.equal(r.exactText,'4');
 assert.deepEqual(r.extra.assignments,{a:'8',b:'4',c:'2'});
 assert.deepEqual(r.extra.resolvedA,[['8','0','0'],['-5','4','0'],['-8','-7','2']]);
 assert.deepEqual(r.extra.resolvedB,[['-8','0','0'],['5','-4','0'],['8','7','-2']]);
 assert.ok(r.extra.steps.length>=8);
 assert.equal(r.stages[0].matrix.length,3,'Equações triviais 0=0 não devem ocupar as etapas de resolução');
});

test('recalcula o resultado ao alterar o traço ou a expressão pedida',async()=>{
 assert.equal((await solve({...question,conditions:question.conditions.replace('14','21')})).exactText,'2');
 assert.equal((await solve({...question,expression:'a+b+c'})).exactText,'14');
 assert.equal((await solve({...question,expression:'A+B'})).exactText,'[ 0    0    0 ]\n[ 0    0    0 ]\n[ 0    0    0 ]');
});

test('combina propriedades de duas matrizes explícitas com relações entre seus elementos',async()=>{
 const r=await solve({a:'a,c;1,b',propertyA:'symmetric',b:'d,0;0,e',propertyB:'diagonal',conditions:'tr(A)=5\na=2b\ntrace(B)=10\nB[1,1]=3*A[1,2]',expression:'A[1,1]+B[2,2]'});
 assert.equal(r.exactText,'31/3');
 assert.deepEqual(r.extra.assignments,{a:'10/3',c:'1',b:'5/3',d:'3',e:'7'});
});

test('B derivada admite fator exato e transposta, inclusive matriz retangular',async()=>{
 const r=await solve({a:'x,2,3;4,5,y',b:'(3/2)*transpose(A)',conditions:'x=1\ny=6',expression:'B[3,2]'});
 assert.equal(r.exactText,'9');
 assert.deepEqual(r.extra.resolvedB,[['3/2','6'],['3','15/2'],['9/2','9']]);
});

test('preserva radicais e aceita condições constantes sem incógnitas',async()=>{
 const r=await solve({a:'a,0;0,b',conditions:'trace(A)=3*sqrt(2)\na=2b',expression:'A[1,1]-A[2,2]'});
 assert.equal(r.exactText,'√2');
 assert.equal((await solve({a:'1,0;0,2',conditions:'trace(A)=3',expression:'det(A)'})).exactText,'2');
 assert.equal((await solve({a:'1,x;2,3',propertyA:'symmetric',expression:'det(A)'})).exactText,'-1');
});

test('multiplicação implícita não confunde incógnitas com constantes científicas',async()=>{
 assert.equal((await solve({a:'e',conditions:'e=3',expression:'2e'})).exactText,'6');
 assert.equal((await solve({a:'a',conditions:'2A[1,1]=4',expression:'2a+2A[1,1]'})).exactText,'8');
 assert.equal((await solve({a:'a',conditions:'2trace(A)=4',expression:'1e2+2a'})).exactText,'104');
});

test('nomes A e B são reservados para matrizes',async()=>{
 for(const name of ['A','B'])await assert.rejects(solve({a:`${name},1`,conditions:'A[1,1]=2',expression:'A'}),/reservad|minúscul/i);
});

test('definição de B não muda a precedência de fatores com soma ou subtração',async()=>{
 for(const b of ['1+2*A','-1+2*A','3-2*A'])await assert.rejects(solve({a:'1,2;3,4',b,expression:'B'}),/parênteses|definição/i);
 assert.deepEqual((await solve({a:'1,2;3,4',b:'(1+2)*A',expression:'B'})).value,[[3,6],[9,12]]);
 assert.deepEqual((await solve({a:'1,2;3,4',b:'-1e-2*A',expression:'B'})).value,[[-.01,-.02],[-.03,-.04]]);
});

test('distingue condições contraditórias de condições insuficientes',async()=>{
 await assert.rejects(solve({a:'a,0;0,b',conditions:'trace(A)=3\na+b=4',expression:'A'}),/inconsisten|contradi/i);
 await assert.rejects(solve({a:'a,0;0,b',conditions:'trace(A)=3',expression:'A'}),/insuficien|indetermin|livre/i);
 await assert.rejects(solve({a:'1',conditions:'A[1,1]=2',expression:'A'}),/inconsisten|contradi/i);
});

test('rejeita relações não lineares, índices inválidos, B ausente e traço retangular',async()=>{
 for(const [input,pattern] of [
  [{a:'a,0;0,b',conditions:'a*b=2',expression:'A'},/linear|grau 1/i],
  [{a:'1,2;3,4',expression:'A[0,1]'},/índice|índices|posição/i],
  [{a:'1,2;3,4',expression:'A[1.5,1]'},/índice|índices|posição/i],
  [{a:'1,2;3,4',expression:'A[1,3]'},/índice|índices|posição/i],
  [{a:'1,2;3,4',conditions:'B[1,1]=0',expression:'A'},/B.*informad/i],
  [{a:'1,2;3,4',expression:'B[1,1]'},/B.*informad/i],
  [{a:'1,2,3;4,5,6',conditions:'trace(A)=6',expression:'A'},/quadrada/i],
  [{a:'a',conditions:'a+1',expression:'A'},/equação|igual|=/i],
  [{a:'1',conditions:Array(41).fill('1=1').join('\n'),expression:'A'},/40/],
  [{a:'1',b:'inv(A)',expression:'B'},/B|definição|aceita/i],
  [{a:'1',expression:'globalThis.alert(1)'},/inválid|símbolo|desconhecid/i]
 ])await assert.rejects(solve(input),pattern,JSON.stringify(input));
});
