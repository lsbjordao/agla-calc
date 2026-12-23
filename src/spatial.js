/** Retas, planos e distâncias com expressões escalares seguras e aritmética exata. */
import {evaluateAlgebra} from './algebra.js';
import {GaalError, fmt} from './math.js';
import {parseLineEquation} from './line-equation.js';
import {parsePolynomial} from './polynomial.js';
import {circleForms,lineForms,planeForms} from './equation-forms.js';

const fail=message=>{throw new GaalError(message);};
function scalar(expression){
 const result=evaluateAlgebra(String(expression));
 if(typeof result.value!=='number')fail('As coordenadas devem ser expressões escalares.');
 return {...result,expression:result.exactInput??String(result.value)};
}
const approximate=value=>{if(!Number.isFinite(value))fail('Resultado indefinido ou fora da faixa numérica.');return {value,exactText:null,exactInput:null,expression:String(value)};};
const zero=()=>scalar('0');
const calc=(a,op,b)=>{
 if(a.exactText!==null&&b.exactText!==null)return scalar(`(${a.expression})${op}(${b.expression})`);
 if(op==='/'&&b.value===0)fail('Divisão por zero.');
 return approximate(op==='+'?a.value+b.value:op==='-'?a.value-b.value:op==='*'?a.value*b.value:a.value/b.value);
};
const add=(a,b)=>calc(a,'+',b),sub=(a,b)=>calc(a,'-',b),mul=(a,b)=>calc(a,'*',b),div=(a,b)=>calc(a,'/',b);
const neg=a=>a.exactText!==null?scalar(`-(${a.expression})`):approximate(-a.value);
const isZero=a=>a.exactText!==null?a.exactText==='0':a.value===0;
const show=a=>a.exactText??fmt(a.value);
const values=v=>v.map(a=>a.value);
const tuple=v=>'('+v.map(show).join(', ')+')';
function splitCoordinates(raw){
 const source=String(raw??'').trim().replace(/^\[/,'').replace(/\]$/,'');
 const parts=[];let start=0,depth=0;
 for(let i=0;i<source.length;i++){
  if(source[i]==='(')depth++;
  if(source[i]===')')depth--;
  if(source[i]===','&&depth===0){parts.push(source.slice(start,i));start=i+1;}
 }
 parts.push(source.slice(start));
 if(parts.some(x=>!x.trim()))fail('Informe todas as coordenadas, separadas por vírgulas.');
 return parts.map(scalar);
}
function vector(raw,dimension=null){
 const v=splitCoordinates(raw);
 if(dimension?v.length!==dimension:![2,3].includes(v.length))fail(dimension?`Use ${dimension} coordenadas.`:'Use duas ou três coordenadas.');
 return v;
}
function direction(raw,dimension=null){
 const v=vector(raw,dimension);
 if(v.every(isZero))fail('A direção da reta não pode ser o vetor nulo.');
 return v;
}
function plane(raw){
 const coefficients=splitCoordinates(raw);
 if(coefficients.length!==4)fail('Informe a, b, c, d para o plano ax + by + cz + d = 0.');
 if(coefficients.slice(0,3).every(isZero))fail('O vetor normal do plano não pode ser nulo.');
 return {normal:coefficients.slice(0,3),d:coefficients[3]};
}
const vadd=(a,b)=>a.map((x,i)=>add(x,b[i]));
const vsub=(a,b)=>a.map((x,i)=>sub(x,b[i]));
const scale=(a,k)=>a.map(x=>mul(x,k));
const dot=(a,b)=>a.reduce((sum,x,i)=>add(sum,mul(x,b[i])),zero());
const norm2=a=>dot(a,a);
const sqrt=a=>a.exactText!==null?scalar(`sqrt(${a.expression})`):approximate(Math.sqrt(a.value));
const abs=a=>a.exactText!==null?scalar(`abs(${a.expression})`):approximate(Math.abs(a.value));
const cross=(a,b)=>a.length===2?[sub(mul(a[0],b[1]),mul(a[1],b[0]))]:[
 sub(mul(a[1],b[2]),mul(a[2],b[1])),sub(mul(a[2],b[0]),mul(a[0],b[2])),sub(mul(a[0],b[1]),mul(a[1],b[0]))];
