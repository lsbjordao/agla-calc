/** Escreve equações em texto a partir de valores exatos, em cada uma das formas usuais. */
import {evaluateAlgebra} from './algebra.js';

// Textos exatos como "1 + √5" precisam de parênteses; "(1 + √5)/2" e "-√7/2", não.
const isSum=text=>{let rest=text,previous;do{previous=rest;rest=rest.replace(/\([^()]*\)/g,'');}while(rest!==previous);return / [+-] /.test(rest);};
const isNegative=text=>!isSum(text)&&text.startsWith('-');
const grouped=text=>/^\d+(\.\d+)?$/.test(text)?text:`(${text})`;
/** Coeficiente que multiplica o que vem a seguir: 1 → '', -1 → '-', -1/2 → '-(1/2)'. */
function factor(text){
 const negative=isNegative(text),size=negative?text.slice(1):text;
 return `${negative?'-':''}${size==='1'?'':grouped(size)}`;
}
/** x - h, com o sinal já resolvido: 'x', 'x - 1', 'x + 2'. */
export function minus(name,text){return text==='0'?name:isSum(text)?`${name} - (${text})`:text.startsWith('-')?`${name} + ${text.slice(1)}`:`${name} - ${text}`;}
/** Coeficiente vezes (x - h), sem parênteses sobrando. */
export function times(coefficient,name,shift){const c=factor(coefficient),inner=minus(name,shift);return inner===name||c===''?`${c}${inner}`:`${c}(${inner})`;}
/** Soma de parcelas [coeficiente, nome]; nome vazio é a constante. Parcelas nulas somem. */
export function linear(terms){
 let out='';
 for(const [text,name] of terms){
  if(text==='0')continue;
  const negative=isNegative(text),size=negative?text.slice(1):text,body=name?(size==='1'?'':grouped(size))+name:isSum(size)?`(${size})`:size;
  out+=out?`${negative?' - ':' + '}${body}`:`${negative?'-':''}${body}`;
 }
 return out||'0';
}
/** (x - h)², dividido pelo denominador quando ele não é 1. */
export function squared(name,shift,denominator='1'){const inner=minus(name,shift);return `${inner===name?name:`(${inner})`}²${denominator==='1'?'':`/${grouped(denominator)}`}`;}
export const slopeIntercept=(m,n)=>`y = ${linear([[m,'x'],[n,'']])}`;
export const pointSlope=(m,h,k)=>`${minus('y',k)} = ${times(m,'x',h)}`;

const exact=expression=>expression.length<=4000?evaluateAlgebra(expression).exactText:null;
const gcd=(a,b)=>b?gcd(b,a%b):a<0n?-a:a;
/** Multiplica todos os coeficientes pelo mesmo número: sem denominadores, sem fator comum e com o primeiro positivo. */
function simplify(expressions){
 const texts=expressions.map(exact);if(texts.includes(null))return null;
 const scale=texts.reduce((all,text)=>{const d=BigInt(/\/(\d+)$/.exec(text)?.[1]??1);return all*d/gcd(all,d);},1n);
 const whole=texts.map((text,i)=>exact(`(${expressions[i]})*${scale}`));if(whole.includes(null))return null;
 const common=whole.every(text=>/^-?\d+$/.test(text))?whole.reduce((all,text)=>gcd(all,BigInt(text)),0n)||1n:1n;
 const first=whole.find(text=>text!=='0'),sign=first&&(isNegative(first)||isSum(first)&&evaluateAlgebra(first).value<0)?'-':'';
 const result=whole.map(text=>exact(`${sign}(${text})/${common}`));
 return result.includes(null)?null:result;
}
/** Forma geral, como 4x - 3y + 10 = 0; null quando não há forma exata. */
export function generalForm(expressions,names){
 const texts=simplify(expressions);
 return texts&&`${linear(texts.map((text,i)=>[text,names[i]]))} = 0`;
}

/**
 * Retas, planos e circunferências. Cada coordenada é {text, expression, exact}: o texto a mostrar,
 * a expressão exata para novas contas e se o valor é exato. Sem valores exatos, a forma geral
 * usa os próprios coeficientes, sem simplificar.
 */
const general=(coefficients,names)=>(coefficients.every(c=>c.exact)&&generalForm(coefficients.map(c=>c.expression),names))||`${linear(coefficients.map((c,i)=>[c.text,names[i]]))} = 0`;
const parametric=(names,point,directions,letters)=>names.map((name,i)=>`${name} = ${linear([[point[i].text,''],...directions.map((d,j)=>[d[i].text,letters[j]])])}`);
const over=(name,shift,denominator)=>{const inner=minus(name,shift);return denominator==='1'?inner:`${inner===name?name:`(${inner})`}/${grouped(denominator)}`;};

/** slope e intercept só existem no plano, para retas não verticais. */
export function lineForms({point,direction,generals,slope=null,intercept=null}){
 const names=['x','y','z'].slice(0,point.length),forms={};
 forms.Geral=generals.map(row=>general(row,[...names,'']));
 if(slope){forms.Reduzida=[slopeIntercept(slope.text,intercept.text)];forms['Ponto-inclinação']=[pointSlope(slope.text,point[0].text,point[1].text)];}
 forms.Paramétrica=parametric(names,point,[direction],['t']);
 const moving=names.map((_,i)=>i).filter(i=>direction[i].text!=='0');
 // Com uma só coordenada variável não há razões para igualar.
 if(moving.length>1)forms.Simétrica=[moving.map(i=>over(names[i],point[i].text,direction[i].text)).join(' = '),...names.flatMap((name,i)=>moving.includes(i)?[]:[`${name} = ${point[i].text}`])];
 if(point.length===2)return forms;
 const {Paramétrica,Simétrica,Geral}=forms;
 return {Paramétrica,...(Simétrica?{Simétrica}:{}),Geral};
}
/** intercepts é null quando o plano passa pela origem ou é paralelo a algum eixo. */
export function planeForms({point,directions,coefficients,intercepts}){
 const names=['x','y','z'];
 return {
  Geral:[general(coefficients,[...names,''])],
  Paramétrica:parametric(names,point,directions,['s','t']),
  ...(intercepts?{Segmentária:[`${intercepts.map((value,i)=>over(names[i],'0',value.text)).join(' + ')} = 1`]}:{}),
 };
}
export function circleForms({center,radiusSquared,coefficients}){
 const [h,k]=center.map(c=>c.text);
 return {Reduzida:[`${squared('x',h)} + ${squared('y',k)} = ${radiusSquared.text}`],Geral:[general(coefficients,['x²','y²','x','y',''])]};
}
