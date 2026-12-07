import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {serializeDeepLink} from '../src/deep-links.js';

const base='https://lsbjordao.github.io/agla-calc/';
const modes={matrices:'Matrizes',vectors:'Vetores',systems:'Sistemas lineares',conics:'Cônicas',transform:'Transformações 2D',spatial:'Retas e planos',constraints:'Matrizes com condições',parameters:'Vetores com condições'};
const operations={
 'conics/analyze':'Analisar equação','conics/metricRelations':'Relações métricas das cônicas','conics/tangentParameter':'Parâmetro: reta tangente','conics/ellipseEquilateral':'Elipse equilátera','conics/hyperbolaEquilateral':'Hipérbole equilátera',
 'matrices/matmul':'Multiplicação AB','matrices/det':'Determinante','matrices/inv':'Matriz inversa','matrices/classify':'Classificar matriz','matrices/transpose':'Transposta','matrices/rank':'Posto e nulidade',
 'systems/solve':'Resolver Ax = b','vectors/dot':'Produto escalar','vectors/norm':'Norma de u','vectors/angle':'Ângulo entre u e v','vectors/triple':'Produto misto',
 'transform/apply':'Transformar vetor Tv','transform/identify':'Identificar transformação',
 'spatial/intersect':'Interseção reta–plano','spatial/distancePlane':'Distância ponto–plano','spatial/distanceLine':'Distância ponto–reta',
 'spatial/angle':'Ângulo entre retas','spatial/linePoints':'Reta por dois pontos','spatial/planeRelation':'Posição de dois planos','spatial/lineAnalysis':'Analisar duas retas',
 'constraints/complete':'Determinar letras e calcular','constraints/dimensions':'Dimensões de M em M Nᵀ',
 'parameters/orthogonal':'Parâmetro: ortogonalidade','parameters/coplanar':'Parâmetro: coplanaridade','parameters/angle':'Parâmetro: ângulo','parameters/norm':'Parâmetro: módulo','parameters/directed':'Vetor por direção e módulo','parameters/interpretTriple':'Interpretar produto misto'
};
const labels={
 matrices:{a:'Matriz A',b:'Matriz B'},vectors:{a:'Vetor u',b:'Vetor v',c:'Vetor w'},
 systems:{a:'Coeficientes A',b:'Termos independentes b'},conics:{equation:'Equação da cônica',metricType:'Tipo de cônica',tangentConic:'Cônica',tangentLine:'Reta',tangentSymbol:'Parâmetro'},
 transform:{a:'Matriz de transformação T',b:'Vetor v'},
 spatial:{point:'Ponto P / ponto da reta',point2:'Ponto Q / ponto da segunda reta',direction:'Vetor diretor da reta r',direction2:'Vetor diretor da reta s',plane:'Plano π: coeficientes a,b,c,d',plane2:'Plano σ: coeficientes a,b,c,d',lineR:'Equação da reta r',lineS:'Equação da reta s',intersectionExpression:'Expressão no ponto de interseção'},
 constraints:{a:'Matriz A com incógnitas',propertyA:'Condição de A',b:'Matriz B com incógnitas',propertyB:'Condição de B',expression:'Expressão a calcular',nRows:'Linhas de N',nCols:'Colunas de N',pCols:'Colunas de Pᵀ'},
 parameters:{u:'Vetor u',vectorV:'Vetor v',w:'Vetor w',symbol:'Parâmetro',angle:'Ângulo desejado (graus)',normOffset:'Acréscimo c',direction:'Direção do vetor v',magnitude:'Módulo de v',sign:'Sinal da componente z de v',alpha:'Coeficiente de u',beta:'Coeficiente de v',tripleCondition:'Condição do produto misto'}
};
const choiceLabels={ellipse:'Elipse',hyperbola:'Hipérbole',circle:'Circunferência',parabola:'Parábola',symmetric:'Simétrica',upper:'Triangular superior',positive:'Positiva',zero:'Igual a zero'};

export function generateExerciseLinks(catalog){
 if(!Array.isArray(catalog)||!catalog.length)throw new Error('Catálogo vazio ou inválido.');
 const seen=new Set(),lines=['---','title: "AGLA — links para as questões"','lang: pt-BR','format: html','---','',
  'Consulte os enunciados no arquivo original. Os links não escolhem alternativas por você.',''];
 for(const exercise of catalog){
  if(!/^q\d{3}$/.test(exercise.id)||seen.has(exercise.id)||!['full','partial','unsupported'].includes(exercise.coverage)||!Array.isArray(exercise.steps)||!exercise.notes)throw new Error(`Registro inválido: ${exercise.id}`);
  if((exercise.coverage==='unsupported')!==!exercise.steps.length)throw new Error(`Cobertura incompatível: ${exercise.id}`);
  seen.add(exercise.id);
  lines.push(`## Questão ${Number(exercise.id.slice(1))}`,'',exercise.notes,'');
  for(const [index,step] of exercise.steps.entries()){
   const operation=operations[`${step.mode}/${step.operation}`];
   if(!operation||!modes[step.mode])throw new Error(`Operação sem instruções: ${step.mode}/${step.operation}`);
   const link={version:1,...step},desktop=serializeDeepLink(link),web=serializeDeepLink(link,base);
   lines.push(`### Etapa ${index+1}: ${operation}`,'',
    `[Abrir na Calculadora GAAL](${desktop})`,'',
    `[Resolver no navegador](${web})`,'',
    `Entrada manual: ${modes[step.mode]} → ${operation}`+
    Object.entries(step.inputs).map(([key,value])=>`; ${labels[step.mode][key]}: \`${(choiceLabels[value]??value).replace(/`/g,'')}\``).join('')+'.','');
  }
 }
 return lines.join('\n');
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 if(!process.argv[2])throw new Error('Informe o caminho do catálogo JSON.');
 process.stdout.write(generateExerciseLinks(JSON.parse(await readFile(process.argv[2],'utf8'))));
}