const allZero=v=>v.every(isZero);
const exactVector=v=>v.every(x=>x.exactText!==null)?{exactText:'['+v.map(show).join(', ')+']',exactInput:v.map(x=>x.exactInput).join(', ')}:{exactText:null,exactInput:null};
const point=(v,name)=>({name,xyz:[...values(v),0].slice(0,3),xy:values(v).slice(0,2)});
const planeScene=(p,name='π')=>({name,normal:values(p.normal),point:values(scale(p.normal,div(neg(p.d),norm2(p.normal))))});
function lineScene(p,d,name='r'){
 return p.length===3?{lines3d:[{point:values(p),direction:values(d),name}]}:{lines:[{a:-d[1].value,b:d[0].value,c:d[1].value*p[0].value-d[0].value*p[1].value,name}]};
}
// Coordenada no formato de equation-forms.js.
const shown=a=>({text:show(a),expression:a.expression,exact:a.exactText!==null});
/** Coeficientes de cada equação geral: uma no plano, duas (dois planos) no espaço. */
function lineGenerals(p,d){
 if(p.length===2)return [[neg(d[1]),d[0],sub(mul(d[1],p[0]),mul(d[0],p[1]))]];
 const pivot=d.findIndex(x=>!isZero(x));
 return d.flatMap((_,j)=>{
  if(j===pivot)return [];
  const normal=d.map(()=>zero());normal[j]=d[pivot];normal[pivot]=neg(d[j]);
  return [[...normal,neg(dot(normal,p))]];
 });
}
function lineEquations(p,d,generals=lineGenerals(p,d)){
 const slope=p.length===2&&!isZero(d[0])?div(d[1],d[0]):null;
 return lineForms({point:p.map(shown),direction:d.map(shown),generals:generals.map(row=>row.map(shown)),...(slope?{slope:shown(slope),intercept:shown(sub(p[1],mul(slope,p[0])))}:{})});
}
const isExact=(...vectors)=>vectors.flat().every(x=>x.exactText!==null);
const withElements=(elements,...inputs)=>({exactElements:elements,approximateElements:!isExact(...inputs)});
const response=(value,note,steps,scene=null,view=null)=>({value,note,extra:{steps},scene,view});
const scalarResponse=(s,note,steps,scene=null,view=null)=>({...response(s.value,note,steps,scene,view),exactText:s.exactText,exactInput:s.exactInput});
const labels={parallel:'paralelas distintas',coincident:'coincidentes',intersecting:'concorrentes',skew:'reversas',tangent:'tangente',secant:'secante',disjoint:'exterior'};

export function lineFromEquation(rawEquation){
 const parsed=parseLineEquation(rawEquation);
 const p=parsed.point.map(x=>scalar(x.toExpression())),d=parsed.direction.map(x=>scalar(x.toExpression()));
 return {...response({point:values(p),direction:values(d)},`Ponto e vetor diretor obtidos da forma ${parsed.form}. Outros pontos da reta e múltiplos não nulos do diretor também a representam.`,parsed.steps,{...lineScene(p,d),points:[point(p,'P')]},p.length===3?'3d':'2d'),
  ...withElements({'Equação da reta':lineEquations(p,d),Ponto:tuple(p),'Vetor diretor':tuple(d)},p,d)};
}

export function intersectLinePlane(rawPoint,rawDirection,rawPlane){
 const p=vector(rawPoint,3),d=direction(rawDirection,3),planeValue=plane(rawPlane);
 const denominator=dot(planeValue.normal,d),numerator=add(dot(planeValue.normal,p),planeValue.d);
 const scene={...lineScene(p,d),planes:[planeScene(planeValue)],points:[point(p,'P')]};
 const steps=[`Substituímos X = ${tuple(p)} + t·${tuple(d)} em n·X + d = 0.`,`Obtemos (${show(numerator)}) + (${show(denominator)})t = 0.`];
 if(isZero(denominator)){
  const classification=isZero(numerator)?'infinite':'none';
  const note=classification==='infinite'?'A reta está contida no plano: infinitas interseções.':'A reta é paralela ao plano: nenhuma interseção.';
  return {...response(classification==='infinite'?'Infinitos pontos':'Sem interseção',note,[...steps,note],scene,'3d'),classification};
 }
 const t=div(neg(numerator),denominator),intersection=vadd(p,scale(d,t));scene.points.push(point(intersection,'Interseção'));
 return {...response(values(intersection),'Interseção única entre reta e plano.',[...steps,`t = ${show(t)}; X = ${tuple(intersection)}.`],scene,'3d'),...exactVector(intersection),classification:'unique',parameter:t.value};
}

