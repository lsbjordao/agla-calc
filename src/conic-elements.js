/** Equação da cônica a partir dos elementos dados (centro, focos, vértices, diretriz…), com contas exatas. */
import {Exact} from './exact.js';
import {GaalError} from './math.js';
import {equationPolynomial,parsePolynomial} from './polynomial.js';
import {generalForm} from './equation-forms.js';
import {lineElements} from './spatial.js';

const fail=message=>{throw new GaalError(message);};
const int=n=>Exact.rational(BigInt(n)),ZERO=int(0),ONE=int(1),TWO=int(2),FOUR=int(4);

/** Para cada conjunto de dados: rótulo, campos e um exemplo coerente. */
export const CONIC_DATA={
 hyperbolaCenterFocusVertex:{label:'Hipérbole: centro, foco e vértice',example:{elCenter:'1, 3',elFocus:'6, 3',elVertex:'4, 3'}},
 hyperbolaFociVertex:{label:'Hipérbole: dois focos e um vértice',example:{elFocus:'0, 5',elFocus2:'0, -5',elVertex:'0, 3'}},
 hyperbolaFociPoint:{label:'Hipérbole: dois focos e um ponto',example:{elFocus:'5, 0',elFocus2:'-5, 0',elPoint:'5, 16/3'}},
 hyperbolaCenterAxes:{label:'Hipérbole: centro e semieixos',example:{elCenter:'0, 0',elA:'3',elB:'4',elAxis:'vertical'}},
 hyperbolaAsymptotes:{label:'Hipérbole: assíntotas e eixo real',example:{elAsymptote:'y = 3/4*x + 1',elAsymptote2:'y = -3/4*x + 7',elLength:'6',elAxis:'vertical'}},
 ellipseCenterFocusVertex:{label:'Elipse: centro, foco e vértice',example:{elCenter:'2, -1',elFocus:'5, -1',elVertex:'7, -1'}},
 ellipseFociVertex:{label:'Elipse: dois focos e um vértice',example:{elFocus:'-3, 0',elFocus2:'3, 0',elVertex:'5, 0'}},
 ellipseFociPoint:{label:'Elipse: dois focos e um ponto',example:{elFocus:'0, 3',elFocus2:'0, -3',elPoint:'4, 0'}},
 ellipseCenterAxes:{label:'Elipse: centro e semieixos',example:{elCenter:'1, -2',elA:'5',elB:'3',elAxis:'horizontal'}},
 parabolaFocusDirectrix:{label:'Parábola: foco e diretriz',example:{elFocus:'-3, 0',elDirectrix:'x = 5'}},
 parabolaVertexFocus:{label:'Parábola: vértice e foco',example:{elVertex:'2, 3',elFocus:'2, 5'}},
 parabolaVertexDirectrix:{label:'Parábola: vértice e diretriz',example:{elVertex:'0, 0',elDirectrix:'x = 4'}},
 circleCenterRadius:{label:'Circunferência: centro e raio',example:{elCenter:'4, -2',elRadius:'7'}},
 circleCenterPoint:{label:'Circunferência: centro e um ponto',example:{elCenter:'1, 2',elPoint:'4, 6'}},
 circleCenterTangent:{label:'Circunferência: centro e reta tangente',example:{elCenter:'4, -3',elTangent:'x = 0'}},
 circleDiameter:{label:'Circunferência: extremos do diâmetro',example:{elPoint:'-1, 2',elPoint2:'5, 10'}},
 circlePoints:{label:'Circunferência: três pontos',example:{elPoint:'1, 0',elPoint2:'0, 1',elPoint3:'-1, 0'}},
};
export const CONIC_DATA_FIELDS=['conicData','elCenter','elFocus','elFocus2','elVertex','elPoint','elPoint2','elPoint3','elRadius','elA','elB','elDirectrix','elTangent','elAsymptote','elAsymptote2','elLength','elAxis','elAxisVector'];
export function conicDataKeys(raw){
 const data=Object.hasOwn(CONIC_DATA,raw.conicData)?CONIC_DATA[raw.conicData]:null;if(!data)return ['conicData'];
 const keys=['conicData',...Object.keys(data.example)];
 return keys.includes('elAxis')&&raw.elAxis==='oblique'?[...keys,'elAxisVector']:keys;
}

