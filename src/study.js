/** Configuração das ferramentas de estudo; recebe dados livres, sem gabaritos. */
import {analyzeConic,equilateralConic} from './conics.js';
import {completeSquare} from './completing-square.js';
import {conicMetricRelations,conicMetricInputKeys} from './conic-metrics.js';
import {solveMatrixConditions} from './matrix-conditions.js';
import * as S from './spatial.js';
import {equationPolynomial} from './polynomial.js';
import {completeMatrices,solveVectorParameter,solveNormParameter,solveTangentParameter,directedCombination,solveDeterminantParameter,relateDeterminants} from './parameters.js';
import {inferProductDimensions,productDimensions} from './matrix-tools.js';
import {interpretTripleProduct,inspectVectorSpaceProperty,VECTOR_SPACE_PROPERTY_OPTIONS} from './vector-concepts.js';
import {determinantOfExpression} from './det-rules.js';
import {GaalError} from './math.js';
import {evaluateAlgebra} from './algebra.js';

const field=(label,defaultValue='',help='',wide=false)=>({label,defaultValue,help,wide});
const choice=(label,defaultValue,options)=>({label,defaultValue,options});
const operation=(id,name,keys,run)=>({id,name,keys,run});
const properties=[['symmetric','Simétrica'],['antisymmetric','Antissimétrica'],['upper','Triangular superior'],['lower','Triangular inferior'],['diagonal','Diagonal'],['none','Sem restrição']];

// Textos exatos como "1 + √5" precisam de parênteses; "(1 + √5)/2" e "-√7/2", não.
const isSum=text=>{let rest=text,previous;do{previous=rest;rest=rest.replace(/\([^()]*\)/g,'');}while(rest!==previous);return / [+-] /.test(rest);};
const grouped=text=>/^\d+$/.test(text)?text:`(${text})`;
/** Coeficiente que multiplica o que vem a seguir: 1 → '', -1 → '-', -1/2 → '-(1/2)'. */
function factor(text){
 const negative=!isSum(text)&&text.startsWith('-'),size=negative?text.slice(1):text;
 return `${negative?'-':''}${size==='1'?'':grouped(size)}`;
}
/** Parcela com o sinal separado: ' + 3', ' - 3/2', ' + (1 - √5)'; vazia quando é zero. */
function plus(text){return text==='0'?'':isSum(text)?` + (${text})`:text.startsWith('-')?` - ${text.slice(1)}`:` + ${text}`;}
/** x - h, com o sinal já resolvido: 'x', 'x - 1', 'x + 2'. */
function minus(name,text){return text==='0'?name:isSum(text)?`${name} - (${text})`:text.startsWith('-')?`${name} + ${text.slice(1)}`:`${name} - ${text}`;}
/** Coeficiente vezes (x - h), sem parênteses sobrando. */
function times(coefficient,name,shift){const c=factor(coefficient),inner=minus(name,shift);return inner===name||c===''?`${c}${inner}`:`${c}(${inner})`;}
const slopeIntercept=(m,n)=>`y = ${factor(m)}x${plus(n)}`;
const pointSlope=(m,h,k)=>`${minus('y',k)} = ${times(m,'x',h)}`;
/** ax + by + c = 0 com a > 0 e sem denominadores; slope é a inclinação sem sinal. */
function generalLine(falling,slope,constant,m,n){
 const denominator=text=>BigInt(/\/(\d+)$/.exec(text)?.[1]??1),gcd=(a,b)=>b?gcd(b,a%b):a;
 const p=denominator(m),q=denominator(n),scale=p*q/gcd(p,q);
 const a=evaluateAlgebra(`${scale}*${slope}`).exactText,c=evaluateAlgebra(`${falling?'-':''}${scale}*(${constant})`).exactText;
 return a===null||c===null?null:`${factor(a)}x ${falling?'+':'-'} ${factor(String(scale))}y${plus(c)} = 0`;
}
/** (x - h)², dividido pelo denominador quando ele não é 1. */
function squared(name,shift,denominator='1'){const inner=minus(name,shift);return `${inner===name?name:`(${inner})`}²${denominator==='1'?'':`/${grouped(denominator)}`}`;}