export function distancePointPlane(rawPoint,rawPlane){
 const p=vector(rawPoint,3),q=plane(rawPlane),numerator=abs(add(dot(q.normal,p),q.d)),denominator=sqrt(norm2(q.normal)),distance=div(numerator,denominator);
 const foot=vsub(p,scale(q.normal,div(add(dot(q.normal,p),q.d),norm2(q.normal))));
 return scalarResponse(distance,'Distância perpendicular do ponto ao plano.',[`d(P, π) = |n·P + d| / ‖n‖.`,`d = (${show(numerator)}) / (${show(denominator)}) = ${show(distance)}.`],{points:[point(p,'P'),point(foot,'Projeção')],planes:[planeScene(q)]},'3d');
}

export function distancePointLine(rawPoint,rawLinePoint,rawDirection){
 const p=vector(rawPoint),q=vector(rawLinePoint,p.length),d=direction(rawDirection,p.length),offset=vsub(p,q);
 const t=div(dot(offset,d),norm2(d)),foot=vadd(q,scale(d,t)),distance=sqrt(norm2(vsub(p,foot)));
 return scalarResponse(distance,'Distância perpendicular do ponto à reta.',[`Projeção: t = ((P − A)·v)/(v·v) = ${show(t)}.`,`H = A + tv = ${tuple(foot)}.`,`d(P, r) = ‖P − H‖ = ${show(distance)}.`],{...lineScene(q,d),points:[point(p,'P'),point(foot,'Projeção')]},p.length===3?'3d':'2d');
}

export function angleLines(rawDirection1,rawDirection2){
 const a=direction(rawDirection1),b=direction(rawDirection2,a.length),product=dot(a,b),denominator=sqrt(mul(norm2(a),norm2(b)));
 const cosine=Math.max(-1,Math.min(1,div(product,denominator).value));
 const vectorAngleDegrees=Math.acos(cosine)*180/Math.PI,angle=Math.acos(Math.abs(cosine))*180/Math.PI;
 const result=response(angle,'Menor ângulo entre as retas, em graus (0° a 90°).',[`cos θ = |u·v|/(‖u‖‖v‖) = |${show(product)}|/(${show(denominator)}).`,`Ângulo entre retas: ${fmt(angle)}°. Entre os vetores orientados: ${fmt(vectorAngleDegrees)}°.`]);
 return {...result,vectorAngleDegrees,extra:{...result.extra,vectorAngleDegrees}};
}