function constant(raw,name){
 const text=String(raw??'').trim();if(!text)fail(`Preencha o campo ${name}.`);
 return parsePolynomial(text,[],0).get('')??ZERO;
}
function point(raw,name){
 const text=String(raw??'').trim();if(!text)fail(`Preencha o campo ${name}.`);
 let source=text,depth=0;const parts=[];let start=0;
 for(let i=0;i<text.length;i++){depth+=text[i]==='('?1:text[i]===')'?-1:0;if(depth===0&&i<text.length-1)break;if(i===text.length-1&&text[0]==='('&&depth===0)source=text.slice(1,-1);}
 depth=0;
 for(let i=0;i<source.length;i++){depth+=source[i]==='('?1:source[i]===')'?-1:0;if(source[i]===','&&depth===0){parts.push(source.slice(start,i));start=i+1;}}
 parts.push(source.slice(start));
 if(parts.length!==2||parts.some(part=>!part.trim()))fail(`${name}: informe duas coordenadas separadas por vírgula, como 1, 3.`);
 return parts.map(part=>constant(part,name));
}
function line(raw,name){
 const text=String(raw??'').trim();if(!text)fail(`Preencha o campo ${name}.`);
 if(!text.includes('='))fail(`${name}: informe a equação da reta, como x = 5 ou x - 4y + 1 = 0.`);
 const poly=equationPolynomial(text,['x','y'],1),row=['1,0','0,1','0,0'].map(key=>poly.get(key)??ZERO);
 if(row[0].isZero()&&row[1].isZero())fail(`${name}: a equação não representa uma reta.`);
 return row;
}
const add=(p,q)=>p.map((x,i)=>x.add(q[i])),sub=(p,q)=>p.map((x,i)=>x.sub(q[i])),scale=(p,k)=>p.map(x=>x.mul(k));
const dot=(p,q)=>p[0].mul(q[0]).add(p[1].mul(q[1])),cross=(p,q)=>p[0].mul(q[1]).sub(p[1].mul(q[0])),norm2=p=>dot(p,p);
const middle=(p,q)=>scale(add(p,q),ONE.div(TWO)),same=(p,q)=>p.every((x,i)=>x.sub(q[i]).isZero());
const at=([a,b,c],p)=>a.mul(p[0]).add(b.mul(p[1])).add(c);
const show=p=>`(${p.join(', ')})`;
/** Raiz exata de um racional, ou null. */
function root(value){const r=value.rational();if(!r||r.n<0n)return null;try{return Exact.sqrt(value);}catch{return null;}}
const rootText=value=>root(value)?.toString()??`√(${value})`;
const measure=(name,square)=>`${name} = ${rootText(square)}`;
/** (ax + by + c)² como coeficientes de x², xy, y², x, y, 1. */
const square=([a,b,c])=>[a.mul(a),TWO.mul(a).mul(b),b.mul(b),TWO.mul(a).mul(c),TWO.mul(b).mul(c),c.mul(c)];
const combine=(p,k,q,m)=>p.map((x,i)=>x.mul(k).add(q[i].mul(m)));

