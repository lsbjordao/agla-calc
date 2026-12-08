import test from 'node:test';
import assert from 'node:assert/strict';
import {eigenAnalysis,diagonalize,orthogonalDiagonalize,gramSchmidt,projectOntoSpan,consistencyConditions} from '../src/spectral.js';
import {evaluateAlgebra} from '../src/algebra.js';

const flat=v=>JSON.stringify(v);

test('autovalores n×n: polinômio, multiplicidades e autoespaços exatos',()=>{
 const r=eigenAnalysis('2,1,1;1,2,1;1,1,2');
 assert.equal(r.exact,true);
 assert.match(flat(r.value),/−λ³ \+ 6λ² − 9λ \+ 4/);
 assert.match(flat(r.value),/λ = 1 \(multiplicidade algébrica 2, geométrica 2\)/);
 assert.match(flat(r.value),/λ = 4 \(multiplicidade algébrica 1, geométrica 1\)/);
 assert.match(flat(r.value),/Sim: há 3 autovetores/);
});
test('autovalores: matriz defeituosa, raízes irracionais e complexas',()=>{
 assert.match(flat(eigenAnalysis('1,1;0,1').value),/Não: a soma das multiplicidades geométricas é 1 < 2/);
 assert.match(flat(eigenAnalysis('1,1;1,0').value),/√5/);
 assert.match(flat(eigenAnalysis('0,-1;1,0').value),/par complexo/);
 assert.throws(()=>eigenAnalysis('1,2,3'));
 assert.throws(()=>eigenAnalysis('pi,1;1,1'));
});
test('diagonalização devolve P e D verificadas e recusa casos sem base de autovetores',()=>{
 const r=diagonalize('4,1;2,3');
 assert.equal(r.exact,true);
 assert.match(flat(r.value),/P⁻¹AP = D/);
 assert.throws(()=>diagonalize('1,1;0,1'),/não é diagonalizável/);
 assert.throws(()=>diagonalize('0,-1;1,0'),/complexas/);
});
test('diagonalização ortogonal exige simetria e ortonormaliza autoespaços repetidos',()=>{
 const r=orthogonalDiagonalize('2,1,1;1,2,1;1,1,2');
 assert.match(flat(r.value),/QᵀAQ = D e QᵀQ = I/);
 assert.match(flat(r.value),/√/);
 assert.throws(()=>orthogonalDiagonalize('1,2;3,4'),/simétrica/);
});
test('Gram–Schmidt descarta dependentes e informa a dimensão',()=>{
 const r=gramSchmidt('1,1;2,2');
 assert.match(flat(r.value),/Vetores descartados/);
 assert.match(flat(r.value),/"Dimensão do espaço gerado":"?1/);
 assert.match(flat(gramSchmidt('1,1,0;1,0,1;0,1,1').value),/"Dimensão do espaço gerado":"?3/);
});
test('projeção de b sobre o espaço gerado pelas linhas de A',()=>{
 const r=projectOntoSpan('0,2,0;1,-1,1','1,2,0');
 assert.match(flat(r.value),/\(1\/2, 2, 1\/2\)/);
 assert.throws(()=>projectOntoSpan('1,0','1,2,3'),/mesmo número de componentes/);
});
test('condições de consistência para b simbólico',()=>{
 const r=consistencyConditions('1,-3;3,1;1,7;2,4');
 assert.match(r.note,/as 2 condições/);
 assert.match(consistencyConditions('1,0;0,1').note,/sempre possível/);
 const one=consistencyConditions('1,2;2,4');
 assert.match(one.note,/a condição acima/);
 assert.match(flat(one.value),/2b₁ − b₂ = 0|−2b₁ \+ b₂ = 0/);
});
test('expressões aceitam cross, dot e adj',()=>{
 const m={A:'1,2,0;3,-1,4;2,0,1',u:'1,0,0',v:'0,1,0'};
 assert.deepEqual(evaluateAlgebra('A*adj(A)',m).value,[[9,0,0],[0,9,0],[0,0,9]]);
 assert.deepEqual(evaluateAlgebra('cross(u,v)',m).value,[[0,0,1]]);
 assert.equal(evaluateAlgebra('dot(u,u)',m).value,1);
 assert.throws(()=>evaluateAlgebra('cross(A,u)',m));
});