function lineRelation(rawPoint1,rawDir1,rawPoint2,rawDir2){
 const p=vector(rawPoint1),u=direction(rawDir1,p.length),q=vector(rawPoint2,p.length),v=direction(rawDir2,p.length),delta=vsub(q,p);
 const scene=p.length===3?{lines3d:[...lineScene(p,u,'r').lines3d,...lineScene(q,v,'s').lines3d]}:{lines:[...lineScene(p,u,'r').lines,...lineScene(q,v,'s').lines]};
 const steps=[`r: X = ${tuple(p)} + t·${tuple(u)}.`,`s: X = ${tuple(q)} + s·${tuple(v)}.`];
 let classification,intersection=null;
 if(allZero(cross(u,v)))classification=allZero(cross(delta,u))?'coincident':'parallel';
 else{
  let i,j,det;
  outer:for(i=0;i<p.length;i++)for(j=i+1;j<p.length;j++){
   det=sub(mul(u[i],v[j]),mul(u[j],v[i]));if(!isZero(det))break outer;
  }
  const t=div(sub(mul(delta[i],v[j]),mul(delta[j],v[i])),det);
  const s=div(sub(mul(delta[i],u[j]),mul(delta[j],u[i])),det);
  const left=vadd(p,scale(u,t)),right=vadd(q,scale(v,s));
  const residual=vsub(left,right),magnitude=Math.max(1,...values(left).map(Math.abs),...values(right).map(Math.abs));
  const agrees=residual.every(x=>x.exactText!==null?isZero(x):Math.abs(x.value)<=1e-10*magnitude);
  classification=agrees?'intersecting':'skew';
  steps.push(`Resolvendo duas coordenadas: t = ${show(t)} e s = ${show(s)}; verificamos todas as coordenadas.`);
  if(classification==='intersecting'){intersection=left;scene.points=[point(left,'Interseção')];steps.push(`Interseção = ${tuple(left)}.`);}
 }
 const note=`As retas são ${labels[classification]}.`;
 return {result:{...response({classification,...(intersection?{point:values(intersection)}:{})},note,[...steps,note],scene,p.length===3?'3d':'2d'),classification,...(intersection?{exactPoint:exactVector(intersection).exactText}:{})},intersection};
}

export function relateLines(...args){return lineRelation(...args).result;}

/** Análise autônoma das duas equações, com expressão opcional no ponto comum. */
export function analyzeLinePair(rawR,rawS,rawExpression=''){
 const parse=source=>parseLineEquation(String(source??'').replace(/λ|(?<![A-Za-z_])lambda(?![A-Za-z_0-9])/g,'t'));
 const R=parse(rawR),S=parse(rawS),dimension=R.point.length;
 if(S.point.length!==dimension)fail('As duas retas devem ter a mesma dimensão: ambas 2D ou ambas 3D.');
 const serialize=values=>values.map(x=>x.toExpression()).join(',');
 const p=serialize(R.point),u=serialize(R.direction),q=serialize(S.point),v=serialize(S.direction);
 const expression=String(rawExpression??'').trim(),names=['x','y','z'].slice(0,dimension);
 const polynomial=expression?parsePolynomial(expression,names,4):null;
 const {result:relation,intersection}=lineRelation(p,u,q,v),angle=angleLines(u,v);
 const product=dot(vector(u),vector(v)),orthogonal=isZero(product),perpendicular=orthogonal&&relation.classification==='intersecting';
 const result={classification:relation.classification,anguloEntreRetas:angle.value,produtoEscalar:show(product),diretoresOrtogonais:orthogonal?'Sim':'Não',retasPerpendiculares:perpendicular?'Sim':'Não'};
 const steps=[...R.steps.map(step=>`r: ${step}`),...S.steps.map(step=>`s: ${step}`),...relation.extra.steps,...angle.extra.steps,
  `u·v = ${show(product)}. ${orthogonal?'Os vetores diretores são ortogonais.':'Os vetores diretores não são ortogonais.'}`,
  perpendicular?'As retas têm ponto comum e diretores ortogonais: são perpendiculares.':orthogonal?'Embora os diretores sejam ortogonais, as retas não têm ponto comum; não são perpendiculares.':'As retas não são perpendiculares.'];
 let expressionResult;
 if(relation.classification==='intersecting'){
  result.point=tuple(intersection)+(intersection.some(x=>x.exactText===null)?' (aproximado)':'');
  if(polynomial){
   let evaluated=zero();
   for(const [key,coefficient] of polynomial){
    let term=scalar(coefficient.toExpression());
    key.split(',').forEach((power,i)=>{for(let k=0;k<Number(power);k++)term=mul(term,intersection[i]);});
    evaluated=add(evaluated,term);
   }
   result.valorDaExpressao=show(evaluated)+(evaluated.exactText===null?' (aproximado)':'');
   expressionResult={value:evaluated.value,exactText:evaluated.exactText,exactInput:evaluated.exactInput};
   steps.push(`No ponto P = ${tuple(intersection)}, substituímos ${names.map((name,i)=>`${name} = ${show(intersection[i])}`).join(', ')} em ${expression}.`,`Valor da expressão: ${show(evaluated)}${evaluated.exactText!==null?' (exato)':' (aproximado)'}.`);
  }
 }else if(polynomial){
  result.valorDaExpressao='Não avaliada: as retas não têm interseção única.';
  steps.push(result.valorDaExpressao);
 }
 return {...relation,value:result,metadata:'Cálculo local · frações preservadas quando suportadas · ângulos aproximados',note:'Ângulo entre retas em graus, calculado numericamente. A perpendicularidade exige diretores ortogonais e um ponto comum.',...(expressionResult?{expressionResult}:{}),extra:{steps,vectorAngleDegrees:angle.vectorAngleDegrees}};
}

