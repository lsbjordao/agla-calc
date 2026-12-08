/** Expressões tipadas e resolução didática; nenhum código fornecido pelo usuário é executado. */
import * as M from './math.js';
import {Exact, ExactUnsupported} from './exact.js';

const fail=message=>{throw new M.GaalError(message);};
const ZERO=Exact.rational(0n),ONE=Exact.rational(1n);
const attempt=fn=>{try{return fn();}catch(error){if(error instanceof ExactUnsupported)return null;throw error;}};
const finite=value=>{if(!Number.isFinite(value))fail('Resultado indefinido ou fora da faixa numérica.');return value;};
const scalar=(value,exact=null,label='')=>({kind:'scalar',value:finite(exact?exact.toNumber():value),exact,label});
const matrix=(value,exact=null,label='')=>({kind:'matrix',value:exact?exact.map(row=>row.map(x=>finite(x.toNumber()))):value,exact,label});
const exactText=entity=>entity.exact?(entity.kind==='scalar'?entity.exact.toString():entity.exact.map(row=>'[ '+row.map(x=>x.toString()).join('    ')+' ]').join('\n')):null;
const inputText=entity=>entity.exact?(entity.kind==='scalar'?entity.exact.toExpression():entity.exact.map(row=>row.map(x=>x.toExpression()).join(', ')).join('; ')):null;
const describe=entity=>exactText(entity)??M.formatValue(entity.value);
const showMatrix=A=>A.map(row=>row.map(x=>x.toString()));
const numericMatrix=A=>A.map(row=>row.map(x=>finite(x.toNumber())));
const clone=A=>A.map(row=>row.slice());
const exactIdentity=n=>Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i===j?ONE:ZERO));

function requireSquare(entity){
 if(entity.kind!=='matrix'||entity.value.length!==entity.value[0].length)fail('Esta operação exige uma matriz quadrada.');
 return entity.value.length;
}
function requireScalar(entity){if(entity.kind!=='scalar')fail('Esta operação exige um escalar.');}
function exactProduct(A,B){
 return A.map(row=>B[0].map((_,j)=>row.reduce((sum,x,k)=>sum.add(x.mul(B[k][j])),ZERO)));
}

function reduceExact(input,cols,initial){
 const A=clone(input),pivots=[],stages=[{description:initial,matrix:showMatrix(A)}];
 const save=description=>stages.push({description,matrix:showMatrix(A)});
 let row=0;
 for(let col=0;col<cols&&row<A.length;col++){
  const pivot=A.findIndex((r,i)=>i>=row&&!r[col].isZero());
  if(pivot<0)continue;
  if(pivot!==row){[A[row],A[pivot]]=[A[pivot],A[row]];save(`L${row+1} ↔ L${pivot+1}: colocar um pivô não nulo na posição.`);}
  const divisor=A[row][col];
  if(!divisor.sub(ONE).isZero()){
   A[row]=A[row].map(x=>x.div(divisor));
   save(`L${row+1} ← L${row+1} / (${divisor}): tornar o pivô igual a 1.`);
  }
  for(let i=0;i<A.length;i++)if(i!==row&&!A[i][col].isZero()){
   const factor=A[i][col];
   A[i]=A[i].map((x,j)=>x.sub(factor.mul(A[row][j])));
   save(`L${i+1} ← L${i+1} − (${factor})L${row+1}: zerar a coluna do pivô.`);
  }
  pivots.push({row,col});row++;
 }
 return {matrix:A,pivots,stages};
}

function determinantExact(input){
 const A=clone(input);let result=ONE;
 for(let col=0;col<A.length;col++){
  const pivot=A.findIndex((row,i)=>i>=col&&!row[col].isZero());
  if(pivot<0)return ZERO;
  if(pivot!==col){[A[pivot],A[col]]=[A[col],A[pivot]];result=result.neg();}
  const value=A[col][col];result=result.mul(value);
  for(let i=col+1;i<A.length;i++)if(!A[i][col].isZero()){
   const factor=A[i][col].div(value);
   for(let j=col;j<A.length;j++)A[i][j]=A[i][j].sub(factor.mul(A[col][j]));
  }
 }
 return result;
}

function inverseExact(A){
 const I=exactIdentity(A.length),r=reduceExact(A.map((row,i)=>[...row,...I[i]]),A.length,'Matriz ampliada [A | I]');
 if(r.pivots.length!==A.length)fail('Matriz singular: não existe inversa.');
 return r.matrix.map(row=>row.slice(A.length));
}

