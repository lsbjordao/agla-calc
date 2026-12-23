import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
Object.defineProperty(globalThis,'navigator',{value:{language:'en-US',languages:['en-US']},configurable:true});
const {tr}=await import('../src/i18n.js');
const {CONIC_DATA,CONIC_DATA_FIELDS,conicDataKeys,conicFromElements}=await import('../src/conic-elements.js');
const {conicFromEquation,STUDY_MODES}=await import('../src/study.js');
const {DEEP_LINK_OPTIONAL,parseWebFragment,serializeDeepLink}=await import('../src/deep-links.js');
const {evaluateAlgebra}=await import('../src/algebra.js');

const run=(conicData,inputs)=>conicFromElements({conicData,...inputs},conicFromEquation);
const reduced=(...args)=>run(...args).exactElements['Equação da cônica'].Reduzida[0];
const general=(...args)=>run(...args).exactElements['Equação da cônica'].Geral[0];
const example=id=>run(id,CONIC_DATA[id].example);

test('questões do banco: a equação sai dos elementos dados',()=>{
 assert.equal(reduced('hyperbolaCenterFocusVertex',{elCenter:'(1,3)',elFocus:'(6,3)',elVertex:'(4,3)'}),'(x - 1)²/9 - (y - 3)²/16 = 1');
 assert.equal(reduced('ellipseCenterFocusVertex',{elCenter:'2,-1',elFocus:'5,-1',elVertex:'7,-1'}),'(x - 2)²/25 + (y + 1)²/16 = 1');
 assert.equal(reduced('hyperbolaAsymptotes',{elAsymptote:'y=3/4*x+1',elAsymptote2:'y=-3/4*x+7',elLength:'6',elAxis:'vertical'}),'(y - 4)²/9 - (x - 4)²/16 = 1');
 assert.equal(reduced('parabolaVertexFocus',{elVertex:'2,3',elFocus:'2,5'}),'(x - 2)² = 8(y - 3)');
 assert.equal(reduced('parabolaVertexFocus',{elVertex:'0,0',elFocus:'-5,0'}),'y² = -20x');
 assert.equal(reduced('parabolaVertexDirectrix',{elVertex:'0,0',elDirectrix:'x=4'}),'y² = -16x');
 assert.equal(reduced('parabolaFocusDirectrix',{elFocus:'-3,0',elDirectrix:'x=5'}),'y² = -16(x - 1)');
 assert.equal(reduced('circleDiameter',{elPoint:'-1,2',elPoint2:'5,10'}),'(x - 2)² + (y - 6)² = 25');
 assert.equal(reduced('circleCenterTangent',{elCenter:'4,-3',elTangent:'x=0'}),'(x - 4)² + (y + 3)² = 16');
});

test('todo conjunto de dados tem exemplo que funciona e devolve os elementos informados',()=>{
 for(const [id,{example:data}] of Object.entries(CONIC_DATA)){
  const {value,exactElements}=example(id),kind=/^[a-z]+/.exec(id)[0];
  assert.equal(value.tipo,{hyperbola:'hipérbole',ellipse:'elipse',parabola:'parábola',circle:'circunferência'}[kind],id);
  const has=(key,text)=>[exactElements[key]].flat().includes(`(${text})`);
  if(data.elCenter)assert.ok(has('Centro',data.elCenter),`${id} centro`);
  for(const key of ['elFocus','elFocus2'])if(data[key])assert.ok(has('Focos',data[key])||has('Foco',data[key]),`${id} ${key}`);
  if(data.elVertex)assert.ok(has('Vértices',data.elVertex)||has('Vértice',data.elVertex),`${id} vértice`);
 }
});

test('cônicas inclinadas: os elementos exatos satisfazem a equação e concordam com o cálculo decimal',()=>{
 const number=text=>evaluateAlgebra(text).value,pair=text=>{let depth=0;const body=text.slice(1,-1),i=[...body].findIndex(c=>{depth+=c==='('?1:c===')'?-1:0;return c===','&&!depth;});return [number(body.slice(0,i)),number(body.slice(i+1))];};
 const f=(equation,[x,y])=>evaluateAlgebra(equation.split(' = ')[0].replace(/²/g,'^2').replace(/([\d)])(?=[xy(])/g,'$1*').replace(/xy/g,'x*y').replace(/x/g,`(${x})`).replace(/y/g,`(${y})`)).value;
 for(const [id,data] of [['ellipseCenterAxes',{elCenter:'1,0',elA:'2',elB:'1',elAxis:'oblique',elAxisVector:'1,1'}],['ellipseFociVertex',{elFocus:'1,2',elFocus2:'-1,-2',elVertex:'2,4'}],['hyperbolaCenterFocusVertex',{elCenter:'1,-1',elFocus:'5,2',elVertex:'3,1/2'}],['hyperbolaCenterAxes',{elCenter:'0,1',elA:'1',elB:'sqrt(3)',elAxis:'oblique',elAxisVector:'2,-1'}]]){
  const {value,exactElements}=run(id,data),equation=exactElements['Equação da cônica'].Geral[0];
  assert.match(equation,/xy/);assert.equal(exactElements['Equação da cônica'].Reduzida,undefined);
  for(const vertex of exactElements.Vértices)assert.ok(Math.abs(f(equation,pair(vertex)))<1e-8,`${id} ${vertex}`);
  for(const [name,key] of [['Vértices','vertices'],['Focos','focos']])for(const text of exactElements[name]){const p=pair(text);assert.ok(value[key].some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<1e-7),`${id} ${name} ${text}: ${JSON.stringify(value[key])}`);}
 }
 assert.equal(general('parabolaFocusDirectrix',{elFocus:'1,1',elDirectrix:'x+y=0'}),'x² - 2xy + y² - 4x - 4y + 4 = 0');
 assert.equal(general('hyperbolaAsymptotes',{elAsymptote:'y=0',elAsymptote2:'x=0',elLength:'2*sqrt(2)',elAxis:'oblique',elAxisVector:'1,1'}),'xy - 1 = 0');
});

