# AGLA URI v1 — implementação parcial

Este contrato é experimental. A versão publicada na web ou um pacote instalado
não recebe estas alterações até que seja atualizado separadamente.

```
agla://matrices/inv?v=1&a=4%2C7%3B2%2C6&run=0
https://lsbjordao.github.io/agla-calc/#v=1&mode=matrices&operation=inv&a=4%2C7%3B2%2C6&run=0
```

`v=1` é obrigatório; `run=0` (ou ausente) preenche sem calcular e `run=1`
calcula. Campos duplicados ou não previstos são rejeitados; campos opcionais só existem
onde a tabela os indica. O fragmento é
consumido após a abertura para não repetir a ativação na troca de idioma.
Não há backend nem retorno de resultados ao documento.

| Modo | Operação | Campos obrigatórios |
|---|---|---|
| matrices | inv, det | a |
| matrices | matmul | a, b |
| matrices | expression | a, b, c, expression |
| matrices | classify, transpose, rank, rref | a |
| matrices | eigen, diagonalize, orthDiagonalize, gramSchmidt | a |
| matrices | projection | a, b |
| vectors | dot, angle | a, b |
| vectors | norm | a |
| vectors | cross, proj | a, b |
| vectors | triple | a, b, c |
| systems | solve | a, b |
| systems | consistency | a |
| systems | cramer | equations |
| systems | discuss | paramEquations, parameter |
| transform | apply | a, b |
| transform | identify | a |
| conics | analyze | equation |
| conics | fromElements | conicData e os campos desse conjunto de dados (ver `CONIC_DATA` em `src/conic-elements.js`); a partir da 1.3.0 |
| conics | metricRelations | metricType |
| conics | tangentParameter | tangentConic, tangentLine, tangentSymbol |
| conics | ellipseEquilateral, hyperbolaEquilateral | nenhum |
| constraints | complete | a, propertyA, b, propertyB, expression |
| constraints | dimensions | nRows, nCols, pCols |
| constraints | expressionDeterminant | exprOrder, exprDetA, exprDet (opcionais: exprDetB, exprDetC, exprSymmetric) |
| parameters | orthogonal | u, vectorV, symbol |
| parameters | coplanar | u, vectorV, w, symbol |
| parameters | angle | u, vectorV, symbol, angle |
| parameters | norm | u, vectorV, symbol, normOffset |
| parameters | directed | u, direction, magnitude, sign, alpha, beta |
| parameters | interpretTriple | tripleCondition |
| spatial | intersect | point, direction, plane |
| spatial | distancePlane | point, plane |
| spatial | distanceLine | point, point2, direction |
| spatial | angle | direction, direction2 |
| spatial | linePoints | point, point2 |
| spatial | planeRelation | plane, plane2 |
| spatial | lineAnalysis | lineR, lineS, intersectionExpression |
| graph3d | plane | a, b, c |
| graphical-analysis | plot | scene |
| scientific | evaluate | expression |

### Cena de Análise Gráfica

`graphical-analysis/plot` abre uma cena interativa. O campo `scene` contém JSON
com `expressions` (lista de equações), `parameters` (configurações opcionais dos
parâmetros usados nas equações) e `viewport` (enquadramento opcional).
Cada parâmetro declara `value`, `min`, `max` e `step`; seu valor de restauração
é o valor recebido. O enquadramento declara `x`, `y` e `span`.
O limite de 256 caracteres do campo continua valendo. Exemplo antes da
codificação por `URLSearchParams`:

```json
{"expressions":["8y^2+32y=2x+8","x-4y+k=0"],"parameters":{"k":{"value":13,"min":-10,"max":25,"step":0.1}},"viewport":{"x":-5,"y":-2,"span":35}}
```

O modo desenha a cena e atualiza suas relações ao abrir, inclusive com `run=0`;
não executa uma operação algébrica separada. Todos os objetos continuam editáveis
na calculadora. Cenas inválidas são rejeitadas antes de substituir a cena atual.

As matrizes usam linhas separadas por `;` e células por `,`; vetores usam
componentes separadas por vírgula. Use `URLSearchParams`: `+` literal deve
ser `%2B`. O limite é 4096 bytes por URI, 256 caracteres por campo e, nos
formulários matriciais e vetoriais, até 8 linhas/componentes ou colunas.
Entradas são não confiáveis; somente as operações acima são aceitas.
`matrices/rank` abre **Posto e nulidade**: aceita matriz retangular e mostra
posto, nulidade, colunas pivô, variáveis livres de Ax = 0 e uma base do
núcleo, com aritmética exata até 8×8. Exemplo:
`agla://matrices/rank?v=1&a=1%2C2%2C3%3B2%2C4%2C6%3B1%2C0%2C1&run=1`.
As funções `rank(...)` e `nullity(...)` (ou `posto`, `nulidade`) também
podem ser usadas no campo `expression` de `matrices/expression`.
Em `parameters`, o campo público `vectorV` corresponde ao vetor v da
interface; `v` está reservado para a versão do protocolo. Campos de seleção
usam os identificadores internos, como `metricType=ellipse`.

