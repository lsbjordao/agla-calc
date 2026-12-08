/**
 * Autovalores e autovetores, diagonalização (inclusive ortogonal), Gram–Schmidt,
 * projeção sobre subespaço e condições de consistência de Ax = b.
 * Aritmética exata com racionais e raízes quadradas (até 8×8); nenhuma aproximação
 * é apresentada como exata.
 */
import {Exact,ExactUnsupported} from './exact.js';
import {GaalError} from './math.js';
import {exactEntity,exactNullSpace,exactInverse,exactProduct,exactReduce} from './algebra.js';

const fail=message=>{throw new GaalError(message);};
const ZERO=Exact.rational(0n),ONE=Exact.rational(1n);
const R=(n,d=1)=>Exact.rational(BigInt(n),BigInt(d));
const attempt=fn=>{try{return fn();}catch(error){if(error instanceof ExactUnsupported)return null;throw error;}};
const abs=n=>n<0n?-n:n;
const gcd=(a,b)=>{a=abs(a);b=abs(b);while(b)[a,b]=[b,a%b];return a;};
const SUB='₀₁₂₃₄₅₆₇₈₉';
const sub=i=>String(i).split('').map(d=>SUB[d]).join('');
const SUP={'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹'};
const sup=k=>String(k).split('').map(d=>SUP[d]).join('');

const tuple=v=>'('+v.map(x=>x.toString()).join(', ')+')';
const matrixText=A=>A.map(row=>row.map(x=>x.toString()));
const dot=(u,v)=>u.reduce((s,x,i)=>s.add(x.mul(v[i])),ZERO);
const scale=(c,v)=>v.map(x=>x.mul(c));
const minus=(u,v)=>u.map((x,i)=>x.sub(v[i]));
const columns=vs=>vs[0].map((_,i)=>vs.map(v=>v[i]));
const identity=n=>Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i===j?ONE:ZERO));
const equalMatrix=(A,B)=>A.every((row,i)=>row.every((x,j)=>x.sub(B[i][j]).isZero()));

function exactMatrix(raw,{square=false}={}){
 const entity=exactEntity(raw);
 if(!entity.exact)fail('Use números, frações, raízes ou seno, cosseno e tangente de múltiplos de π/12, como cos(pi/6), para o cálculo exato.');
 const m=entity.exact.length,n=entity.exact[0].length;
 if(Math.max(m,n)>8)fail('Este cálculo exato aceita matrizes de até 8×8.');
 if(square&&m!==n)fail('Esta operação exige uma matriz quadrada.');
 return entity.exact;
}
const rational=x=>x.rational();

/** Vetor com entradas racionais reescrito com inteiros primos entre si (mesma direção). */
function integral(v){
 const parts=v.map(rational);
 if(parts.some(p=>!p))return v;
 let den=1n;for(const p of parts)den=den/gcd(den,p.d)*p.d;
 const nums=parts.map(p=>p.n*(den/p.d)),g=nums.reduce((a,b)=>gcd(a,b),0n)||1n;
 return nums.map(n=>Exact.rational(n/g));
}

