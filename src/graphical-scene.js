import {parseGraphExpression} from './graphical-analysis.js';

// A bounded, data-only scene for the graphical-analysis/plot URI contract.
export function decodeGraphScene(raw){
 const fail=()=>{throw new Error('Link de cálculo inválido ou não suportado.');};
 const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
 const keys=(value,allowed)=>object(value)&&Object.keys(value).every(key=>allowed.includes(key));
 let scene;try{scene=JSON.parse(raw);}catch{fail();}
 if(!keys(scene,['expressions','parameters','viewport'])||!Array.isArray(scene.expressions)||!scene.expressions.length||scene.expressions.length>8)fail();
 const required=new Set();
 const expressions=scene.expressions.map(source=>{
  if(typeof source!=='string'||!source.trim())fail();
  for(const name of parseGraphExpression(source).parameters)required.add(name);
  return {source};
 });
 const supplied=scene.parameters??{};
 if(!object(supplied)||Object.keys(supplied).some(name=>!required.has(name)))fail();
 const parameters={};
 for(const name of required){
  const p=Object.hasOwn(supplied,name)?supplied[name]:{value:1,min:-10,max:10,step:0.1};
  if(!/^[A-Za-z]$/.test(name)||!keys(p,['value','min','max','step'])||![p.value,p.min,p.max,p.step].every(Number.isFinite)||p.min>=p.max||p.step<=0||p.value<p.min||p.value>p.max)fail();
  parameters[name]={value:p.value,initialValue:p.value,min:p.min,max:p.max,step:p.step};
 }
 const viewport=scene.viewport??{x:0,y:0,span:10};
 if(!keys(viewport,['x','y','span'])||![viewport.x,viewport.y,viewport.span].every(Number.isFinite)||viewport.span<1e-4||viewport.span>1e6)fail();
 return {expressions,parameters,viewport};
}