export function conicFromEquation(equation){
 const polynomial=equationPolynomial(equation,['x','y'],2);
 const coefficients=['2,0','1,1','0,2','1,0','0,1','0,0'].map(key=>polynomial.get(key)?.toExpression()??'0');
 const result=analyzeConic(coefficients);
 if(!polynomial.has('1,1')){
  const [A,,C,D,E,F]=coefficients,classification=result.extra.classification,elements={};
  const exact=expression=>expression.length<=4000?evaluateAlgebra(expression).exactText:null;
  const add=(name,expression)=>{const value=exact(expression);if(value!==null)elements[name]=value;};
  const pair=(x,y)=>{const xx=exact(x),yy=exact(y);return xx!==null&&yy!==null?`(${xx}, ${yy})`:null;};
  if(['circle','ellipse','hyperbola'].includes(classification)){
   const h=`-(${D})/(2*(${A}))`,k=`-(${E})/(2*(${C}))`,K=`((${D})^2/(4*(${A}))+(${E})^2/(4*(${C}))-(${F}))`;
   const hText=exact(h),kText=exact(k),reduced=(...terms)=>{if([hText,kText,...terms.map(([,,text])=>text)].every(text=>text!==null))elements['Equação reduzida']=`${terms.map(([name,sign,text])=>`${sign}${squared(name,name==='x'?hText:kText,text)}`).join('')} = 1`;};
   const center=pair(h,k);
   if(classification==='circle'){
    const r2=exact(`${K}/(${A})`);
    if(hText!==null&&kText!==null&&r2!==null)elements['Equação reduzida']=`${squared('x',hText)} + ${squared('y',kText)} = ${r2}`;
    if(center)elements.Centro=center;
    add('Raio',`sqrt(${K}/(${A}))`);
   }
   else{
    const x2=`${K}/(${A})`,y2=`${K}/(${C})`,xValue=evaluateAlgebra(x2).value,yValue=evaluateAlgebra(y2).value;
    const horizontal=classification==='ellipse'?xValue>=yValue:xValue>0;
    const a2=horizontal?x2:y2,b2=classification==='ellipse'?(horizontal?y2:x2):`-(${horizontal?y2:x2})`;
    if(classification==='ellipse')reduced(['x','',exact(x2)],['y',' + ',exact(y2)]);
    else reduced([horizontal?'x':'y','',exact(a2)],[horizontal?'y':'x',' - ',exact(b2)]);
    if(center)elements.Centro=center;
    const c2=`(${a2})${classification==='ellipse'?'-':'+'}(${b2})`,major=horizontal?h:k;
    const along=distance=>[-1,1].map(sign=>{const moved=`(${major})${sign<0?'-':'+'}(${distance})`;return horizontal?pair(moved,k):pair(h,moved);});
    const both=(name,values)=>{if(values.every(value=>value!==null))elements[name]=values;};
    both('Vértices',along(`sqrt(${a2})`));both('Focos',along(`sqrt(${c2})`));
    if(classification==='hyperbola'){
     const slope=`sqrt((${horizontal?b2:a2})/(${horizontal?a2:b2}))`;
     // Cada forma vira uma aba no resultado.
     const forms={'Ponto-inclinação':[],Reduzida:[],Geral:[]};
     for(const sign of ['-','']){
      const constant=`(${k})${sign==='-'?'+':'-'}${slope}*(${h})`,m=exact(`${sign}${slope}`),n=exact(constant);
      forms['Ponto-inclinação'].push(m===null||hText===null||kText===null?null:pointSlope(m,hText,kText));
      forms.Reduzida.push(m===null||n===null?null:slopeIntercept(m,n));
      forms.Geral.push(m===null||n===null?null:generalLine(sign==='-',slope,constant,m,n));
     }
     for(const [name,lines] of Object.entries(forms))if(lines.includes(null))delete forms[name];
     if(Object.keys(forms).length)elements.Assíntotas=forms;
    }
    add(classification==='ellipse'?'Semieixo maior':'Semieixo real',`sqrt(${a2})`);
    add(classification==='ellipse'?'Semieixo menor':'Semieixo imaginário',`sqrt(${b2})`);
    add('Semidistância focal',`sqrt(${c2})`);
    add('Excentricidade',`sqrt(1${classification==='ellipse'?'-':'+'}(${b2})/(${a2}))`);
    both('Diretrizes',['-','+'].map(sign=>{const value=exact(`(${major})${sign}(${a2})/sqrt(${c2})`);return value===null?null:`${horizontal?'x':'y'} = ${value}`;}));
   }
  }else if(classification==='parabola'){
   const horizontal=!polynomial.has('2,0'),h=horizontal?`-((${F})-(${E})^2/(4*(${C})))/(${D})`:`-(${D})/(2*(${A}))`,k=horizontal?`-(${E})/(2*(${C}))`:`-((${F})-(${D})^2/(4*(${A})))/(${E})`,p=horizontal?`-(${D})/(4*(${C}))`:`-(${E})/(4*(${A}))`;
   const vertex=pair(h,k),focus=pair(horizontal?`(${h})+(${p})`:h,horizontal?k:`(${k})+(${p})`);
   const hText=exact(h),kText=exact(k),p4=exact(`4*(${p})`);
   if(hText!==null&&kText!==null&&p4!==null)elements['Equação reduzida']=horizontal?`${squared('y',kText)} = ${times(p4,'x',hText)}`:`${squared('x',hText)} = ${times(p4,'y',kText)}`;
   if(vertex)elements.Vértice=vertex;if(focus)elements.Foco=focus;
   const directrix=exact(`(${horizontal?h:k})-(${p})`);if(directrix!==null)elements.Diretriz=`${horizontal?'x':'y'} = ${directrix}`;
   elements.Excentricidade='1';
  }
  if(Object.keys(elements).length)result.exactElements=elements;
 }
 return result;
}

