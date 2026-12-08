/** Traços e referências de elementos viram equações escalares; nenhuma entrada é executada. */
import {completeMatrices,matrixRows} from './parameters.js';
import {evaluateAlgebra} from './algebra.js';
import {parsePolynomial} from './polynomial.js';
import {Exact,ExactUnsupported} from './exact.js';
import {GaalError} from './math.js';

const fail=message=>{throw new GaalError(message);};
const text=value=>String(value??'').trim();
const serialize=matrix=>matrix.map(row=>row.join(',')).join(';');

function secondMatrix(source,A){
 if(!source)return null;
 if(/\bA\b/.test(source)&&!/[;,\n]/.test(source)){
  const match=source.replace(/\s+/g,'').match(/^([+-]?)(?:(.+)\*)?(A|transpose\(A\))$/);
  if(!match)fail('Na definição de B, use uma matriz por linhas, A, -A, k*A ou k*transpose(A), com k constante.');
  const factorSource=match[2]??'1';let depth=0;
  for(let i=0;i<factorSource.length;i++){
   const char=factorSource[i],before=factorSource[i-1];
   if(char==='(')depth++;if(char===')')depth--;
   if(depth===0&&i>0&&/[+-]/.test(char)&&!/[*/^+-]/.test(before)&&!(/[eE]/.test(before)&&/\d/.test(factorSource[i-2]??'')))fail('Na definição de B, coloque fatores com soma ou subtração entre parênteses: (1+2)*A.');
  }
  const factor=`${match[1]}(${match[2]??'1'})`;
  const k=parsePolynomial(factor,[],0).get('')??Exact.rational(0n);
  const cells=match[3]==='A'?A:A[0].map((_,j)=>A.map(row=>row[j]));
  return cells.map(row=>row.map(cell=>`(${k.toExpression()})*(${cell})`));
 }
 return matrixRows(source);
}

function expandReferences(source,matrices){
 const get=name=>{if(!matrices[name])fail(`A matriz ${name} não foi informada.`);return matrices[name];};
 let expanded=text(source).replace(/(?<![A-Za-z_])(?:trace|tr)\s*\(\s*([AB])\s*\)/g,(_,name)=>{
  const matrix=get(name);
  if(matrix.length!==matrix[0].length)fail(`O traço de ${name} exige uma matriz quadrada.`);
  return '('+matrix.map((row,i)=>`(${row[i]})`).join('+')+')';
 });
 expanded=expanded.replace(/(?<![A-Za-z_])([AB])\s*\[([^\]]*)\]/g,(_,name,indices)=>{
  const match=indices.match(/^\s*([1-9]\d*)\s*,\s*([1-9]\d*)\s*$/);
  if(!match)fail('Use índices inteiros positivos, como A[1,2]; a primeira posição é 1.');
  const matrix=get(name),i=Number(match[1])-1,j=Number(match[2])-1;
  if(i>=matrix.length||j>=matrix[0].length)fail(`Índices fora das dimensões de ${name}: ${matrix.length}×${matrix[0].length}.`);
  return `(${matrix[i][j]})`;
 });
 if(/[\[\]]/.test(expanded))fail('Referência de elemento inválida. Use A[linha,coluna] ou B[linha,coluna].');
 return expanded;
}

/** Condições lineares nas células; a expressão final usa os valores já determinados. */
export function solveMatrixConditions({a,propertyA='none',b='',propertyB='none',conditions='',expression='A'}={}){
 try{
  const A=matrixRows(a),B=secondMatrix(text(b),A),matrices={A,B};
  if([...A.flat(),...(B?.flat()??[])].some(cell=>/(?<![A-Za-z_])[AB](?![A-Za-z_0-9])/.test(cell)))fail('A e B são nomes reservados para as matrizes. Use letras minúsculas para as incógnitas das células.');
  const original=text(conditions).split(/\n|;/).map(text).filter(Boolean);
  if(original.length>40)fail('Use no máximo 40 condições, uma equação por linha.');
  if(original.some(condition=>condition.split('=').length!==2||condition.split('=').some(side=>!side.trim())))fail('Cada condição deve ser uma equação com um sinal =, como trace(A)=14. Separe relações encadeadas em linhas diferentes.');
  const equations=original.map(condition=>expandReferences(condition,matrices));
  const completed=completeMatrices(serialize(A),propertyA,B?serialize(B):'',propertyB,'A',equations);
  const resolvedA=matrixRows(completed.extra.resolvedA),resolvedB=B?matrixRows(completed.extra.resolvedB):null;
  const requested=text(expression)||'A';
  const expanded=expandReferences(requested,{A:resolvedA,B:resolvedB}).replace(/(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[A-Za-z_][A-Za-z_0-9]*/g,name=>
   Object.hasOwn(completed.extra.assignments,name)?`(${completed.extra.assignments[name]})`:name);
  const result=evaluateAlgebra(expanded,{A:completed.extra.resolvedA,...(B?{B:completed.extra.resolvedB}:{})});
  const show=matrix=>matrix?.map(row=>row.map(cell=>evaluateAlgebra(cell).exactText??cell));
  const summary={assignments:Object.entries(completed.extra.assignments).map(([name,value])=>`${name} = ${evaluateAlgebra(value).exactText??value}`).join('; ')||'Não há incógnitas.',resolvedA:show(resolvedA),...(B?{resolvedB:show(resolvedB)}:{})};
  return {...result,summary,...(completed.stages?{stages:completed.stages}:{}),note:'As propriedades e equações determinam as incógnitas antes de avaliar a expressão. Índices de elementos começam em 1.',extra:{
   steps:[...original.map((condition,i)=>`${condition} → ${equations[i]}.`),...completed.extra.steps.slice(0,-1),`Substituindo os elementos em ${requested}: ${expanded}.`,...result.steps],
   ...summary,assignments:completed.extra.assignments
  }};
 }catch(error){
  if(error instanceof ExactUnsupported)fail('As condições excedem os limites da aritmética exata suportada. Simplifique as expressões.');
  throw error;
 }
}
