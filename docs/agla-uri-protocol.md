# AGLA URI v1 — implementação parcial

Este contrato é experimental. A versão publicada na web ou um pacote instalado
não recebe estas alterações até que seja atualizado separadamente.

```
agla://matrices/inv?v=1&a=4%2C7%3B2%2C6&run=0
https://lsbjordao.github.io/agla-calc/#v=1&mode=matrices&operation=inv&a=4%2C7%3B2%2C6&run=0
```

`v=1` é obrigatório; `run=0` (ou ausente) preenche sem calcular e `run=1`
calcula. Campos duplicados ou não previstos são rejeitados. O fragmento é
consumido após a abertura para não repetir a ativação na troca de idioma.
Não há backend nem retorno de resultados ao documento.

| Modo | Operação | Campos obrigatórios |
|---|---|---|
| matrices | inv, det | a |
| matrices | matmul | a, b |
| matrices | expression | a, b, c, expression |
| matrices | classify, transpose, rank | a |
| vectors | dot, angle | a, b |
| vectors | norm | a |
| vectors | triple | a, b, c |
| systems | solve | a, b |
| transform | apply | a, b |
| transform | identify | a |
| conics | analyze | equation |
| conics | metricRelations | metricType |
| conics | tangentParameter | tangentConic, tangentLine, tangentSymbol |
| conics | ellipseEquilateral, hyperbolaEquilateral | nenhum |
| constraints | complete | a, propertyA, b, propertyB, expression |
| constraints | dimensions | nRows, nCols, pCols |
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
- O manifesto AppX não declara ainda `windows.protocol`; o pacote da Store não
  deve ser considerado compatível até implementar e testar essa declaração
  no pacote instalado, incluindo atualização e desinstalação.
- O HTML e os `href` foram verificados, mas leitores PDF e cliques em links
  dentro de outros aplicativos ainda não foram validados.
- Não há detecção da aplicação instalada nem registro de esquema por PWA.