function circle(center,r2,steps){
 const [h,k]=center;
 steps.push(`Centro C = ${show(center)} e raio r = ${rootText(r2)}, com r² = ${r2}.`,'A circunferência é o conjunto dos pontos com (x − h)² + (y − k)² = r².');
 return {coefficients:[ONE,ZERO,ONE,TWO.mul(h).neg(),TWO.mul(k).neg(),norm2(center).sub(r2)]};
}
function parabola(focus,directrix,vertex,steps){
 const residual=at(directrix,focus);if(residual.isZero())fail('O foco está sobre a diretriz: os dados não formam uma parábola.');
 const [a,b,c]=directrix,n2=a.mul(a).add(b.mul(b)),directrixText=generalForm(directrix.map(x=>x.toExpression()),['x','y','']);
 const v=vertex??sub(focus,scale([a,b],residual.div(TWO.mul(n2))));
 steps.push(`Foco F = ${show(focus)} e diretriz ${directrixText}.`,`O vértice é o ponto médio entre o foco e a diretriz: V = ${show(v)}.`,'Todo ponto P da parábola está à mesma distância do foco e da diretriz: d(P, F)² = d(P, r)².');
 const distance=[ONE,ZERO,ONE,TWO.mul(focus[0]).neg(),TWO.mul(focus[1]).neg(),norm2(focus)];
 return {coefficients:combine(distance,n2,square(directrix),int(-1)),elements:{Vértice:show(v),Foco:show(focus),Diretriz:directrixText,Excentricidade:'1'}};
}
/** Elipse ou hipérbole de centro C, eixo na direção u e semieixos ao quadrado a² e b². */
function central(kind,center,u,a2,b2,steps){
 const n=norm2(u),v=[u[1].neg(),u[0]],along=[...u,dot(u,center).neg()],across=[...v,dot(v,center).neg()],sign=kind==='ellipse'?1:-1;
 const c2=kind==='ellipse'?a2.sub(b2):a2.add(b2),coefficients=combine(square(along),b2,square(across),a2.mul(int(sign)));
 coefficients[5]=coefficients[5].sub(n.mul(a2).mul(b2));
 steps.push(kind==='ellipse'?'Na elipse, (distância ao longo do eixo maior)²/a² + (distância ao longo do eixo menor)²/b² = 1.':'Na hipérbole, (distância ao longo do eixo real)²/a² − (distância ao longo do eixo imaginário)²/b² = 1.');
 const ends=square=>{const k=root(square.div(n));return k&&[-1,1].map(s=>show(add(center,scale(u,k.mul(int(s))))));};
 const elements={Centro:show(center)},put=(name,value)=>{if(value)elements[name]=value;};
 put('Vértices',ends(a2));put('Focos',ends(c2));
 const slope=root(b2.div(a2));
 if(kind==='hyperbola'&&slope){
  const lines=[-1,1].map(s=>add(u,scale(v,slope.mul(int(s))))).map(d=>lineElements(center.map(x=>x.toExpression()).join(','),add(center,d).map(x=>x.toExpression()).join(',')).exactElements['Equação da reta']);
  const forms=Object.fromEntries(['Ponto-inclinação','Reduzida','Geral'].filter(name=>lines.every(line=>line[name])).map(name=>[name,lines.map(line=>line[name][0])]));
  elements.Assíntotas=forms;
 }
 put(kind==='ellipse'?'Semieixo maior':'Semieixo real',root(a2)?.toString());put(kind==='ellipse'?'Semieixo menor':'Semieixo imaginário',root(b2)?.toString());
 put('Semidistância focal',root(c2)?.toString());put('Excentricidade',root(c2.div(a2))?.toString());
 return {coefficients,elements};
}
function describeAxis(u,kind,steps){
 const name=kind==='ellipse'?'maior':'real';
 steps.push(u[1].isZero()?`O eixo ${name} é horizontal.`:u[0].isZero()?`O eixo ${name} é vertical.`:`O eixo ${name} é inclinado, na direção ${show(u)}: a equação terá termo xy.`);
}
/** Confere a² e c² e completa b². */
function fromFocal(kind,center,u,a2,c2,steps){
 describeAxis(u,kind,steps);
 steps.push(`a é a distância do centro ao vértice: a² = ${a2}, ${measure('a',a2)}.`,`c é a distância do centro ao foco: c² = ${c2}, ${measure('c',c2)}.`);
 const difference=kind==='ellipse'?a2.sub(c2):c2.sub(a2);
 if(difference.sign()<=0)fail(kind==='ellipse'?'Numa elipse, o vértice do eixo maior fica mais longe do centro que o foco (a > c). Confira os dados ou escolha hipérbole.':'Numa hipérbole, o foco fica mais longe do centro que o vértice (c > a). Confira os dados ou escolha elipse.');
 steps.push(kind==='ellipse'?`b² = a² − c² = ${a2} − ${c2} = ${difference}.`:`b² = c² − a² = ${c2} − ${a2} = ${difference}.`);
 return central(kind,center,u,a2,difference,steps);
}
function axisDirection(raw){
 if(raw.elAxis==='horizontal')return [ONE,ZERO];
 if(raw.elAxis==='vertical')return [ZERO,ONE];
 if(raw.elAxis!=='oblique')fail('Escolha a direção do eixo.');
 const u=point(raw.elAxisVector,'Vetor do eixo');if(norm2(u).isZero())fail('O vetor do eixo não pode ser nulo.');
 return u;
}
const positive=(value,name)=>{if(value.sign()<=0)fail(`${name}: informe uma medida positiva.`);return value;};