### Autovalores, diagonalização e ortogonalidade

Os modos abaixo usam aritmética exata (racionais e raízes quadradas) para
matrizes de até 8×8 com entradas numéricas, frações, raízes ou seno, cosseno e
tangente de múltiplos de π/12 (por exemplo `cos(pi/6)` = √3/2, `tan(pi/12)` = 2 − √3);
outros usos de π, e ou de funções trigonométricas são recusados.

- `matrices/eigen`: polinômio característico p(λ) = det(A − λI), autovalores
  reais com multiplicidades algébrica e geométrica, base de cada autoespaço e
  se A é diagonalizável em ℝ. Raízes racionais e quadráticas são exatas; raízes
  complexas são indicadas e as irracionais de grau maior que 2, aproximadas.
- `matrices/diagonalize`: P (autovetores nas colunas) e D, com P⁻¹AP = D
  conferido; recusa matrizes com raízes complexas ou com autovetores insuficientes.
- `matrices/orthDiagonalize`: exige A simétrica; devolve Q ortogonal e D, com
  Gram–Schmidt dentro de cada autoespaço e QᵀAQ = D conferido.
- `matrices/gramSchmidt`: as linhas de A são os vetores v₁, …, vₖ; devolve as
  bases ortogonal e ortonormal do espaço gerado e os vetores dependentes descartados.
- `matrices/projection`: projeção do vetor b sobre o espaço gerado pelas linhas
  de A, componente ortogonal e distância de b a esse espaço.
- `systems/consistency`: condições sobre b = (b₁, …, bₘ) para que Ax = b tenha
  solução (b ortogonal ao núcleo de Aᵀ). Exemplo:
  `agla://systems/consistency?v=1&a=1%2C-3%3B3%2C1%3B1%2C7%3B2%2C4&run=1`.
- `systems/discuss`: `parameter` é uma letra minúscula diferente de x, y e z.
- `constraints/expressionDeterminant`: `exprOrder` de 1 a 8; os campos
  opcionais podem ser omitidos, mas não repetidos nem trocados por outros.

O campo `expression` de `matrices/expression` aceita também `cross(u,v)` (ou
`vetorial`), `dot(u,v)` (ou `escalar`) e `adj(A)` (ou `adjunta`), além de
`rank(...)` e `nullity(...)`.

### Calculadora científica

`scientific/evaluate` abre a calculadora científica com `expression` no visor e,
com `run=1`, calcula. Aceita números, frações, `sqrt`, potências, `pi`, `e` e as
funções da calculadora (`sin`, `cos`, `tan`, `acos`, `ln`, `abs`…); o resultado
mostra a forma exata quando ela existe (por exemplo, `(1 + 6√2)/3`). Expressões
com letras, `ans` ou divisão por zero são recusadas. Exemplo:
`agla://scientific/evaluate?v=1&expression=sqrt(8)%2B1%2F3&run=1`.

## Piloto Quarto

O catálogo particular é fornecido como argumento e permanece fora do
repositório. O arquivo original informado pelo mantenedor contém 76 questões,
incluindo cinco complementares; não foi alterado. O documento gerado não
reproduz enunciados e distingue cobertura integral, parcial e sem link.

```sh
node scripts/generate-exercise-pilot.mjs "$HOME/Documentos/Estácio/Álgebra Linear/agla-exercicios.json" > "$HOME/Documentos/Estácio/Álgebra Linear/agla-questoes-links.qmd"
quarto render "$HOME/Documentos/Estácio/Álgebra Linear/agla-questoes-links.qmd"
```

O QMD é mantido fora do repositório. A geração sobrescreve o arquivo de
destino; guarde alterações manuais antes de executá-la.
O HTML resultante oferece URI desktop, alternativa web e entrada manual.
Os links HTTPS exigem que esta implementação seja publicada na versão web.

## Limitações e validação pendente

- Algumas questões são teóricas ou ainda não têm adaptador; não há interface
  de compartilhamento nem edição inglesa completa.
- O Flatpak instalado foi testado em X11 com `xdg-open` e com uma segunda
  ativação enquanto a aplicação já estava aberta. Wayland ainda não foi testado.
- A partir da 1.1.0, o pacote da Store declara `windows.protocol` para `agla`
  (`protocols` em `desktop/electron-builder.config.cjs`). Falta testar a abertura
  no pacote instalado, incluindo atualização e desinstalação. A 1.0.3 não abre links.
- O HTML e os `href` foram verificados, mas leitores PDF e cliques em links
  dentro de outros aplicativos ainda não foram validados.
- Não há detecção da aplicação instalada nem registro de esquema por PWA.