// ---------------------------------------------------------------- polinômios
/** Coeficientes c₀…cₙ de det(λI − A) pelo método de Faddeev–LeVerrier (exato). */
function characteristic(A){
 const n=A.length,c=Array(n+1).fill(ZERO);c[n]=ONE;
 let Mk=A.map(row=>row.map(()=>ZERO));
 for(let k=1;k<=n;k++){
  Mk=exactProduct(A,Mk).map((row,i)=>row.map((x,j)=>i===j?x.add(c[n-k+1]):x));
  const AM=exactProduct(A,Mk);
  c[n-k]=AM.reduce((s,row,i)=>s.add(row[i]),ZERO).neg().div(R(k));
 }
 return c;
}
const evaluate=(c,x)=>c.reduceRight((acc,a)=>acc.mul(x).add(a),ZERO);
/** Divisão de c(λ) por (λ − r); c em ordem crescente de grau. */
function deflate(c,r){
 const n=c.length-1,q=Array(n).fill(ZERO);let carry=ZERO;
 for(let k=n;k>=1;k--){carry=c[k].add(carry.mul(r));q[k-1]=carry;}
 return q;
}
function polyText(c,variable='λ'){
 const terms=[];
 for(let k=c.length-1;k>=0;k--){
  const a=c[k];if(a.isZero())continue;
  const negative=a.sign()<0,size=negative?a.neg():a,text=size.toString(),one=size.sub(ONE).isZero();
  const power=k===0?'':k===1?variable:variable+sup(k);
  const coefficient=k===0?text:one?'':/[+\- ]/.test(text)?`(${text})`:text;
  terms.push({negative,body:coefficient+power});
 }
 if(!terms.length)return '0';
 return terms.map((t,i)=>i===0?(t.negative?'−':'')+t.body:(t.negative?' − ':' + ')+t.body).join('');
}
function divisors(n){
 const out=[];
 for(let d=1;d*d<=n;d++)if(n%d===0){out.push(d);if(d*d!==n)out.push(n/d);}
 return out;
}
/** Raízes racionais pelo teorema das raízes racionais; devolve null se os coeficientes forem grandes demais. */
function rationalRoot(c){
 const parts=c.map(rational);
 if(parts.some(p=>!p))return null;
 let den=1n;for(const p of parts)den=den/gcd(den,p.d)*p.d;
 const ints=parts.map(p=>p.n*(den/p.d));
 if(ints[0]===0n)return ZERO;
 const a0=abs(ints[0]),an=abs(ints.at(-1));
 if(a0>10n**12n||an>10n**12n)return null;
 for(const p of divisors(Number(a0)))for(const q of divisors(Number(an)))for(const sign of [1,-1]){
  const r=R(sign*p,q);
  if(evaluate(c,r).isZero())return r;
 }
 return null;
}
/** Raízes reais aproximadas (Durand–Kerner) de um polinômio sem raízes racionais. */
function numericRoots(c){
 const a=c.map(x=>x.toNumber()),n=a.length-1,lead=a[n],p=a.map(x=>x/lead);
 let z=Array.from({length:n},(_,k)=>({re:Math.cos(2*Math.PI*k/n+0.4)*1.1,im:Math.sin(2*Math.PI*k/n+0.4)*1.1}));
 const mul=(x,y)=>({re:x.re*y.re-x.im*y.im,im:x.re*y.im+x.im*y.re});
 const div=(x,y)=>{const d=y.re*y.re+y.im*y.im;return {re:(x.re*y.re+x.im*y.im)/d,im:(x.im*y.re-x.re*y.im)/d};};
 const value=x=>p.reduceRight((acc,coef)=>({re:acc.re*x.re-acc.im*x.im+coef,im:acc.re*x.im+acc.im*x.re}),{re:0,im:0});
 for(let it=0;it<500;it++){
  z=z.map((zi,i)=>{let den={re:1,im:0};z.forEach((zj,j)=>{if(i!==j)den=mul(den,{re:zi.re-zj.re,im:zi.im-zj.im});});const step=div(value(zi),den);return {re:zi.re-step.re,im:zi.im-step.im};});
 }
 return z;
}

