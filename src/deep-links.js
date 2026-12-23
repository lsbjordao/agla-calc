import {decodeGraphScene} from './graphical-scene.js';
// Only operations whose inputs have a dedicated integration contract are exposed.
export const DEEP_LINK_OPERATIONS={
 matrices:{inv:['a'],det:['a'],matmul:['a','b'],expression:['a','b','c','expression'],classify:['a'],transpose:['a'],rank:['a'],rref:['a'],
  eigen:['a'],diagonalize:['a'],orthDiagonalize:['a'],gramSchmidt:['a'],projection:['a','b']},
 vectors:{dot:['a','b'],norm:['a'],angle:['a','b'],triple:['a','b','c'],cross:['a','b'],proj:['a','b']},
 systems:{solve:['a','b'],consistency:['a'],discuss:['paramEquations','parameter'],cramer:['equations']},
 transform:{apply:['a','b'],identify:['a']},
 conics:{analyze:['equation'],fromElements:['conicData'],metricRelations:['metricType'],tangentParameter:['tangentConic','tangentLine','tangentSymbol'],ellipseEquilateral:[],hyperbolaEquilateral:[]},
 constraints:{complete:['a','propertyA','b','propertyB','expression'],dimensions:['nRows','nCols','pCols'],expressionDeterminant:['exprOrder','exprDetA','exprDet']},
 parameters:{
  orthogonal:['u','vectorV','symbol'],coplanar:['u','vectorV','w','symbol'],
  angle:['u','vectorV','symbol','angle'],norm:['u','vectorV','symbol','normOffset'],
  directed:['u','direction','magnitude','sign','alpha','beta'],interpretTriple:['tripleCondition']
 },
 spatial:{
  intersect:['point','direction','plane'],
  distancePlane:['point','plane'],
  distanceLine:['point','point2','direction'],
  angle:['direction','direction2'],
  linePoints:['point','point2'],
  planeRelation:['plane','plane2'],
  lineAnalysis:['lineR','lineS','intersectionExpression']
 },
 graph3d:{plane:['a','b','c']},
 'graphical-analysis':{plot:['scene']},
 // Calculadora científica: uma expressão escalar (números, frações, raízes, π, funções).
 scientific:{evaluate:['expression']}
};

// Campos que podem ser omitidos (quando presentes, seguem as mesmas regras dos obrigatórios).
export const DEEP_LINK_OPTIONAL={conics:{fromElements:['elCenter','elFocus','elFocus2','elVertex','elPoint','elPoint2','elPoint3','elRadius','elA','elB','elDirectrix','elTangent','elAsymptote','elAsymptote2','elLength','elAxis','elAxisVector']},constraints:{expressionDeterminant:['exprDetB','exprDetC','exprSymmetric']}};

const fail=()=>{throw new Error('Link de cálculo inválido ou não suportado.');};
const bytes=value=>new TextEncoder().encode(value).length;
function validateEncoding(value){
 try{decodeURIComponent(value.replace(/\+/g,' '));}catch{fail();}
}
function readParameters(text){
 validateEncoding(text);
 const params=new URLSearchParams(text), values=Object.create(null);
 for(const [key,value] of params){
  if(Object.hasOwn(values,key)||/[\u0000-\u0008\u000b-\u001f\u007f]/.test(key+value))fail();
  values[key]=value;
 }
 return values;
}
export function validateDeepLink(link){
 if(!link||link.version!==1||typeof link.mode!=='string'||typeof link.operation!=='string'||typeof link.autoRun!=='boolean'||!link.inputs||typeof link.inputs!=='object'||Array.isArray(link.inputs))fail();
 const operations=Object.hasOwn(DEEP_LINK_OPERATIONS,link.mode)?DEEP_LINK_OPERATIONS[link.mode]:null;
 const required=operations&&Object.hasOwn(operations,link.operation)?operations[link.operation]:null;
 if(!required)fail();
 const optional=DEEP_LINK_OPTIONAL[link.mode]?.[link.operation]??[];
 const keys=Object.keys(link.inputs);
 if(required.some(key=>!keys.includes(key))||keys.some(key=>!required.includes(key)&&!optional.includes(key)))fail();
 const inputs=Object.create(null);
 for(const key of [...required,...optional.filter(key=>keys.includes(key))]){
  const value=link.inputs[key];
  if(typeof value!=='string'||!value.trim()||value.length>256||/[\u0000-\u0008\u000b-\u001f\u007f]/.test(value))fail();
  // Bound external input before the mathematical parsers are invoked.
  if((value.match(/[;,]/g)||[]).length>63||(value.match(/\n/g)||[]).length>7)fail();
  inputs[key]=value;
 }
 if(link.mode==='graphical-analysis')decodeGraphScene(inputs.scene);
 return {version:1,mode:link.mode,operation:link.operation,inputs,autoRun:link.autoRun};
}
function fromParameters(values,mode,operation){
 if(values.v!=='1'||(values.run!==undefined&&!['0','1'].includes(values.run)))fail();
 const inputs=Object.create(null);
 for(const key of Object.keys(values)){
  if(['v','mode','operation','run'].includes(key))continue;
  inputs[key]=values[key];
 }
 return validateDeepLink({version:1,mode,operation,inputs,autoRun:values.run==='1'});
}
export function parseDesktopLink(text){
 if(typeof text!=='string'||bytes(text)>4096||/[\u0000-\u0020\u007f]/.test(text)||!/^agla:\/\/[a-z0-9-]+\/[A-Za-z][A-Za-z0-9]*\?/i.test(text))fail();
 let url;
 try{url=new URL(text);}catch{fail();}
 if(url.protocol!=='agla:'||!url.hostname||url.username||url.password||url.port||url.hash||!/^\/[A-Za-z][A-Za-z0-9]*$/.test(url.pathname))fail();
 const values=readParameters(url.search.slice(1));
 if(Object.hasOwn(values,'mode')||Object.hasOwn(values,'operation'))fail();
 return fromParameters(values,url.hostname,url.pathname.slice(1));
}
export function parseWebFragment(fragment){
 if(typeof fragment!=='string'||!fragment.startsWith('#')||bytes(fragment)>4096)fail();
 const values=readParameters(fragment.slice(1));
 return fromParameters(values,values.mode,values.operation);
}
export function serializeDeepLink(link,webBase){
 const normalized=validateDeepLink(link);
 const params=new URLSearchParams();
 params.set('v','1');
 if(webBase){params.set('mode',normalized.mode);params.set('operation',normalized.operation);}
 for(const [key,value] of Object.entries(normalized.inputs))params.set(key,value);
 params.set('run',normalized.autoRun?'1':'0');
 let result;
 if(webBase){
  const url=new URL(webBase);
  if(url.protocol!=='https:'||url.username||url.password)fail();
  url.hash=params.toString();result=url.href;
 }else result=`agla://${normalized.mode}/${normalized.operation}?${params}`;
 if(bytes(result)>4096)fail();
 return result;
}