function binary(op,a,b,steps){
 let result;
 if(a.kind==='scalar'&&b.kind==='scalar'){
  const exponent=b.exact?.rational(),integerExponent=exponent?.d===1n;
  if(op==='^'&&b.exact&&!integerExponent&&a.value<0)fail('Esta potência com base negativa não tem resultado real definido neste modo.');
  const ex=a.exact&&b.exact&&(op!=='^'||integerExponent)?attempt(()=>({'+':()=>a.exact.add(b.exact),'-':()=>a.exact.sub(b.exact),'*':()=>a.exact.mul(b.exact),'/':()=>a.exact.div(b.exact),'^':()=>a.exact.pow(b.value)})[op]()):null;
  const value=ex?ex.toNumber():({'+':()=>a.value+b.value,'-':()=>a.value-b.value,'*':()=>a.value*b.value,'/':()=>{if(b.value===0)fail('Divisão por zero.');return a.value/b.value;},'^':()=>a.value**b.value})[op]();
  result=scalar(value,ex);
  // Múltiplos racionais de π (pi, pi/6, -5*pi/12…), para seno, cosseno e tangente exatos.
  if(!ex){const rat=x=>x.exact&&x.exact.rational()!==null;const k=attempt(()=>op==='*'&&a.pi&&rat(b)?a.pi.mul(b.exact):op==='*'&&b.pi&&rat(a)?b.pi.mul(a.exact):op==='/'&&a.pi&&rat(b)&&!b.exact.isZero()?a.pi.div(b.exact):op==='+'&&a.pi&&b.pi?a.pi.add(b.pi):op==='-'&&a.pi&&b.pi?a.pi.sub(b.pi):null);if(k)result.pi=k;}
  if(op==='/'&&ex&&b.exact&&[...b.exact.terms.keys()].some(n=>n>1)){
   let numerator=a.exact,denominator=b.exact;
   if([...denominator.terms.values()].every(c=>c.n<0n)){numerator=numerator.neg();denominator=denominator.neg();}
   const terms=[...denominator.terms].sort(([r],[s])=>r-s);
   const explanation=terms.length===2?attempt(()=>{
    const x=new Exact([terms[0]]),y=new Exact([terms[1]]),conjugate=x.sub(y),xx=x.mul(x),yy=y.mul(y),norm=xx.sub(yy),product=numerator.mul(conjugate);
    return [
     `Racionalização: (${numerator}) / (${denominator}). O conjugado do denominador é ${conjugate}.`,
     `Multiplicamos numerador e denominador por (${conjugate}): [(${numerator}) × (${conjugate})] / [(${denominator}) × (${conjugate})].`,
     `No denominador, usamos (u + v)(u − v) = u² − v²: (${x})² − (${y})² = ${xx} − ${yy} = ${norm}.`,
     `Simplificando: (${product}) / (${norm}) = ${describe(result)}.`
    ];
   }):null;
   steps.push(...(explanation??[`Racionalização: (${describe(a)}) / (${describe(b)}) = ${describe(result)}. Multiplicamos numerador e denominador pelo conjugado para eliminar as raízes do denominador.`]));
  }
 }else if(op==='+'||op==='-'){
  if(a.kind!=='matrix'||b.kind!=='matrix')fail('Soma e subtração exigem duas matrizes ou dois escalares.');
  if(a.value.length!==b.value.length||a.value[0].length!==b.value[0].length)fail('As matrizes devem ter as mesmas dimensões.');
  const ex=a.exact&&b.exact?attempt(()=>a.exact.map((row,i)=>row.map((x,j)=>op==='+'?x.add(b.exact[i][j]):x.sub(b.exact[i][j])))):null;
  result=matrix(ex?null:(op==='+'?M.matadd(a.value,b.value):M.matsub(a.value,b.value)),ex);
 }else if(op==='*'){
  if(a.kind==='matrix'&&b.kind==='matrix'){
   if(a.value[0].length!==b.value.length)fail('Dimensões incompatíveis para multiplicação de matrizes.');
   const ex=a.exact&&b.exact?attempt(()=>exactProduct(a.exact,b.exact)):null;
   result=matrix(ex?null:M.matmul(a.value,b.value),ex);
  }else{
   const s=a.kind==='scalar'?a:b,m=a.kind==='matrix'?a:b;
   const ex=s.exact&&m.exact?attempt(()=>m.exact.map(row=>row.map(x=>x.mul(s.exact)))):null;
   result=matrix(ex?null:M.mscale(s.value,m.value),ex);
  }
 }else if(op==='/'&&a.kind==='matrix'&&b.kind==='scalar'){
  result=binary('*',a,binary('/',scalar(1,ONE),b,steps),steps);
 }else if(op==='^'&&a.kind==='matrix'&&b.kind==='scalar'){
  const n=requireSquare(a),k=b.value;
  if(!Number.isInteger(k)||Math.abs(k)>100||(b.exact&&b.exact.rational()?.d!==1n))fail('A potência deve ser um inteiro entre −100 e 100.');
  const ex=a.exact&&n<=8?attempt(()=>{
   let base=k<0?inverseExact(a.exact):a.exact,out=exactIdentity(n),power=Math.abs(k);
   while(power){if(power%2)out=exactProduct(out,base);power=Math.floor(power/2);if(power)base=exactProduct(base,base);}
   return out;
  }):null;
  result=matrix(ex?null:M.power(a.value,k),ex);
 }else fail('Operação incompatível com os tipos informados. Use inv(A) para a inversa.');
 result.label=`(${a.label||describe(a)}${op}${b.label||describe(b)})`;
 return result;
}