// ---------------------------------------------------------------- autovalores
function spectrum(A){
 const n=A.length,poly=characteristic(A);
 let rest=poly;const found=[];
 while(rest.length>1){
  const r=rationalRoot(rest);if(!r)break;
  found.push(r);rest=deflate(rest,r);
 }
 const real=[],complex=[],approximate=[];
 const add=value=>{const hit=real.find(e=>e.value.sub(value).isZero());if(hit)hit.algebraic++;else real.push({value,algebraic:1});};
 found.forEach(add);
 const degree=rest.length-1;
 if(degree===2){
  const [c0,c1,c2]=rest,disc=c1.mul(c1).sub(R(4).mul(c2).mul(c0)),half=c1.neg().div(R(2).mul(c2));
  if(disc.sign()<0){
   const im=attempt(()=>Exact.sqrt(disc.neg()).div(R(2).mul(c2)));
   const imText=im?(im.sub(ONE).isZero()?'':im.toString()):String(Math.sqrt(-disc.toNumber())/(2*c2.toNumber()));
   const reText=half.isZero()?'':half.toString()+' ';
   complex.push({text:`${reText}± ${imText}i`.trim(),approx:!im});
  }else{
   const root=attempt(()=>Exact.sqrt(disc));
   if(root){const d=root.div(R(2).mul(c2));add(half.sub(d));add(half.add(d));}
   else{const s=Math.sqrt(disc.toNumber())/(2*c2.toNumber());approximate.push(half.toNumber()-s,half.toNumber()+s);}
  }
 }else if(degree>2){
  for(const z of numericRoots(rest)){
   if(Math.abs(z.im)<1e-7*Math.max(1,Math.abs(z.re)))approximate.push(z.re);
   else if(z.im>0)complex.push({text:`${+z.re.toFixed(6)} ± ${+z.im.toFixed(6)}i`,approx:true});
  }
 }
 real.sort((x,y)=>x.value.sub(y.value).sign());
 approximate.sort((x,y)=>x-y);
 for(const e of real){
  const B=A.map((row,i)=>row.map((x,j)=>i===j?x.sub(e.value):x));
  e.basis=exactNullSpace(B).map(integral);
  e.geometric=e.basis.length;
 }
 // p(λ) = det(A − λI) = (−1)ⁿ det(λI − A)
 const shown=n%2?poly.map(x=>x.neg()):poly;
 return {n,poly:shown,real,complex,approximate,exact:!approximate.length&&!complex.some(c=>c.approx)};
}

const eigenLine=e=>`λ = ${e.value} (multiplicidade algébrica ${e.algebraic}, geométrica ${e.geometric})`;
const spanText=basis=>basis.length?'⟨'+basis.map(tuple).join(', ')+'⟩':'{0}';

export function eigenAnalysis(raw){
 const A=exactMatrix(raw,{square:true}),s=spectrum(A);
 const value={'Polinômio característico':`p(λ) = det(A − λI) = ${polyText(s.poly)}`};
 const lines=s.real.map(eigenLine);
 s.approximate.forEach(x=>lines.push(`λ ≈ ${+x.toFixed(8)} (aproximação numérica)`));
 s.complex.forEach(c=>lines.push(c.approx?`λ ≈ ${c.text} (par complexo aproximado: não é autovalor real)`:`λ = ${c.text} (par complexo: não é autovalor real)`));
 value['Autovalores']=lines.length?lines:['Nenhum autovalor real'];
 for(const e of s.real)value[`Autoespaço de λ = ${e.value}`]=spanText(e.basis);
 const total=s.real.reduce((sum,e)=>sum+e.geometric,0);
 const diagonalizable=!s.complex.length&&!s.approximate.length&&total===s.n;
 value['Diagonalizável em ℝ']=diagonalizable?`Sim: há ${s.n} autovetores linearmente independentes.`:s.complex.length?'Não: há autovalores complexos.':s.approximate.length?'Indeterminado no cálculo exato: há autovalores só aproximados.':`Não: a soma das multiplicidades geométricas é ${total} < ${s.n}.`;
 const steps=[
  `p(λ) = det(A − λI) = ${polyText(s.poly)}.`,
  ...s.real.map(e=>`λ = ${e.value} anula p(λ); o núcleo de A − (${e.value})I tem dimensão ${e.geometric}: ${spanText(e.basis)}.`),
  ...(s.approximate.length?['Raízes irracionais de grau maior que 2: aproximadas numericamente (sem autoespaço exato).']:[])
 ];
 return {value,note:'Os autovalores são as raízes de p(λ); cada autoespaço é o núcleo de A − λI.',exact:s.exact,extra:{steps}};
}

function diagonalData(raw){
 const A=exactMatrix(raw,{square:true}),s=spectrum(A);
 if(s.complex.length)fail('A não é diagonalizável em ℝ: o polinômio característico tem raízes complexas.');
 if(s.approximate.length)fail('Os autovalores não são racionais nem raízes quadradas: fora do cálculo exato da diagonalização.');
 const total=s.real.reduce((sum,e)=>sum+e.geometric,0);
 if(total<s.n){
  const bad=s.real.filter(e=>e.geometric<e.algebraic).map(e=>`λ = ${e.value} (algébrica ${e.algebraic}, geométrica ${e.geometric})`).join('; ');
  fail(`A não é diagonalizável: faltam autovetores independentes em ${bad}.`);
 }
 return {A,s};
}