function compareConics(text){
 const equations=String(text??'').split(/\n|;/).map(x=>x.trim()).filter(Boolean);
 if(!equations.length||equations.length>10)throw new GaalError('Informe de 1 a 10 equações, uma por linha.');
 const results=equations.map(conicFromEquation),value={},steps=[];
 results.forEach((result,i)=>{const label=String.fromCharCode(65+i);value[label]=result.value;steps.push(`${label}) ${equations[i]}`,...(result.extra?.steps??[]).map(step=>`${label}) ${step}`));});
 return {value,note:'Cada equação é classificada pelos próprios coeficientes, incluindo casos degenerados.',extra:{steps}};
}

export const STUDY_MODES={
 conics:{title:'Cônicas',tag:'Equações e elementos',fields:{
  equation:field('Equação da cônica','(x-4)^2+(y+2)^2=49','Use x e y. Aceita forma reduzida ou geral, frações, parênteses e termo xy. Para relações entre a, b, c e e, use Relações métricas das cônicas.',true),
  quadraticExpression:field('Expressão quadrática','x^2 - 6x','Ex.: x^2 - 6x ou 2x^2 + 8x + 5. Use somente x ou somente y; não inclua = nem um valor para a variável. Aceita frações e raízes.',true),
  metricType:choice('Tipo de cônica','hyperbola',[['hyperbola','Hipérbole'],['ellipse','Elipse'],['circle','Circunferência'],['parabola','Parábola']]),
  metricA:field('Semieixo a (opcional)','','Hipérbole: real. Elipse: maior. Deixe a e b vazios para consultar somente as relações.'),
  metricB:field('Semieixo b (opcional)','','Hipérbole: imaginário. Elipse: menor. Para calcular c e e, informe a e b positivos.'),
  metricRadius:field('Raio r (opcional)','','Medida positiva. Deixe vazio para consultar somente as relações da circunferência.'),
  metricP:field('Parâmetro p (opcional)','','Convenção y² = 4px ou x² = 4py. |p| é a distância foco–vértice. p pode ser negativo, mas não zero.'),
  tangentConic:field('Cônica','y^2=8x','Use x, y e, se quiser, o parâmetro.',true),
  tangentLine:field('Reta','y=x+k','Equação do 1º grau em x e y com o parâmetro, como y = x + k ou x − 4y + k = 0.',true),
  tangentSymbol:field('Parâmetro','k','Uma letra diferente de x e y.'),
  equations:field('Equações para comparar','2x^2+2y^2-4xy-4y+10=0\nx^2+y^2-5x+4y+10=0\n2x^2+y^2-5x+4y+10=0\n2x^2+y^2+xy-5x+4y+10=0\n2x^2-y^2-4xy-5x+4y+10=0','Uma equação por linha; no máximo 10.',true)
 },operations:[
  operation('analyze','Analisar equação',['equation'],raw=>conicFromEquation(raw.equation)),
  operation('completeSquare','Completar quadrado',['quadraticExpression'],raw=>completeSquare(raw.quadraticExpression)),
  {...operation('metricRelations','Relações métricas das cônicas',['metricType','metricA','metricB','metricRadius','metricP'],raw=>conicMetricRelations(raw.metricType,raw.metricA,raw.metricB,{radius:raw.metricRadius,p:raw.metricP})),inputKeys:raw=>conicMetricInputKeys(raw.metricType)},
  operation('tangentParameter','Parâmetro: reta tangente',['tangentConic','tangentLine','tangentSymbol'],raw=>solveTangentParameter(raw.tangentConic,raw.tangentLine,String(raw.tangentSymbol??'').trim()||'k')),
  operation('batch','Comparar equações',['equations'],raw=>compareConics(raw.equations)),
  operation('ellipseEquilateral','Elipse equilátera',[],()=>equilateralConic('ellipse')),
  operation('hyperbolaEquilateral','Hipérbole equilátera',[],()=>equilateralConic('hyperbola'))
 ]},
 constraints:{title:'Matrizes com condições',tag:'Incógnitas e dimensões',fields:{
  a:field('Matriz A com incógnitas','1,a,b;2,2,c;3,2,1','Letras representam valores desconhecidos; separe as linhas por ponto e vírgula.',true),
  propertyA:choice('Condição de A','symmetric',properties),
  b:field('Matriz B com incógnitas','2,1,2;d,1,1;e,f,1','As incógnitas podem ser determinadas pelas condições das duas matrizes.',true),
  propertyB:choice('Condição de B','upper',properties),
  expression:field('Expressão a calcular','2*transpose(A+B)','Ex.: 2*transpose(A+B), det(A) ou A*B.',true),
  conditionA:field('Matriz A','a, 0; 2, b','Use letras para as incógnitas e ; entre linhas. Cada célula pode conter uma expressão linear, como 2a+1 ou 1-3*2.',true),
  conditionPropertyA:choice('Propriedade de A','lower',properties),
  conditionB:field('Matriz B (opcional)','-A','Digite uma matriz por linhas ou derive B de A: -A, 2*A, transpose(A), (3/2)*transpose(A). Deixe vazio se não usar B.',true),
  conditionPropertyB:choice('Propriedade de B','none',properties),
  matrixEquations:field('Condições adicionais','trace(A)=9\nA[1,1]=2*A[2,2]','Uma equação por linha. Use traços, elementos A[linha,coluna]/B[linha,coluna] ou as letras das células. trace(A) e tr(A) são equivalentes. As condições devem ser lineares.',true),
  conditionExpression:field('Expressão a calcular (opcional)','B[1,1]+B[2,2]','Ex.: B[1,3]+B[2,2]+B[3,1], a+b, det(A) ou A+B. Índices começam em 1. Vazio mostra A.',true),
  nRows:field('Linhas de N','3'),nCols:field('Colunas de N','2'),pCols:field('Colunas de Pᵀ','7','Considera P = M Nᵀ.'),
  aRows:field('Linhas de A','2','Inteiro positivo; não é necessário preencher a matriz.'),
  aCols:field('Colunas de A','3'),
  bRows:field('Linhas de B','3','Para A × B existir, deve ser igual ao número de colunas de A.'),
  bCols:field('Colunas de B','5'),
  detMatrix:field('Matriz com parâmetro','k, 2; 3, 6','Matriz 2×2 ou 3×3; o parâmetro pode aparecer em várias posições.',true),
  detSymbol:field('Parâmetro','k','Uma letra, como k ou m.'),
  detTarget:field('Valor do determinante','0','0 = sem inversa: a matriz achata o plano (ou o espaço).'),
  knownMatrix:field('Matriz conhecida','a, b; c, d','Com letras, como no enunciado; 2×2 ou 3×3.',true),
  knownDet:field('Determinante conhecido','5','Valor dado no enunciado.'),
  targetMatrix:field('Matriz pedida','c, d; 3a, 3b','Mesmas letras, mesma ordem da conhecida.',true),
  exprOrder:field('Ordem das matrizes (n)','3','Matrizes n × n; define o fator kⁿ dos escalares.'),
  exprDetA:field('det A','2','Aceita frações e raízes.'),
  exprDetB:field('det B','-3','Deixe vazio se não usar B.'),
  exprDetC:field('det C','','Deixe vazio se não usar C.'),
  exprSymmetric:field('Matrizes simétricas (opcional)','','Ex.: A ou A, B. Para essas matrizes, Aᵀ = A ao simplificar somas.'),
  exprDet:field('Expressão','2*transpose(A)*B','Use A, B, C, I (identidade), números, +, −, *, /, ^, transpose(), inv(). Aceita também Aᵀ, A^T, A^-1 e det(...). Somas são simplificadas antes do determinante.',true)
 },operations:[
  operation('complete','Determinar letras e calcular',['a','propertyA','b','propertyB','expression'],r=>completeMatrices(r.a,r.propertyA,r.b,r.propertyB,r.expression)),
  operation('matrixConditions','Traço e relações entre elementos',['conditionA','conditionPropertyA','conditionB','conditionPropertyB','matrixEquations','conditionExpression'],r=>solveMatrixConditions({a:r.conditionA,propertyA:r.conditionPropertyA,b:r.conditionB,propertyB:r.conditionPropertyB,conditions:r.matrixEquations,expression:r.conditionExpression})),
  operation('productDimensions','Dimensões de um produto',['aRows','aCols','bRows','bCols'],r=>productDimensions(r.aRows,r.aCols,r.bRows,r.bCols)),
  operation('dimensions','Dimensões de M em M Nᵀ',['nRows','nCols','pCols'],r=>inferProductDimensions(r.nRows,r.nCols,r.pCols)),
  operation('determinant','Parâmetro pelo determinante',['detMatrix','detSymbol','detTarget'],r=>solveDeterminantParameter(r.detMatrix,r.detSymbol,r.detTarget)),
  operation('relatedDeterminant','Determinante a partir de outro',['knownMatrix','knownDet','targetMatrix'],r=>relateDeterminants(r.knownMatrix,r.knownDet,r.targetMatrix)),
  operation('expressionDeterminant','Determinante de expressão',['exprOrder','exprDetA','exprDetB','exprDetC','exprSymmetric','exprDet'],r=>determinantOfExpression(r.exprOrder,{A:r.exprDetA,B:r.exprDetB,C:r.exprDetC},r.exprDet,r.exprSymmetric))
 ]},
 parameters:{title:'Vetores com condições',tag:'Parâmetros e construção',fields:{
  u:field('Vetor u','3,4,-5','Aceita componentes com o parâmetro escolhido.',true),
  v:field('Vetor v','5k+2,1,7-k','Use, por exemplo, k ou p como incógnita.',true),
  w:field('Vetor w','2,2,-1','Usado na condição de coplanaridade.',true),
  symbol:field('Parâmetro','k','Uma letra, como k ou p.'),angle:field('Ângulo desejado (graus)','45'),
  normOffset:field('Acréscimo c em ‖u‖ = ‖v‖ + c','2','Pode ser negativo. Sem v, a condição é ‖u‖ = c.'),
  direction:field('Direção do vetor v','1,1,1','Vetor não nulo paralelo ao vetor procurado.',true),
  magnitude:field('Módulo de v','4*sqrt(3)'),
  sign:choice('Sinal da componente z de v','positive',[['positive','Positiva'],['negative','Negativa']]),
  alpha:field('Coeficiente de u','3'),beta:field('Coeficiente de v','2'),
  tripleCondition:choice('Condição do produto misto [u, v, w]','zero',[['zero','Igual a zero: [u, v, w] = 0'],['nonzero','Diferente de zero: [u, v, w] ≠ 0']]),
  vectorProperty:choice('Afirmação sobre espaço vetorial','additiveIdentity',VECTOR_SPACE_PROPERTY_OPTIONS)
 },operations:[
  operation('orthogonal','Parâmetro: ortogonalidade',['u','v','symbol'],r=>solveVectorParameter('orthogonal',r.u,r.v,'','',r.symbol)),
  operation('coplanar','Parâmetro: coplanaridade',['u','v','w','symbol'],r=>solveVectorParameter('coplanar',r.u,r.v,r.w,'',r.symbol)),
  operation('angle','Parâmetro: ângulo',['u','v','symbol','angle'],r=>solveVectorParameter('angle',r.u,r.v,'',r.angle,r.symbol)),
  operation('norm','Parâmetro: módulo',['u','v','symbol','normOffset'],r=>solveNormParameter(r.u,r.v,r.normOffset,r.symbol)),
  operation('directed','Vetor por direção e módulo',['u','direction','magnitude','sign','alpha','beta'],r=>directedCombination(r.u,r.direction,r.magnitude,r.sign,r.alpha,r.beta)),
  operation('interpretTriple','Interpretar produto misto',['tripleCondition'],r=>interpretTripleProduct(r.tripleCondition)),
  operation('vectorAxioms','Axiomas de espaço vetorial',['vectorProperty'],r=>inspectVectorSpaceProperty(r.vectorProperty))
 ]},
 spatial:{title:'Retas e planos',tag:'Interseções, distâncias e posições',fields:{
  lineEquation:field('Equação da reta','(x-1)/2 = (y+3)/(-1) = z/4','Simétrica: (x-1)/2 = (y+3)/(-1) = z/4. Paramétrica: (t, t, 0) ou x=1+2t; y=-3-t; z=4t. Use t como parâmetro e ponto para decimais.',true),
  lineR:field('Equação da reta r','(t, t)','Simétrica: (x-4)/2 = y/2 = (z+5). Paramétrica: (t,t) ou x=2t; y=1-t; z=-2-2t. Use t, λ ou lambda.',true),
  lineS:field('Equação da reta s','(1, 2t)','Use a mesma dimensão de r (2D ou 3D). O parâmetro de cada reta é independente, mesmo quando ambos são escritos como t.',true),
  intersectionExpression:field('Expressão no ponto de interseção (opcional)','x+y','Ex.: 3x+3y+3z, x+y ou x*y. Use x/y em 2D e x/y/z em 3D. Aceita polinômios de grau até 4; só é avaliada quando há um único ponto comum.',true),
  point:field('Ponto P / ponto da reta','1,2,5','Coordenadas x,y ou x,y,z, conforme a operação.',true),
  point2:field('Ponto Q / ponto da segunda reta','0,0,1', '',true),
  direction:field('Vetor diretor da reta r','1,-2,-3','Na forma P + t·v, informe v aqui.',true),
  direction2:field('Vetor diretor da reta s','-2,1,1','Para comparar duas retas.',true),
  plane:field('Plano π: coeficientes a,b,c,d','2,-1,1,-3','Representa ax + by + cz + d = 0.',true),
  plane2:field('Plano σ: coeficientes a,b,c,d','1,-1/2,1/2,-9','Representa ax + by + cz + d = 0.',true),
  center:field('Centro da circunferência','0,0','Coordenadas 2D.',true),radius:field('Raio','1'),
  line:field('Reta 2D: coeficientes a,b,c','1,0,-1','Representa ax + by + c = 0.',true),
  directionPattern:field('Vetor diretor com incógnitas','4, a, b','Cada componente é um número ou uma letra. Deixe vazio se não houver.',true),
  pointPattern:field('Ponto da reta com incógnitas','6, t, p','Cada coordenada é um número ou uma letra. Deixe vazio se não houver.',true),
  unknownExpression:field('Calcular com as incógnitas (opcional)','a+b+t+p','Ex.: a+b+t+p ou a*b.')
 },operations:[
  operation('lineEquation','Ponto e vetor diretor pela equação da reta',['lineEquation'],r=>S.lineFromEquation(r.lineEquation)),
  operation('lineAnalysis','Analisar duas retas',['lineR','lineS','intersectionExpression'],r=>S.analyzeLinePair(r.lineR,r.lineS,r.intersectionExpression)),
  operation('intersect','Interseção reta–plano',['point','direction','plane'],r=>S.intersectLinePlane(r.point,r.direction,r.plane)),
  operation('distancePlane','Distância ponto–plano',['point','plane'],r=>S.distancePointPlane(r.point,r.plane)),
  operation('distanceLine','Distância ponto–reta',['point','point2','direction'],r=>S.distancePointLine(r.point,r.point2,r.direction)),
  operation('angle','Ângulo entre retas',['direction','direction2'],r=>S.angleLines(r.direction,r.direction2)),
  operation('lineRelation','Posição de duas retas',['point','direction','point2','direction2'],r=>S.relateLines(r.point,r.direction,r.point2,r.direction2)),
  operation('planeRelation','Posição de dois planos',['plane','plane2'],r=>S.relatePlanes(r.plane,r.plane2)),
  operation('linePoints','Reta por dois pontos',['point','point2'],r=>S.lineThroughPoints(r.point,r.point2)),
  operation('lineUnknowns','Reta por dois pontos: incógnitas',['point','point2','directionPattern','pointPattern','unknownExpression'],r=>S.lineWithUnknowns(r.point,r.point2,r.directionPattern,r.pointPattern,r.unknownExpression)),
  operation('circleLine','Reta e circunferência',['center','radius','line'],r=>S.relateLineCircle(r.center,r.radius,r.line))
 ]}
};

export function studyInputKeys(mode,operationId,raw){
 const operation=STUDY_MODES[mode]?.operations.find(operation=>operation.id===operationId);
 return raw&&operation?.inputKeys?operation.inputKeys(raw):operation?.keys;
}