export function relatePlanes(rawPlane1,rawPlane2){
 const a=plane(rawPlane1),b=plane(rawPlane2),d=cross(a.normal,b.normal),scene={planes:[planeScene(a,'π₁'),planeScene(b,'π₂')]};
 let classification,p;
 if(allZero(d)){
  const i=a.normal.findIndex(x=>!isZero(x));
  classification=isZero(sub(mul(a.d,b.normal[i]),mul(b.d,a.normal[i])))?'coincident':'parallel';
 }else{
  classification='intersecting';
  // A point on the intersection: [(-d1)n2 + d2 n1] × (n1 × n2) / ‖n1 × n2‖².
  p=scale(cross(vsub(scale(a.normal,b.d),scale(b.normal,a.d)),d),div(scalar('1'),norm2(d)));
  scene.lines3d=[{point:values(p),direction:values(d),name:'Interseção'}];scene.points=[point(p,'P')];
 }
 const note=classification==='intersecting'?'Os planos se interceptam em uma reta.':`Os planos são ${labels[classification]}.`;
 return {...response({classification,...(p?{point:values(p),direction:values(d)}:{})},note,[`n₁ × n₂ = ${tuple(d)}.`,note,...(p?[`Reta: X = ${tuple(p)} + t·${tuple(d)}.`]:[])],scene,'3d'),classification};
}

export function lineThroughPoints(rawPoint1,rawPoint2){
 const p=vector(rawPoint1),q=vector(rawPoint2,p.length),d=vsub(q,p);
 if(allZero(d))fail('Os pontos precisam ser distintos.');
 const generals=lineGenerals(p,d),forms=lineEquations(p,d,generals),join=lines=>lines.join('; ');
 return {...response({point:values(p),direction:values(d),general:p.length===2?values(generals[0]):generals.map(values)},'Reta determinada por dois pontos distintos.',[`v = B − A = ${tuple(d)}.`,`Paramétrica: ${join(forms.Paramétrica)}.`,...(forms.Simétrica?[`Simétrica: ${join(forms.Simétrica)}.`]:[]),`Geral: ${join(forms.Geral)}.`],{...lineScene(p,d),points:[point(p,'A'),point(q,'B')]},p.length===3?'3d':'2d'),
  ...withElements({'Equação da reta':forms,Ponto:tuple(p),'Vetor diretor':tuple(d)},p,d)};
}

/** Formas exatas da reta por dois pontos, para os modos que já têm o cálculo decimal. */
export function lineElements(rawA,rawB){const {exactElements,approximateElements}=lineThroughPoints(rawA,rawB);return {exactElements,approximateElements};}

export function planeElements(rawA,rawB,rawC){
 const [a,b,c]=[rawA,rawB,rawC].map(raw=>vector(raw,3)),u=vsub(b,a),v=vsub(c,a),n=cross(u,v);
 if(allZero(n))fail('Pontos colineares: não determinam um plano único.');
 const d=neg(dot(n,a)),coefficients=[...n,d],intercepts=coefficients.some(isZero)?null:n.map(x=>shown(div(neg(d),x)));
 return withElements({'Equação do plano':planeForms({point:a.map(shown),directions:[u.map(shown),v.map(shown)],coefficients:coefficients.map(shown),intercepts}),'Vetor normal':tuple(n)},a,b,c);
}