export function diagonalize(raw){
 const {A,s}=diagonalData(raw);
 const vectors=s.real.flatMap(e=>e.basis),values=s.real.flatMap(e=>e.basis.map(()=>e.value));
 const P=columns(vectors),D=values.map((x,i)=>values.map((_,j)=>i===j?x:ZERO));
 const Pinv=exactInverse(P);
 if(!equalMatrix(exactProduct(exactProduct(Pinv,A),P),D))fail('Falha interna na verificação de P⁻¹AP = D.');
 return {value:{'P (autovetores nas colunas)':matrixText(P),'D (autovalores na diagonal)':matrixText(D),'P⁻¹':matrixText(Pinv),'Verificação':'P⁻¹AP = D (conferido com aritmética exata)'},
  note:'A ordem das colunas de P corresponde à ordem dos autovalores na diagonal de D.',exact:true,
  extra:{steps:s.real.map(e=>`λ = ${e.value}: ${e.basis.length} coluna(s) de P, ${spanText(e.basis)}.`)}};
}

/** Gram–Schmidt exato; devolve a base ortogonal e os índices descartados (dependentes). */
function orthogonalize(vectors,steps=[]){
 const basis=[],dropped=[];
 vectors.forEach((v,j)=>{
  let w=v;const parts=[];
  basis.forEach((u,i)=>{const c=dot(v,u).div(dot(u,u));if(!c.isZero()){w=minus(w,scale(c,u));parts.push(`(${c})u${sub(i+1)}`);}});
  if(w.every(x=>x.isZero())){dropped.push(j);steps.push(`v${sub(j+1)} é combinação dos anteriores: descartado.`);return;}
  basis.push(w);
  steps.push(`u${sub(basis.length)} = v${sub(j+1)}${parts.map(p=>' − '+p).join('')} = ${tuple(w)}.`);
 });
 return {basis,dropped};
}
function normalize(u){
 const n2=dot(u,u);
 const exact=attempt(()=>{const n=Exact.sqrt(n2);return u.map(x=>x.div(n));});
 if(exact)return {text:tuple(exact),exact:true,vector:exact};
 const n=Math.sqrt(n2.toNumber());
 return {text:'('+u.map(x=>+(x.toNumber()/n).toFixed(8)).join(', ')+') (aproximado)',exact:false};
}

export function orthogonalDiagonalize(raw){
 const A=exactMatrix(raw,{square:true});
 if(!equalMatrix(A,columns(A)))fail('A diagonalização ortogonal exige uma matriz simétrica (Aᵀ = A).');
 const {s}=diagonalData(raw),steps=[],P=[],Q=[],values=[];let exact=true;
 for(const e of s.real){
  const {basis}=orthogonalize(e.basis,[]);
  steps.push(`λ = ${e.value}: base ortogonal do autoespaço ${spanText(basis)}.`);
  for(const u of basis){P.push(u);values.push(e.value);const unit=normalize(u);exact&&=unit.exact;Q.push(unit);}
 }
 const D=values.map((x,i)=>values.map((_,j)=>i===j?x:ZERO));
 const value={'Q (colunas ortonormais)':exact?matrixText(columns(Q.map(q=>q.vector))):Q.map((q,i)=>`q${sub(i+1)} = ${q.text}`),'D (autovalores na diagonal)':matrixText(D)};
 if(exact){
  const Qm=columns(Q.map(q=>q.vector));
  if(!equalMatrix(exactProduct(exactProduct(columns(Qm),A),Qm),D))fail('Falha interna na verificação de QᵀAQ = D.');
  value['Verificação']='QᵀAQ = D e QᵀQ = I (conferido com aritmética exata)';
 }else value['Colunas ortogonais (antes de normalizar)']=matrixText(columns(P));
 return {value,note:'Autovetores de autovalores distintos de uma matriz simétrica são ortogonais; dentro de cada autoespaço aplica-se Gram–Schmidt.',exact,extra:{steps}};
}