const builders={
 CenterFocusVertex(kind,raw,steps){
  const center=point(raw.elCenter,'Centro'),focus=point(raw.elFocus,'Foco'),vertex=point(raw.elVertex,'Vértice'),u=sub(vertex,center),w=sub(focus,center);
  if(norm2(u).isZero())fail('O vértice não pode coincidir com o centro.');
  if(norm2(w).isZero())fail('O foco não pode coincidir com o centro.');
  if(!cross(u,w).isZero())fail('Centro, foco e vértice precisam estar na mesma reta, que é o eixo da cônica.');
  steps.push(`Centro C = ${show(center)}, foco F = ${show(focus)} e vértice V = ${show(vertex)} estão no mesmo eixo.`);
  return fromFocal(kind,center,u,norm2(u),norm2(w),steps);
 },
 FociVertex(kind,raw,steps){
  const f1=point(raw.elFocus,'Foco'),f2=point(raw.elFocus2,'Outro foco'),vertex=point(raw.elVertex,'Vértice');
  if(same(f1,f2))fail('Os dois focos precisam ser diferentes.');
  const center=middle(f1,f2),w=sub(f1,center),u=sub(vertex,center);
  if(norm2(u).isZero())fail('O vértice não pode coincidir com o centro.');
  if(!cross(u,w).isZero())fail('O vértice precisa estar na reta dos focos.');
  steps.push(`O centro é o ponto médio dos focos: C = ${show(center)}.`);
  return fromFocal(kind,center,w,norm2(u),norm2(w),steps);
 },
 FociPoint(kind,raw,steps){
  const f1=point(raw.elFocus,'Foco'),f2=point(raw.elFocus2,'Outro foco'),p=point(raw.elPoint,'Ponto A');
  if(same(f1,f2))fail('Os dois focos precisam ser diferentes.');
  const center=middle(f1,f2),w=sub(f1,center),c2=norm2(w),d1=norm2(sub(p,f1)),d2=norm2(sub(p,f2)),product=root(d1.mul(d2));
  if(!product)fail('As distâncias do ponto aos focos não permitem uma equação exata aqui. Use centro, foco e vértice.');
  const a2=d1.add(d2).add(product.mul(kind==='ellipse'?TWO:TWO.neg())).div(FOUR);
  steps.push(`O centro é o ponto médio dos focos: C = ${show(center)}.`,kind==='ellipse'?`A soma das distâncias do ponto aos focos é 2a: ${rootText(d1)} + ${rootText(d2)}.`:`A diferença das distâncias do ponto aos focos é 2a: |${rootText(d1)} − ${rootText(d2)}|.`);
  if(a2.isZero())fail('O ponto está à mesma distância dos dois focos: os dados não formam uma hipérbole.');
  if(a2.sub(c2).isZero())fail('O ponto está na reta dos focos, em posição que não forma a cônica.');
  return fromFocal(kind,center,w,a2,c2,steps);
 },
 CenterAxes(kind,raw,steps){
  const center=point(raw.elCenter,'Centro'),a=positive(constant(raw.elA,'Semieixo a'),'Semieixo a'),b=positive(constant(raw.elB,'Semieixo b'),'Semieixo b'),u=axisDirection(raw);
  if(kind==='ellipse'&&a.sub(b).sign()<=0)fail(a.sub(b).isZero()?'Com a = b a curva é uma circunferência. Escolha circunferência: centro e raio.':'Na elipse, a é o semieixo maior: informe a > b e ajuste a direção do eixo.');
  const a2=a.mul(a),b2=b.mul(b),c2=kind==='ellipse'?a2.sub(b2):a2.add(b2);
  steps.push(`Centro C = ${show(center)}, a = ${a} e b = ${b}.`);describeAxis(u,kind,steps);
  steps.push(kind==='ellipse'?`c² = a² − b² = ${a2} − ${b2} = ${c2}.`:`c² = a² + b² = ${a2} + ${b2} = ${c2}.`);
  return central(kind,center,u,a2,b2,steps);
 },
 Asymptotes(kind,raw,steps){
  const l1=line(raw.elAsymptote,'Assíntota'),l2=line(raw.elAsymptote2,'Outra assíntota'),length=positive(constant(raw.elLength,'Comprimento do eixo real'),'Comprimento do eixo real'),u=axisDirection(raw);
  const determinant=cross(l1,l2);if(determinant.isZero())fail('As assíntotas precisam se cruzar em um ponto: estas são paralelas.');
  const center=[l1[1].mul(l2[2]).sub(l2[1].mul(l1[2])).div(determinant),l2[0].mul(l1[2]).sub(l1[0].mul(l2[2])).div(determinant)];
  const n1=l1.slice(0,2),n2=l2.slice(0,2),v=[u[1].neg(),u[0]],ratio=n=>[dot(n,u),dot(n,v)],[p1,q1]=ratio(n1),[p2,q2]=ratio(n2);
  // As duas retas precisam ser simétricas em relação ao eixo escolhido.
  if(!p1.mul(q2).add(p2.mul(q1)).isZero())fail('O eixo escolhido não divide ao meio o ângulo entre as assíntotas. Confira a direção do eixo real.');
  const a=length.div(TWO),a2=a.mul(a),b2=a2.mul(p1.mul(p1)).div(q1.mul(q1));
  steps.push(`O centro é o cruzamento das assíntotas: C = ${show(center)}.`);describeAxis(u,kind,steps);
  steps.push(`O eixo real mede 2a = ${length}, então a = ${a} e a² = ${a2}.`,`A inclinação das assíntotas em relação ao eixo real é b/a, então b² = ${b2}.`,`c² = a² + b² = ${a2} + ${b2} = ${a2.add(b2)}.`);
  return central(kind,center,u,a2,b2,steps);
 },
 FocusDirectrix(kind,raw,steps){return parabola(point(raw.elFocus,'Foco'),line(raw.elDirectrix,'Diretriz'),null,steps);},
 VertexFocus(kind,raw,steps){
  const vertex=point(raw.elVertex,'Vértice'),focus=point(raw.elFocus,'Foco'),w=sub(focus,vertex);
  if(norm2(w).isZero())fail('O foco não pode coincidir com o vértice.');
  steps.push(`Do vértice ao foco: F − V = ${show(w)}. A diretriz é perpendicular a esse vetor e fica à mesma distância, do outro lado do vértice.`);
  return parabola(focus,[...w,norm2(w).sub(dot(w,vertex))],vertex,steps);
 },
 VertexDirectrix(kind,raw,steps){
  const vertex=point(raw.elVertex,'Vértice'),directrix=line(raw.elDirectrix,'Diretriz'),residual=at(directrix,vertex),n=directrix.slice(0,2);
  if(residual.isZero())fail('O vértice está sobre a diretriz: os dados não formam uma parábola.');
  const focus=add(vertex,scale(n,residual.div(norm2(n))));
  steps.push(`O foco fica à mesma distância do vértice que a diretriz, do outro lado: F = ${show(focus)}.`);
  return parabola(focus,directrix,vertex,steps);
 },
 CenterRadius(kind,raw,steps){const r=positive(constant(raw.elRadius,'Raio'),'Raio');return circle(point(raw.elCenter,'Centro'),r.mul(r),steps);},
 CenterPoint(kind,raw,steps){
  const center=point(raw.elCenter,'Centro'),p=point(raw.elPoint,'Ponto A'),r2=norm2(sub(p,center));if(r2.isZero())fail('O ponto não pode coincidir com o centro.');
  steps.push(`O raio é a distância do centro ao ponto: r² = ${r2}.`);return circle(center,r2,steps);
 },
 CenterTangent(kind,raw,steps){
  const center=point(raw.elCenter,'Centro'),tangent=line(raw.elTangent,'Reta tangente'),residual=at(tangent,center);if(residual.isZero())fail('A reta passa pelo centro: não pode ser tangente.');
  const r2=residual.mul(residual).div(norm2(tangent.slice(0,2)));
  steps.push(`O raio é a distância do centro à reta tangente: r² = ${r2}.`);return circle(center,r2,steps);
 },
 Diameter(kind,raw,steps){
  const p=point(raw.elPoint,'Ponto A'),q=point(raw.elPoint2,'Ponto B');if(same(p,q))fail('Os extremos do diâmetro precisam ser diferentes.');
  const center=middle(p,q);steps.push(`O centro é o ponto médio do diâmetro: C = ${show(center)}.`);return circle(center,norm2(sub(p,center)),steps);
 },
 Points(kind,raw,steps){
  const [p,q,s]=[['elPoint','Ponto A'],['elPoint2','Ponto B'],['elPoint3','Ponto C']].map(([key,name])=>point(raw[key],name)),u=sub(q,p),v=sub(s,p),determinant=TWO.mul(cross(u,v));
  if(determinant.isZero())fail('Os três pontos estão alinhados ou repetidos: não determinam uma circunferência.');
  const m=norm2(u),n=norm2(v),center=add(p,[m.mul(v[1]).sub(n.mul(u[1])).div(determinant),n.mul(u[0]).sub(m.mul(v[0])).div(determinant)]);
  steps.push(`O centro está à mesma distância dos três pontos: C = ${show(center)}.`);return circle(center,norm2(sub(p,center)),steps);
 },
};

/** analyze recebe a equação e devolve a análise do modo Cônicas (gráfico, elementos e abas). */
export function conicFromElements(raw,analyze){
 if(!Object.hasOwn(CONIC_DATA,raw.conicData))fail('Escolha quais dados foram informados.');
 const [,kind,build]=/^(hyperbola|ellipse|parabola|circle)(.+)$/.exec(raw.conicData),steps=[];
 const {coefficients,elements}=builders[build](kind,raw,steps);
 const names=['x^2','x*y','y^2','x','y','1'],result=analyze(`${coefficients.map((value,i)=>`(${value.toExpression()})*${names[i]}`).join('+')}=0`);
 const general=generalForm(coefficients.map(value=>value.toExpression()),['x²','xy','y²','x','y','']);
 // Com termo xy não há equação reduzida em x e y; os elementos vêm das contas acima.
 const exactElements=result.exactElements??{'Equação da cônica':{Geral:[general]},...elements};
 const reduced=exactElements['Equação da cônica']?.Reduzida?.[0];
 if(reduced)steps.push(`Equação reduzida: ${reduced}.`);
 if(general)steps.push(`Equação geral: ${general}.`);
 return {...result,exactElements,note:'Equação obtida dos elementos informados.',extra:{steps}};
}