export function circleElements(rawA,rawB,rawC){
 const [a,b,c]=[rawA,rawB,rawC].map(raw=>vector(raw,2)),u=vsub(b,a),v=vsub(c,a),two=scalar('2');
 const determinant=mul(two,cross(u,v)[0]);if(isZero(determinant))fail('Pontos colineares: circunferência indefinida.');
 // Centro em relação a A: u·X = |u|²/2 e v·X = |v|²/2.
 const p=norm2(u),q=norm2(v),offset=[div(sub(mul(p,v[1]),mul(q,u[1])),determinant),div(sub(mul(q,u[0]),mul(p,v[0])),determinant)];
 const center=vadd(a,offset),radiusSquared=norm2(offset),one=scalar('1');
 const coefficients=[one,one,...center.map(x=>neg(mul(two,x))),sub(norm2(center),radiusSquared)];
 return withElements({'Equação da circunferência':circleForms({center:center.map(shown),radiusSquared:shown(radiusSquared),coefficients:coefficients.map(shown)}),Centro:tuple(center),Raio:show(sqrt(radiusSquared))},a,b,c);
}

export function relateLineCircle(rawCenter,rawRadius,rawLine){
 const center=vector(rawCenter,2),radius=scalar(rawRadius),line=splitCoordinates(rawLine);
 if(radius.value<0)fail('O raio não pode ser negativo.');
 if(line.length!==3)fail('Informe a, b, c para a reta ax + by + c = 0.');
 const n=line.slice(0,2);if(allZero(n))fail('A normal da reta não pode ser nula.');
 const residual=add(dot(n,center),line[2]),n2=norm2(n),foot=vsub(center,scale(n,div(residual,n2)));
 const h2=sub(mul(radius,radius),div(mul(residual,residual),n2));
 const classification=isZero(h2)?'tangent':h2.value>0?'secant':'disjoint';
 const points=[];
 if(classification==='tangent')points.push(foot);
 if(classification==='secant'){
  const offset=scale([neg(n[1]),n[0]],sqrt(div(h2,n2)));
  points.push(vadd(foot,offset),vsub(foot,offset));
 }
 const note=`A reta é ${labels[classification]} à circunferência.`;
 return {...response({classification,points:points.map(values)},note,[`Projeção do centro na reta: H = ${tuple(foot)}.`,`r² − d(C,r)² = ${show(h2)}.`,note,...points.map(p=>`Interseção: ${tuple(p)}.`)],{circles:[{center:values(center),radius:radius.value}],lines:[{a:line[0].value,b:line[1].value,c:line[2].value}],points:points.map((p,i)=>point(p,`P${i+1}`))},'2d'),classification};
}

/*
 * Reta por A e B com incógnitas: um vetor diretor com componentes desconhecidas, como (a, −2, b),
 * e um ponto da reta com coordenadas desconhecidas, como (4, t, p). Cada componente é um número
 * (expressão) ou uma única letra. A expressão opcional usa as letras encontradas, como a + b + t + p.
 */