export function gramSchmidt(raw){
 const V=exactMatrix(raw),steps=[];
 const {basis,dropped}=orthogonalize(V,steps);
 const units=basis.map(normalize);
 const value={'Base ortogonal':basis.map((u,i)=>`u${sub(i+1)} = ${tuple(u)}`),'Base ortonormal':units.map((q,i)=>`q${sub(i+1)} = ${q.text}`)};
 if(dropped.length)value['Vetores descartados (dependentes)']=dropped.map(j=>`v${sub(j+1)} = ${tuple(V[j])}`);
 value['Dimensão do espaço gerado']=basis.length;
 return {value,note:'Cada linha de A é um vetor vᵢ. uⱼ = vⱼ − Σ (vⱼ·uᵢ)/(uᵢ·uᵢ) uᵢ; qⱼ = uⱼ/‖uⱼ‖.',exact:units.every(q=>q.exact),extra:{steps}};
}

export function projectOntoSpan(rawA,rawB){
 const V=exactMatrix(rawA),B=exactMatrix(rawB),b=B.flat();
 if(B.length!==1&&B[0].length!==1)fail('Informe b como um vetor (uma linha ou uma coluna).');
 if(b.length!==V[0].length)fail('b deve ter o mesmo número de componentes que os vetores (linhas) de A.');
 const steps=[],{basis}=orthogonalize(V,steps);
 let p=b.map(()=>ZERO);
 basis.forEach((u,i)=>{const c=dot(b,u).div(dot(u,u));p=p.map((x,k)=>x.add(c.mul(u[k])));steps.push(`(b·u${sub(i+1)})/(u${sub(i+1)}·u${sub(i+1)}) = ${c}.`);});
 const perp=minus(b,p),d2=dot(perp,perp),dist=attempt(()=>Exact.sqrt(d2));
 return {value:{'Projeção de b sobre W':tuple(p),'Componente ortogonal b − proj':tuple(perp),'Distância de b a W':dist?dist.toString():`√(${d2}) ≈ ${+Math.sqrt(d2.toNumber()).toFixed(8)}`,'Base ortogonal de W':basis.map((u,i)=>`u${sub(i+1)} = ${tuple(u)}`)},
  note:'W é o espaço gerado pelas linhas de A. proj = Σ (b·uᵢ)/(uᵢ·uᵢ) uᵢ com uma base ortogonal {uᵢ} de W (Gram–Schmidt).',exact:true,extra:{steps}};
}

/** Condições sobre b = (b₁,…,bₘ) para que Ax = b tenha solução: y·b = 0 para y no núcleo de Aᵀ. */
export function consistencyConditions(raw){
 const A=exactMatrix(raw),m=A.length,At=columns(A);
 const Y=exactNullSpace(At).map(integral),rank=m-Y.length;
 const equation=y=>{
  const terms=[];y.forEach((c,i)=>{if(c.isZero())return;const neg=c.sign()<0,size=(neg?c.neg():c),one=size.sub(ONE).isZero(),t=size.toString();terms.push({neg,body:(one?'':/[+\- ]/.test(t)?`(${t})`:t)+'b'+sub(i+1)});});
  return terms.map((t,k)=>k===0?(t.neg?'−':'')+t.body:(t.neg?' − ':' + ')+t.body).join('')+' = 0';
 };
 const reduced=exactReduce(A,A[0].length,'Matriz A');
 const value={'Posto de A':rank,'Condições sobre b':Y.length?Y.map(equation):['Nenhuma: Ax = b tem solução para todo b.']};
 return {value,note:Y.length?`Ax = b tem solução se e só se b satisfaz ${Y.length===1?'a condição':'as '+Y.length+' condições'} acima (b ortogonal ao núcleo de Aᵀ).`:'O posto de A é igual ao número de linhas: o sistema é sempre possível.',exact:true,
  stages:reduced.stages,extra:{steps:[`Escalonando [A | b], cada linha nula de A gera uma condição sobre b; equivalentemente, b deve ser ortogonal a cada vetor do núcleo de Aᵀ: ${spanText(Y)}.`]}};
}