// sin, cos e tan exatos para múltiplos de π/12 (ângulos notáveis): só frações e raízes quadradas.
const SQ=n=>Exact.sqrt(Exact.rational(BigInt(n)));
const SIN_TWELFTHS=[ZERO,SQ(6).sub(SQ(2)).div(Exact.rational(4n)),Exact.rational(1n,2n),SQ(2).div(Exact.rational(2n)),SQ(3).div(Exact.rational(2n)),SQ(6).add(SQ(2)).div(Exact.rational(4n)),ONE];
function sinTwelfths(k){
 k=((k%24)+24)%24;
 const base=k<=6?k:k<=12?12-k:k<=18?k-12:24-k;
 return k>12?SIN_TWELFTHS[base].neg():SIN_TWELFTHS[base];
}
function trigExact(key,arg){
 const coefficient=arg.pi?arg.pi.rational():arg.exact?.isZero()?{n:0n,d:1n}:null;
 if(!coefficient||(12n*coefficient.n)%coefficient.d!==0n)return null;
 const k=Number(12n*coefficient.n/coefficient.d);
 if(!Number.isSafeInteger(k))return null;
 const sin=sinTwelfths(k),cos=sinTwelfths(k+6);
 if(key==='sin')return sin;
 if(key==='cos')return cos;
 if(cos.isZero())fail('Tangente indefinida: cos = 0 neste ângulo.');
 return attempt(()=>sin.div(cos));
}
function call(name,args,steps){
 const key=name.toLowerCase();
 if(['det','inv','transpose','transposta','tr','trace'].includes(key)){
  if(args.length!==1||args[0].kind!=='matrix')fail(`${name} exige uma matriz.`);
  const a=args[0],label=a.label||'matriz';let result;
  if(key==='transpose'||key==='transposta'){
   result=matrix(M.transpose(a.value),a.exact?a.exact[0].map((_,j)=>a.exact.map(row=>row[j])):null);
  }else if(key==='tr'||key==='trace'){
   requireSquare(a);const ex=a.exact?attempt(()=>a.exact.reduce((s,row,i)=>s.add(row[i]),ZERO)):null;
   result=scalar(ex?0:M.trace(a.value),ex);
  }else{
   const n=requireSquare(a),ex=a.exact&&n<=8?attempt(()=>key==='det'?determinantExact(a.exact):inverseExact(a.exact)):null;
   result=key==='det'?scalar(ex?0:M.det(a.value),ex):matrix(ex?null:M.inv(a.value),ex);
   if(key==='det'&&n===2){
    const cell=(i,j)=>a.exact?a.exact[i][j].toString():M.fmt(a.value[i][j]);
    steps.push(`det(${label}) = (${cell(0,0)}) × (${cell(1,1)}) − (${cell(0,1)}) × (${cell(1,0)}) = ${describe(result)}.`);
   }else steps.push(`${name}(${label}) = ${describe(result)}.${key==='det'?' Eliminação triangular: produto dos pivôs, com troca de sinal a cada troca de linhas.':''}`);
  }
  result.label=`${name}(${label})`;return result;
 }
 if(['cross','vetorial','dot','escalar'].includes(key)){
  if(args.length!==2||args.some(x=>x.kind!=='matrix'))fail(`${name} exige dois vetores (matrizes 1×n ou n×1).`);
  const flat=x=>{const [m,n]=[x.value.length,x.value[0].length];if(m!==1&&n!==1)fail(`${name} exige vetores: matrizes com uma linha ou uma coluna.`);return {values:x.value.flat(),exact:x.exact?x.exact.flat():null,column:n===1&&m>1};};
  const u=flat(args[0]),v=flat(args[1]);
  if(u.values.length!==v.values.length)fail('Os vetores precisam ter a mesma dimensão.');
  const label=`${name}(${args.map(x=>x.label||describe(x)).join(', ')})`;
  if(key==='dot'||key==='escalar'){
   const ex=u.exact&&v.exact?attempt(()=>u.exact.reduce((s,x,i)=>s.add(x.mul(v.exact[i])),ZERO)):null;
   const result=scalar(ex?0:M.dot(u.values,v.values),ex,label);steps.push(`${label} = ${describe(result)}: soma dos produtos das componentes.`);return result;
  }
  if(u.values.length!==3)fail('O produto vetorial exige vetores de ℝ³.');
  const ex=u.exact&&v.exact?attempt(()=>{const [a,b,c]=u.exact,[d,e,f]=v.exact;return [b.mul(f).sub(c.mul(e)),c.mul(d).sub(a.mul(f)),a.mul(e).sub(b.mul(d))];}):null;
  const values=ex?null:M.cross(u.values,v.values),shape=w=>u.column?w.map(x=>[x]):[w];
  const result=matrix(ex?null:shape(values),ex?shape(ex):null,label);
  steps.push(`${label} = (u₂v₃ − u₃v₂, u₃v₁ − u₁v₃, u₁v₂ − u₂v₁) = ${describe(result)}.`);
  return result;
 }
 if(['adj','adjunta','adjugate'].includes(key)){
  if(args.length!==1||args[0].kind!=='matrix')fail(`${name} exige uma matriz.`);
  const a=args[0],n=requireSquare(a),label=`${name}(${a.label||'matriz'})`;
  const minor=(A,i,j)=>A.filter((_,r)=>r!==i).map(row=>row.filter((_,c)=>c!==j));
  const ex=a.exact&&n<=8?attempt(()=>n===1?[[ONE]]:a.exact.map((_,i)=>a.exact.map((__,j)=>{const d=determinantExact(minor(a.exact,j,i));return (i+j)%2?d.neg():d;}))):null;
  const numeric=()=>n===1?[[1]]:a.value.map((_,i)=>a.value.map((__,j)=>((i+j)%2?-1:1)*M.det(minor(a.value,j,i))));
  const result=matrix(ex?null:numeric(),ex,label);
  steps.push(`${label} = transposta da matriz dos cofatores Cᵢⱼ = (−1)^(i+j)·det(Mᵢⱼ) = ${describe(result)}. Vale A·adj(A) = det(A)·I.`);
  return result;
 }
 if(['rank','posto','nullity','nulidade'].includes(key)){
  if(args.length!==1||args[0].kind!=='matrix')fail(`${name} exige uma matriz.`);
  const a=args[0],label=a.label||'matriz',r=rankNullityOf(a),isRank=key==='rank'||key==='posto',v=isRank?r.rank:r.nullity;
  const result=scalar(v,Exact.rational(BigInt(v)),`${name}(${label})`);
  steps.push(isRank?`${name}(${label}) = ${v}: número de pivôs na forma escalonada reduzida.`:`${name}(${label}) = ${r.cols} − ${r.rank} = ${v}: número de colunas menos o posto (dimensão do núcleo).`);
  return result;
 }
 const functions={sin:Math.sin,cos:Math.cos,tan:Math.tan,asin:Math.asin,acos:Math.acos,atan:Math.atan,abs:Math.abs,sqrt:Math.sqrt,ln:Math.log,log:Math.log10,exp:Math.exp,floor:Math.floor,ceil:Math.ceil,round:Math.round,sign:Math.sign,min:Math.min,max:Math.max,pow:Math.pow};
 if(!Object.hasOwn(functions,key))fail('Função desconhecida: '+name);
 const expected=key==='pow'?2:['min','max'].includes(key)?null:1;
 if(args.length===0||(expected!==null&&args.length!==expected))fail(`Número de argumentos inválido para ${name}.`);
 args.forEach(requireScalar);
 if(key==='pow')return binary('^',args[0],args[1],steps);
 let ex=null;
 if(args[0].exact&&key==='sqrt')ex=attempt(()=>Exact.sqrt(args[0].exact));
 if(['sin','cos','tan'].includes(key))ex=trigExact(key,args[0]);
 if(args[0].exact&&key==='abs')ex=attempt(()=>args[0].exact.sign()<0?args[0].exact.neg():args[0].exact);
 return scalar(ex?0:functions[key](...args.map(x=>x.value)),ex,`${name}(${args.map(x=>x.label||describe(x)).join(',')})`);
}