const invalid=[
 ['hyperbolaCenterFocusVertex',{elCenter:'0,0',elFocus:'3,0',elVertex:'5,0'},/c > a/],
 ['ellipseCenterFocusVertex',{elCenter:'0,0',elFocus:'5,0',elVertex:'3,0'},/a > c/],
 ['ellipseCenterFocusVertex',{elCenter:'0,0',elFocus:'1,0',elVertex:'0,3'},/mesma reta/],
 ['hyperbolaCenterFocusVertex',{elCenter:'0,0',elFocus:'5,0',elVertex:''},/Preencha o campo Vértice/],
 ['hyperbolaCenterFocusVertex',{elCenter:'0,0,1',elFocus:'5,0',elVertex:'3,0'},/duas coordenadas/],
 ['hyperbolaCenterFocusVertex',{elCenter:'0,0',elFocus:'0,0',elVertex:'3,0'},/foco não pode/],
 ['ellipseFociVertex',{elFocus:'1,0',elFocus2:'1,0',elVertex:'3,0'},/diferentes/],
 ['ellipseFociPoint',{elFocus:'1,0',elFocus2:'-1,0',elPoint:'0,0'},/reta dos focos/],
 ['hyperbolaFociPoint',{elFocus:'1,0',elFocus2:'-1,0',elPoint:'0,3'},/mesma distância/],
 ['ellipseCenterAxes',{elCenter:'0,0',elA:'3',elB:'3',elAxis:'horizontal'},/circunferência/],
 ['ellipseCenterAxes',{elCenter:'0,0',elA:'3',elB:'5',elAxis:'horizontal'},/semieixo maior/],
 ['ellipseCenterAxes',{elCenter:'0,0',elA:'-3',elB:'1',elAxis:'horizontal'},/positiva/],
 ['hyperbolaAsymptotes',{elAsymptote:'y=x',elAsymptote2:'y=x+1',elLength:'2',elAxis:'horizontal'},/paralelas/],
 ['hyperbolaAsymptotes',{elAsymptote:'y=x',elAsymptote2:'y=2*x',elLength:'2',elAxis:'horizontal'},/não divide ao meio/],
 ['parabolaFocusDirectrix',{elFocus:'5,1',elDirectrix:'x=5'},/sobre a diretriz/],
 ['parabolaFocusDirectrix',{elFocus:'5,1',elDirectrix:'5'},/equação da reta/],
 ['parabolaVertexDirectrix',{elVertex:'5,1',elDirectrix:'x=5'},/vértice está sobre/],
 ['parabolaVertexFocus',{elVertex:'5,1',elFocus:'5,1'},/coincidir/],
 ['circleCenterTangent',{elCenter:'0,0',elTangent:'y=x'},/passa pelo centro/],
 ['circlePoints',{elPoint:'0,0',elPoint2:'1,1',elPoint3:'2,2'},/alinhados/],
 ['circleCenterRadius',{elCenter:'0,0',elRadius:'0'},/positiva/],
 ['naoExiste',{},/Escolha/],
];
test('dados insuficientes, contraditórios ou degenerados são explicados',()=>{
 for(const [id,data,message] of invalid)assert.throws(()=>run(id,data),error=>message.test(error.message)||assert.fail(`${id}: ${error.message}`));
});

test('passos e mensagens da operação aparecem em inglês',()=>{
 const portuguese=/[ãõçáéíóúâêô]|\b(dos|da|com|para|uma|foco|centro|eixo|informe)\b/i;
 for(const id of Object.keys(CONIC_DATA))for(const step of example(id).extra.steps)assert.doesNotMatch(tr(step),portuguese,step);
 for(const step of run('ellipseCenterAxes',{elCenter:'1,0',elA:'2',elB:'1',elAxis:'oblique',elAxisVector:'1,1'}).extra.steps)assert.doesNotMatch(tr(step),portuguese,step);
 for(const [id,data] of invalid)try{run(id,data);}catch(error){assert.doesNotMatch(tr(error.message),portuguese,error.message);}
});

test('os campos mostrados e os links seguem os dados escolhidos',()=>{
 const fields=STUDY_MODES.conics.fields;
 for(const [id,{example:data}] of Object.entries(CONIC_DATA))for(const key of conicDataKeys({conicData:id,...data}))assert.ok(fields[key]&&CONIC_DATA_FIELDS.includes(key),`${id} ${key}`);
 assert.deepEqual(DEEP_LINK_OPTIONAL.conics.fromElements,CONIC_DATA_FIELDS.slice(1));
 assert.ok(conicDataKeys({conicData:'ellipseCenterAxes',elAxis:'oblique'}).includes('elAxisVector'));
 const link={version:1,mode:'conics',operation:'fromElements',inputs:{conicData:'hyperbolaCenterFocusVertex',elCenter:'1,3',elFocus:'6,3',elVertex:'4,3'},autoRun:true};
 assert.deepEqual({...parseWebFragment(new URL(serializeDeepLink(link,'https://lsbjordao.github.io/agla-calc/')).hash).inputs},link.inputs);
 assert.match(readFileSync(new URL('../sw.js',import.meta.url),'utf8'),/conic-elements\.js/);
});