function pattern(raw,dimension,label){
 const source=String(raw??'').trim().replace(/^\[|^\(/,'').replace(/\]$|\)$/,'');
 const parts=[];let start=0,depth=0;
 for(let i=0;i<source.length;i++){
  if(source[i]==='(')depth++;else if(source[i]===')')depth--;
  else if(source[i]===','&&depth===0){parts.push(source.slice(start,i));start=i+1;}
 }
 parts.push(source.slice(start));
 if(parts.length!==dimension||parts.some(x=>!x.trim()))fail(`${label}: informe ${dimension} componentes, separadas por vírgulas.`);
 return parts.map(x=>x.trim()).map(x=>/^[A-Za-z]$/.test(x)?{unknown:x}:{known:scalar(x)});
}
export function lineWithUnknowns(rawPoint1,rawPoint2,rawDirection,rawPoint,rawExpression){
 const A=vector(rawPoint1),B=vector(rawPoint2,A.length),d=vsub(B,A),n=A.length,axes=['x','y','z'].slice(0,n);
 if(allZero(d))fail('Os pontos precisam ser distintos.');
 const hasDirection=String(rawDirection??'').trim(),hasPoint=String(rawPoint??'').trim();
 if(!hasDirection&&!hasPoint)fail('Informe o vetor diretor ou o ponto da reta com incógnitas.');
 const found=new Map(),steps=[`B − A = ${tuple(d)}.`];
 const assign=(letter,value)=>{
  const previous=found.get(letter);
  if(previous&&!isZero(sub(previous,value)))fail(`A letra ${letter} recebeu dois valores diferentes: ${show(previous)} e ${show(value)}.`);
  found.set(letter,value);
 };
 const known=(items,i)=>items[i].known&&!isZero(d[i]);
 const value={};
 if(hasDirection){
  const items=pattern(rawDirection,n,'Vetor diretor'),i=items.findIndex((_,j)=>known(items,j));
  if(i<0)fail('No vetor diretor, informe pelo menos uma componente numérica numa coordenada em que B − A não é zero.');
  const lambda=div(items[i].known,d[i]);
  if(isZero(lambda))fail('O vetor diretor não pode ser nulo.');
  const fitted=scale(d,lambda);
  steps.push(`Todo vetor diretor é múltiplo de B − A: d = λ·${tuple(d)}. Pela componente ${axes[i]}: λ = ${show(items[i].known)} / (${show(d[i])}) = ${show(lambda)}.`);
  items.forEach((item,j)=>{
   if(item.known&&!isZero(sub(item.known,fitted[j])))fail(`O vetor diretor informado não é paralelo a B − A: com λ = ${show(lambda)}, a componente ${axes[j]} seria ${show(fitted[j])}, não ${show(item.known)}.`);
   if(item.unknown)assign(item.unknown,fitted[j]);
  });
  steps.push(`d = ${tuple(fitted)}${items.some(item=>item.unknown)?`, logo ${items.filter(item=>item.unknown).map(item=>`${item.unknown} = ${show(found.get(item.unknown))}`).join(', ')}`:''}.`);
  value.direction=values(fitted);
 }
 let P=null;
 if(hasPoint){
  const items=pattern(rawPoint,n,'Ponto da reta'),i=items.findIndex((_,j)=>known(items,j));
  if(i<0)fail('No ponto da reta, informe pelo menos uma coordenada numérica numa coordenada em que B − A não é zero.');
  const s=div(sub(items[i].known,A[i]),d[i]);P=vadd(A,scale(d,s));
  steps.push(`Pontos da reta: P = A + s·(B − A). Pela coordenada ${axes[i]}: ${show(A[i])} + s·(${show(d[i])}) = ${show(items[i].known)}, então s = ${show(s)}.`);
  items.forEach((item,j)=>{
   if(item.known&&!isZero(sub(item.known,P[j])))fail(`Esse ponto não está na reta: com s = ${show(s)}, a coordenada ${axes[j]} seria ${show(P[j])}, não ${show(item.known)}.`);
   if(item.unknown)assign(item.unknown,P[j]);
  });
  steps.push(`P = ${tuple(P)}${items.some(item=>item.unknown)?`, logo ${items.filter(item=>item.unknown).map(item=>`${item.unknown} = ${show(found.get(item.unknown))}`).join(', ')}`:''}.`);
  value.point=values(P);
 }
 value.assignments=Object.fromEntries([...found].map(([letter,x])=>[letter,show(x)]));
 const expression=String(rawExpression??'').trim();
 if(expression){
  const substituted=expression.replace(/[A-Za-z]+/g,word=>{
   if(['sqrt','abs','sin','cos','tan','ln','log','exp','pi'].includes(word))return word;
   return [...word].map(letter=>{if(!found.has(letter))fail(`A expressão usa ${letter}, que não foi determinado.`);return `(${found.get(letter).expression})`;}).join('*');
  });
  const result=scalar(substituted);
  steps.push(`${expression} = ${show(result)}.`);
  value.valorDaExpressao=show(result);
 }
 const marks=[point(A,'A'),point(B,'B'),...(P?[point(P,'P')]:[])];
 return response(value,'Vetores diretores da reta são múltiplos de B − A; seus pontos são A + s·(B − A).',steps,{...lineScene(A,d),points:marks},n===3?'3d':'2d');
}