function parseEntity(text,context={},steps=[]){
 let source=String(text??'').trim().replace(/×|·/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/π/g,'pi').replace(/\^T\b|ᵀ/g,"'").replace(/(\d)\s*√/g,'$1*√').replace(/√\s*(\d+(?:\.\d+)?)/g,'sqrt($1)').replace(/√\s*\(/g,'sqrt(');
 if(!source)fail('Digite uma expressão.');
 if(source.length>4096)fail('Expressão muito longa.');
 const tokens=[],pattern=/\s*([A-Za-z_][A-Za-z_0-9]*|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[()+\-*/^%,'])\s*/gy;
 let index=0,depth=0,p=0;
 while(index<source.length){pattern.lastIndex=index;const match=pattern.exec(source);if(!match)fail('Símbolo inválido perto de: '+source.slice(index,index+12));tokens.push(match[1]);index=pattern.lastIndex;if(tokens.length>400)fail('Expressão muito longa.');}
 const peek=()=>tokens[p],pop=()=>tokens[p++],cache=new Map();
 function atom(){
  const token=pop();
  if(token===undefined)fail('Expressão incompleta.');
  if(token==='+'||token==='-'){
   const value=calc(25);return token==='-'?binary('*',scalar(-1,Exact.rational(-1n),'-1'),value,steps):value;
  }
  if(token==='('){const value=calc(0);if(pop()!==')')fail('Falta fechar parênteses.');return value;}
  if(/^\d|^\./.test(token))return scalar(Number(token),attempt(()=>Exact.fromDecimal(token)),token);
  if(/^[A-Za-z_]/.test(token)){
   if(peek()==='('){
    pop();const args=[];
    if(peek()!==')'){args.push(calc(0));while(peek()===','){pop();args.push(calc(0));}}
    if(pop()!==')')fail('Falta fechar parênteses.');return call(token,args,steps);
   }
   if(token==='pi'){const value=scalar(Math.PI,null,'pi');value.pi=ONE;return value;}
   if(token==='e')return scalar(Math.E,null,'e');
   if(!Object.hasOwn(context,token))fail(`Informe a matriz ou o valor ${token}.`);
   if(!cache.has(token)){
    const raw=context[token];
    const entity=typeof raw==='string'?parseMatrixEntity(raw):typeof raw==='number'?scalar(raw):raw;
    if(!entity||!['matrix','scalar'].includes(entity.kind))fail(`Valor inválido para ${token}.`);
    entity.label=token;cache.set(token,entity);
   }
   return cache.get(token);
  }
  fail('Símbolo inesperado: '+token);
 }
 function calc(min){
  if(++depth>64)fail('Expressão com aninhamento excessivo.');
  let left=atom();
  while(true){
   let op=peek(),prec=op==='+'||op==='-'?10:op==='*'||op==='/'?20:op==='^'?30:op==='%'||op==="'"?40:-1;
   const implicit=op==='('||/^[A-Za-z_\d.]/.test(op??'');
   if(prec<0&&implicit){op='*';prec=20;}
   if(prec<min)break;
   if(!implicit||peek()==='*')pop();
   if(op==="'"){left=call('transpose',[left],steps);continue;}
   if(op==='%'){left=binary('/',left,scalar(100,Exact.rational(100n),'100'),steps);continue;}
   const right=calc(prec+(op==='^'?0:1));left=binary(op,left,right,steps);
  }
  depth--;return left;
 }
 const result=calc(0);if(p!==tokens.length)fail('Expressão contém símbolos inesperados.');return result;
}

function rawRows(input){
 let source=String(input??'').trim().replace(/^\[/,'').replace(/\]$/,'');
 if(!source)fail('Informe as linhas da matriz.');
 source=source.replace(/\]\s*,\s*\[/g,';').replace(/[\[\]]/g,'');
 return source.split(/;|\n/).map(x=>x.trim()).filter(Boolean).map(row=>row.split(/[\s,]+/).filter(Boolean));
}
function parseMatrixEntity(raw){
 const cells=rawRows(raw).map(row=>row.map(cell=>parseEntity(cell)));
 if(cells.some(row=>row.some(cell=>cell.kind!=='scalar')))fail('As células devem ser escalares.');
 const values=cells.map(row=>row.map(cell=>cell.value));M.validateMatrix(values);
 const ex=cells.every(row=>row.every(cell=>cell.exact))?cells.map(row=>row.map(cell=>cell.exact)):null;
 return matrix(values,ex);
}

function factorMatrix(entity){
 if(entity.kind!=='matrix'||!entity.exact)return null;
 const gcd=(a,b)=>{a=a<0n?-a:a;b=b<0n?-b:b;while(b)[a,b]=[b,a%b];return a;};
 const coefficients=entity.exact.flat().flatMap(x=>[...x.terms.values()]);
 if(!coefficients.length)return null;
 let denominator=1n;for(const c of coefficients)denominator=denominator/gcd(denominator,c.d)*c.d;
 const numerator=coefficients.reduce((g,c)=>gcd(g,c.n*(denominator/c.d)),0n);
 const factor=attempt(()=>Exact.rational(numerator,denominator));
 if(!factor||factor.sub(ONE).isZero())return null;
 const reduced=attempt(()=>entity.exact.map(row=>row.map(x=>x.div(factor).toString())));
 return reduced?{factor:factor.toString(),entries:reduced}:null;
}

export function evaluateAlgebra(text,context={}){
 const steps=[],entity=parseEntity(text,context,steps);
 const exact=exactText(entity);
 steps.push(`${text} = ${exact??M.formatValue(entity.value)}${exact?' (resultado exato).':' (aproximação numérica).'}`);
 return {value:entity.value,exactText:exact,exactInput:inputText(entity),steps,factored:factorMatrix(entity)};
}

/** Forma expandida da solução geral: (−1 + 9t, 2 − 4t, t). */
function expandedExact(particular,basis){
 const params=basis.map((_,i)=>basis.length===1?'t':'t'+(i+1));
 const component=i=>{
  const terms=[];
  if(!particular[i].isZero())terms.push({neg:particular[i].sign()<0,body:(particular[i].sign()<0?particular[i].neg():particular[i]).toString()});
  basis.forEach((v,j)=>{const c=v[i];if(c.isZero())return;const neg=c.sign()<0,abs=neg?c.neg():c,text=abs.sub(ONE).isZero()?'':abs.toString();terms.push({neg,body:text?(/^[\d]+$/.test(text)?text+params[j]:`(${text})${params[j]}`):params[j]});});
  if(!terms.length)return '0';
  return terms.map((t,k)=>k===0?(t.neg?'−':'')+t.body:(t.neg?' − ':' + ')+t.body).join('');
 };
 return '('+particular.map((_,i)=>component(i)).join(', ')+')';
}
function generalExact(particular,basis,variables){
 const names=variables??(particular.length<=3?['x','y','z'].slice(0,particular.length):particular.map((_,i)=>'x'+(i+1)));
 const tuple=v=>'('+v.map(x=>x.toString()).join(', ')+')';
 return `(${names.join(', ')}) = ${tuple(particular)}`+basis.map((v,i)=>` + ${basis.length===1?'t':'t'+(i+1)}·${tuple(v)}`).join('');
}

/** Etapas do Gauss–Jordan em [A | I] para a inversa (exato até 8×8); null fora do domínio exato. */
export function inverseStages(rawA){
 const a=parseMatrixEntity(rawA),n=a.value.length;
 if(n!==a.value[0].length||!a.exact||n>8)return null;
 return attempt(()=>{
  const I=exactIdentity(n),r=reduceExact(a.exact.map((row,i)=>[...row,...I[i]]),n,'Monte [A | I]: A à esquerda e a identidade à direita.');
  const stages=r.stages.map(stage=>({...stage,split:n})),invertible=r.pivots.length===n;
  stages.push({description:invertible?'O lado esquerdo virou I, então o lado direito é A⁻¹.':`O lado esquerdo não chega a I: ${n-r.pivots.length===1?'uma linha ficou':`${n-r.pivots.length} linhas ficaram`} sem pivô (zeros à esquerda). A não é inversível (det A = 0).`});
  return {stages,invertible};
 });
}

export function solveDetailed(rawA,rawB,variables){
 const a=parseMatrixEntity(rawA),bCells=String(rawB??'').trim().replace(/^\[/,'').replace(/\]$/,'').split(/[\s,]+/).filter(Boolean).map(x=>parseEntity(x));
 const b=bCells.map(x=>{requireScalar(x);return x.value;});M.validateVector(b);
 if(a.value.length!==b.length)fail('b deve ter um valor por linha de A.');
 const n=a.value[0].length;
 if(variables&&(!Array.isArray(variables)||variables.length!==n||new Set(variables).size!==n||variables.some(name=>! /^[A-Za-z][A-Za-z0-9_]*$/.test(name))))fail('Nomes de incógnitas inválidos para o sistema.');
 const ex=a.exact&&bCells.every(x=>x.exact)&&Math.max(n,b.length)<=8?attempt(()=>{
  const eb=bCells.map(x=>x.exact),r=reduceExact(a.exact.map((row,i)=>[...row,eb[i]]),n,'Matriz ampliada inicial [A | b]');
  const inconsistent=r.matrix.find(row=>row.slice(0,n).every(x=>x.isZero())&&!row[n].isZero());
  const rank=r.pivots.length,classification=inconsistent?'inconsistent':rank===n?'unique':'infinite';
  const free=Array.from({length:n},(_,i)=>i).filter(i=>!r.pivots.some(p=>p.col===i));
  const particular=Array(n).fill(ZERO);
  for(const p of r.pivots)particular[p.col]=r.matrix[p.row][n];
  const basis=free.map(col=>{const v=Array(n).fill(ZERO);v[col]=ONE;for(const p of r.pivots)v[p.col]=r.matrix[p.row][col].neg();return v;});
  const general=classification==='inconsistent'?'Sem solução':generalExact(particular,classification==='infinite'?basis:[],variables);
  const expanded=classification==='infinite'?expandedExact(particular,basis):null;
  const generalLines=expanded?`${general}\n${' '.repeat(general.indexOf('=')) }= ${expanded}`:general;
  const explanation=inconsistent?`SI: a linha reduzida exige 0 = ${inconsistent[n]}, uma contradição. Posto(A) = ${rank} e posto([A | b]) = ${rank+1}.`:classification==='unique'?`SPD: posto(A) = posto([A | b]) = ${rank}, igual ao número de incógnitas. Cada coluna de incógnita tem um pivô; a solução é única.`:`SPI: posto(A) = posto([A | b]) = ${rank} < ${n}. Há ${free.length} variável(is) livre(s), que podem assumir qualquer valor real.`;
  const numerical=inconsistent?null:particular.map(x=>x.toNumber());
  return {classification,homogeneous:eb.every(x=>x.isZero()),particular:numerical,rank,augmentedRank:inconsistent?rank+1:rank,free,basis:classification==='infinite'?basis.map(v=>v.map(x=>x.toNumber())):[],rref:numericMatrix(r.matrix),exactRref:r.matrix.map(row=>row.map(x=>x.toExpression())),steps:r.stages.slice(1).map(s=>s.description),stages:r.stages,residual:inconsistent?null:M.norm(M.vsub(M.matvec(a.value,numerical),b)),exact:true,exactText:inconsistent?null:classification==='unique'?'['+particular.map(x=>x.toString()).join(', ')+']':generalLines,expandedSolution:expanded,exactInput:inconsistent?null:classification==='unique'?particular.map(x=>x.toExpression()).join(', '):null,generalSolution:general,explanation};
 }):null;
 if(ex)return ex;
 const r=M.solve(a.value,b),classification={unique:'SPD',infinite:'SPI',inconsistent:'SI'}[r.classification];
 const general=M.generalSolution(r),namedGeneral=variables?general.replace(/^\([^)]*\)/,`(${variables.join(', ')})`):general;
 return {...r,exact:false,exactText:null,exactInput:null,generalSolution:namedGeneral,explanation:`${classification}: classificação por eliminação numérica com tolerância. Esta entrada está fora do domínio ou do limite do modo exato (até 8×8).`,stages:[{description:'Matriz ampliada inicial [A | b] (aproximação numérica)',matrix:a.value.map((row,i)=>[...row,b[i]].map(M.fmt))},...r.steps.map(description=>({description})),{description:'Forma escalonada reduzida (aproximação numérica)',matrix:r.rref.map(row=>row.map(M.fmt))}]};
}

/**
 * Posto, nulidade e base do núcleo N(A) por Gauss–Jordan em A.
 * Exato até 8×8 (frações e raízes); fora disso, eliminação numérica com tolerância.
 */
export function rankNullity(rawA){return rankNullityOf(parseMatrixEntity(rawA));}
function rankNullityOf(a){
 const m=a.value.length,n=a.value[0].length;
 const names=Array.from({length:n},(_,i)=>n<=3?['x','y','z'][i]:`x${i+1}`);
 const summarize=({rank,pivotCols,basis,stages,exact})=>{
  const nullity=n-rank,free=Array.from({length:n},(_,i)=>i).filter(i=>!pivotCols.includes(i));
  return {exact,rank,nullity,rows:m,cols:n,pivotColumns:pivotCols.map(c=>c+1),freeVariables:free.map(c=>names[c]),basis,stages,
   explanation:`posto(A) = ${rank} pivô(s) na forma escalonada reduzida; nulidade(A) = ${n} − ${rank} = ${nullity}, o número de variáveis livres de Ax = 0.`};
 };
 const ex=a.exact&&Math.max(m,n)<=8?attempt(()=>{
  const r=reduceExact(a.exact,n,'Matriz A inicial'),pivotCols=r.pivots.map(p=>p.col);
  const basis=Array.from({length:n},(_,i)=>i).filter(i=>!pivotCols.includes(i)).map(col=>{const v=Array(n).fill(ZERO);v[col]=ONE;for(const p of r.pivots)v[p.col]=r.matrix[p.row][col].neg();return v;});
  const stages=[...r.stages,{description:`Forma escalonada reduzida: ${r.pivots.length} linha(s) com pivô e ${m-r.pivots.length} linha(s) nula(s).`}];
  return summarize({exact:true,rank:r.pivots.length,pivotCols,stages,basis:basis.map(v=>({text:'('+v.map(x=>x.toString()).join(', ')+')',value:v.map(x=>finite(x.toNumber()))}))});
 }):null;
 if(ex)return ex;
 const g=M.elimination(a.value,{reduced:true,steps:true}),R=g.matrix,pivotCols=g.pivots.map(p=>p.col);
 const basis=Array.from({length:n},(_,i)=>i).filter(i=>!pivotCols.includes(i)).map(col=>{const v=Array(n).fill(0);v[col]=1;g.pivots.forEach((p,row)=>{v[p.col]=R[row][col]===0?0:-R[row][col];});return v;});
 return summarize({exact:false,rank:g.rank,pivotCols,
  basis:basis.map(v=>({text:'('+v.map(M.fmt).join(', ')+')',value:v})),
  stages:[{description:'Matriz A inicial (aproximação numérica)',matrix:a.value.map(row=>row.map(M.fmt))},...g.steps.map(description=>({description})),{description:'Forma escalonada reduzida (aproximação numérica)',matrix:R.map(row=>row.map(M.fmt))}]});
}

/** Matriz tipada (valores e forma exata, se houver) a partir do texto do formulário. */
export function exactEntity(raw){return parseMatrixEntity(raw);}
/** Base do núcleo de uma matriz exata, lida da forma escalonada reduzida. */
export function exactNullSpace(E){
 const n=E[0].length,r=reduceExact(E,n,''),pivotCols=r.pivots.map(p=>p.col);
 return Array.from({length:n},(_,i)=>i).filter(i=>!pivotCols.includes(i)).map(col=>{const v=Array(n).fill(ZERO);v[col]=ONE;for(const p of r.pivots)v[p.col]=r.matrix[p.row][col].neg();return v;});
}
/** Forma escalonada reduzida exata, com as etapas do Gauss–Jordan. */
export function exactReduce(E,cols,initial){return reduceExact(E,cols??E[0].length,initial??'Matriz inicial');}
export {inverseExact as exactInverse,determinantExact as exactDeterminant,exactProduct};
