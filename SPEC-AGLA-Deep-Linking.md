# SPEC — AGLA Deep Linking & Exercise Integration

**Projeto:** AGLA Calculator / Calculadora GAAL  
**Repositório:** https://github.com/lsbjordao/agla-calc  
**Status:** proposta para implementação futura  
**Protocolo:** `agla://` — versão 1 do contrato de integração  
**Plataformas prioritárias:** Linux (Flatpak), Windows (pacote AppX/MSIX distribuído pela Microsoft Store) e Web/PWA (alternativa HTTPS).

## 1. Contexto e objetivo

A Calculadora GAAL é uma aplicação de geometria analítica e álgebra linear que executa seus cálculos localmente. Existe um documento Quarto (`.qmd`) com 71 questões que deverá servir de base para um material didático em português e inglês.

Implementar deep linking por meio de um esquema URI personalizado, de forma que um estudante, ao clicar em um link do documento Quarto, possa abrir a calculadora instalada diretamente no modo e na operação correspondentes ao exercício, com os campos preenchidos. Quando apropriado, poderá também obter automaticamente o resultado e a visualização gráfica produzidos pelo motor matemático existente.

O mesmo conteúdo de entrada deve poder ser reproduzido na versão web estática. O estudante não deverá precisar de um serviço de backend para utilizar essa integração.

**Importante:** o documento de 71 questões ainda não foi inspecionado para esta especificação. A etapa de implementação deverá localizar o QMD real, inventariar as questões e verificar sua correspondência com operações existentes. Não inventar enunciados, dados, respostas ou a cobertura de cada questão.

### 1.1. Requisitos de arquitetura

- Manter a calculadora standalone, inclusive quando executada pelo Electron.
- Não introduzir servidor HTTP local, API REST, WebSocket, banco de dados, dependência de nuvem ou porta de rede para a integração desktop.
- Reutilizar o motor matemático, as validações de entrada, as traduções e os componentes gráficos existentes.
- O documento Quarto não precisa calcular nem receber os resultados da aplicação. O fluxo inicial é unidirecional: documento → calculadora.
- Não implementar um segundo motor matemático, nem transportar respostas prontas nas URIs.
- Preservar o funcionamento habitual da calculadora quando aberta sem parâmetros.
- Não alterar identidade, IDs de publicação, licenças, aparência geral ou funcionalidades existentes sem necessidade.

## 2. Experiência do usuário

Cada exercício compatível poderá apresentar:

1. **Abrir na Calculadora GAAL** — link `agla://`, destinado ao aplicativo instalado.
2. **Resolver no navegador** — link HTTPS para a versão web estática, com os mesmos parâmetros.
3. Instruções textuais sobre o modo, a operação e os campos a preencher manualmente, para garantir utilidade mesmo sem suporte a deep linking.

O navegador poderá apresentar uma confirmação antes de abrir a aplicação externa. Isso é esperado e não deve ser contornado. Se não houver manipulador instalado, o usuário continuará tendo acesso à alternativa web. Não prometer detectar automaticamente, de forma confiável e universal, se a aplicação está instalada; não usar temporizadores ou heurísticas intrusivas para isso.

### 2.1. Exemplo ilustrativo (não extraído das 71 questões)

Determine a inversa de:

$$
A=\begin{pmatrix}4&7\\2&6\end{pmatrix}.
$$

Link desktop:

```text
agla://matrices/inv?v=1&a=4%2C7%3B2%2C6&run=0
```

Link web equivalente:

```text
https://lsbjordao.github.io/agla-calc/#v=1&mode=matrices&operation=inv&a=4%2C7%3B2%2C6&run=0
```

Ao abrir, a calculadora seleciona Matrizes → Matriz inversa e carrega `4,7;2,6`. Com `run=0`, aguarda o estudante pressionar Calcular. Com `run=1`, utiliza o cálculo existente e apresenta o resultado:

$$
A^{-1}=\begin{pmatrix}3/5&-7/10\\-1/5&2/5\end{pmatrix}.
$$

A política de execução automática deverá ser implementada de modo explícito, pois a interface existente pode calcular automaticamente ao selecionar um modo ou uma operação.

## 3. Contrato público do protocolo AGLA v1

### 3.1. Gramática

```text
agla://<mode>/<operation>?v=1&<field>=<value>&...&run=0
```

- Esquema `agla` em minúsculas; o parser pode aceitar variações de caixa do esquema.
- `mode`: identificador estável, independente do idioma da interface, no componente hostname.
- `operation`: identificador estável da operação, em um único segmento do pathname, respeitando a caixa do identificador documentado.
- `v`: versão do contrato, obrigatória nos links gerados. Versões não suportadas devem gerar mensagem amigável, sem aplicar os dados. Opcionalmente, aceitar ausência de `v` como v1, documentando esse comportamento.
- `run`: `0` (preencher e aguardar; padrão quando ausente) ou `1` (calcular após preencher e validar).
- Outros parâmetros: campos de entrada permitidos para a operação específica.
- Parâmetros opcionais de rastreabilidade, como `exercise`, podem ser adicionados mediante definição e validação explícitas; não necessários ao cálculo.
- `agla://` sem operação pode ser suportado como abertura normal; não confundir isso com o comando de shell `agla`.
- Não aceitar URLs arbitrárias, caminhos de arquivo, credenciais, portas, fragmentos desktop, comandos ou parâmetros para configurar Electron.

Usar `URL` e `URLSearchParams` para codificação e decodificação. Não concatenar valores brutos, não decodificar duas vezes. O sinal `+` em expressões precisa ser codificado como `%2B`; espaços podem ser serializados como `+` pelo `URLSearchParams`. Preservar frações, raízes, sinais, expoentes, vírgulas, ponto e vírgula e quebras de linha após a decodificação.

### 3.2. Exemplos de URIs

Exemplos técnicos baseados em identificadores observados no código da v1.0.3; confirmar contra a versão que será implementada.

| Modo | Operação | Exemplo desktop |
|---|---|---|
| Matrizes | `inv` | `agla://matrices/inv?v=1&a=4%2C7%3B2%2C6` |
| Vetores | `dot` | `agla://vectors/dot?v=1&a=3%2C4&b=2%2C1` |
| Matrizes | `det` | `agla://matrices/det?v=1&a=2%2C1%3B1%2C3` |
| Sistemas | `solve` | `agla://systems/solve?v=1&a=2%2C1%3B1%2C3&b=5%2C7` |
| Cônicas | `analyze` | `agla://conics/analyze?v=1&equation=x%5E2%2F25%2By%5E2%2F9%3D1` |
| Gráfico 3D | `plane` | `agla://graph3d/plane?v=1&a=1%2C0%2C0&b=0%2C1%2C0&c=0%2C0%2C1` |

Nem todos os modos possuem a mesma estrutura. Calculadora científica, parâmetros, restrições e Análise Gráfica devem possuir adaptadores específicos, quando necessário. Não usar IDs de operações fictícios; não incluir modos ainda não suportados no catálogo público.

### 3.3. Representação interna comum

```json
{
  "version": 1,
  "mode": "matrices",
  "operation": "inv",
  "inputs": { "a": "4,7;2,6" },
  "autoRun": false
}
```

Definir um catálogo de integração com modo, operação, campos obrigatórios, campos opcionais, limites de entrada e adaptador aplicável. Reaproveitar o registro interno de operações sempre que possível. Separar a identificação pública estável de rótulos traduzidos e detalhes de implementação internos.

O parser desktop e o parser web devem produzir o mesmo objeto canônico. A validação de uma URI deve ser completa antes de alterar qualquer estado na interface.

## 4. Fluxo técnico

```mermaid
flowchart TD
  Q[Documento Quarto: exercício] --> D[Link agla://]
  Q --> W[Link HTTPS com fragmento]
  D --> OS[Sistema operacional: protocol handler]
  OS --> E[Electron main: argv ou second-instance]
  E --> P[Preload / IPC restrito]
  P --> V[Parser e validador compartilhados]
  W --> V
  V --> A[Adaptador da operação e dados]
  A --> U[Interface GAAL]
  U --> C[Motor matemático existente]
  C --> R[Resultado, etapas e gráficos]
```

No fluxo desktop não existe requisição HTTP ao aplicativo. Na alternativa web, o navegador pode obter os arquivos estáticos por HTTPS, mas o fragmento após `#` não é enviado ao servidor. A operação continua sendo executada no cliente.

### 4.1. Pontos de integração conhecidos

A estrutura abaixo foi observada na versão v1.0.3. Verificar alterações posteriores antes de editar.

| Arquivo | Responsabilidade |
|---|---|
| `src/app.js` | Registro de modos/operações, seleção, entrada, cálculo e tratamento parcial de `?mode=` |
| `src/inputs.js` | Parsing e campos de entrada por operação |
| `src/study.js` | Modos de estudo e operações adicionais |
| `src/examples.js` | Exemplos de operações existentes (não equivale ao documento de 71 questões) |
| `src/graphical-analysis-ui.js` | Estado, exemplos e carregamento de cenas de análise gráfica |
| `desktop/main.js` | Processo principal Electron, janela, protocolo interno `app://`, single instance |
| `desktop/package.json` | Dependências e configuração desktop |
| `desktop/scripts/copy-web.mjs` | Cópia dos recursos web para o pacote desktop |
| `desktop/electron-builder.config.cjs` | Empacotamento Windows Store |
| `flatpak/io.github.lsbjordao.agla-calc.desktop` | Integração com o ambiente Linux |
| `tests/` | Testes existentes a preservar |

Criar, conforme convenções atuais do projeto, módulos equivalentes a `src/deep-links.js`, `src/deep-link-adapters.js`, `desktop/preload.js` e `docs/agla-uri-protocol.md`. Os nomes são propostas, não arquivos confirmados.

### 4.2. Frontend compartilhado

- Implementar funções puras para gerar, interpretar e validar links.
- Criar um ponto único de entrada para aplicar o objeto canônico à interface; evitar cliques artificiais, manipulação de DOM por coordenadas ou duplicação da lógica de cálculo.
- Aplicar estado em transação: verificar modo/operação/campos → selecionar → preencher todos os campos → calcular apenas quando solicitado.
- Refatorar, se necessário, os caminhos que hoje calculam na troca de modo/operação, de modo a evitar cálculo com valores intermediários ou exemplos antigos. Não alterar o comportamento normal fora de deep links.
- Se campos obrigatórios estiverem ausentes, não completar silenciosamente com valores de exemplo. Mostrar erro de validação e manter o estado anterior.
- Definir comportamento de campos opcionais ausentes de maneira determinística; não herdar dados de uma questão anterior inadvertidamente.
- Ao carregar um novo exercício sobre outro cálculo, preservar o estado anterior até a validação e solicitar confirmação se houver risco de descartar dados editados pelo usuário.
- Não sobrescrever configurações de idioma/tema. Mensagens e ações devem respeitar o idioma PT/EN da interface.
- Na versão web, preservar o suporte já existente a `?mode=` e a compatibilidade com links anteriores. Aceitar o novo contrato pelo fragmento, inclusive em `hashchange`; uma URI válida deve prevalecer sobre restauração de sessão e não ser reaplicada infinitamente após troca de idioma.

## 5. Electron: abertura e instância única

O protocolo externo `agla://` não deve substituir o protocolo interno `app://agla` usado para servir os recursos web locais.

1. Windows e Linux: procurar a URI nos argumentos recebidos no início do processo (`process.argv`); não presumir que o último argumento sempre é a URI.
2. Reutilizar `app.requestSingleInstanceLock()` e tratar `second-instance` para entregar a URI à janela existente. Não apenas trazer a janela para frente, como fazia o código observado na v1.0.3.
3. Validar a URI externa no processo principal quanto a formato, tamanho e esquema; tratar todos os argumentos como não confiáveis. Não aceitar argumentos de execução arbitrária provenientes do link.
4. Enfileirar uma ativação recebida antes de a janela e o renderer estarem prontos. Entregar somente após um handshake explícito de prontidão, sem depender exclusivamente de atrasos fixos.
5. Utilizar `contextBridge` no preload e um canal IPC dedicado e estreito para entregar o payload ao renderer. Não expor `ipcRenderer` inteiro, APIs Node, `shell` ou primitivas de execução à página.
6. Manter `contextIsolation: true`, `sandbox: true` e `nodeIntegration: false`. Restringir a entrega à janela/origem interna esperada.
7. Restaurar e focar a janela existente quando apropriado. Definir fila/ordem para cliques sucessivos e garantir entrega única sem perda na inicialização.
8. macOS fica fora do MVP; se suportado no futuro, tratar `open-url` cedo no ciclo de vida.

Incluir preload e quaisquer módulos auxiliares no empacotamento Windows e Linux. Confirmar que os recursos realmente estão presentes no pacote instalado.

## 6. Registro no sistema operacional

### 6.1. Linux / Flatpak

A versão Linux deve anunciar o esquema `agla` ao ambiente desktop através da associação MIME `x-scheme-handler/agla` em sua entrada desktop exportada, com um campo de execução capaz de receber uma URI (`%u`). O launcher deve repassar os argumentos intactos ao Electron via Zypak, sem `eval`, `sh -c` ou expansão insegura.

Verificar que a entrada desktop é exportada corretamente pelo Flatpak; o próprio Flatpak reescreve a linha de execução na instalação. Não presumir que `app.setAsDefaultProtocolClient()` dentro do sandbox substitua essa integração. Não ampliar permissões de rede, acesso a arquivos ou sandbox apenas para habilitar a funcionalidade.

Testes no host:

```bash
xdg-mime query default x-scheme-handler/agla
xdg-open 'agla://matrices/inv?v=1&a=4%2C7%3B2%2C6&run=0'
flatpak run io.github.lsbjordao.agla-calc 'agla://matrices/inv?v=1&a=4%2C7%3B2%2C6&run=1'
```

Se não houver associação padrão, orientar o usuário a selecionar a aplicação pelos mecanismos do ambiente desktop; em testes controlados pode-se configurar `xdg-mime default io.github.lsbjordao.agla-calc.desktop x-scheme-handler/agla` e verificar o resultado. Não impor a associação silenciosamente ao usuário.

**Flathub:** este documento especifica o desenvolvimento upstream. Não autoriza geração ou alteração assistida por IA do manifesto de submissão, commits/PRs de submissão ou interações de revisão contrariando as regras do Flathub. Qualquer ajuste necessário no empacotamento oficial deve seguir a política vigente e a orientação dos mantenedores, inclusive a consulta #11497. Testes de distribuição independente podem ser realizados separadamente.

### 6.2. Windows / Microsoft Store (AppX/MSIX)

- Declarar o esquema `agla` como extensão de ativação por protocolo `windows.protocol` no manifesto do pacote, de modo compatível com o executável desktop full-trust.
- Confirmar como a URI é entregue ao processo Electron no pacote efetivo; configurar parâmetros de ativação quando necessários.
- Verificar a versão instalada do electron-builder. No código observado, o alvo era `appx` e a versão era 26.18.0; não presumir que opções recentes do alvo `msix` estejam disponíveis nessa versão. Se necessário, utilizar o mecanismo documentado de template ou hook de manifesto da versão utilizada, sem perder as extensões existentes.
- Inspecionar o `AppxManifest.xml` efetivamente gerado e testar um pacote instalado, não somente `npm start`.
- Preservar identidade do pacote, editor/publisher, ApplicationId, idiomas, arquiteturas e atualização pela Store. Não migrar formato de empacotamento sem motivo e aprovação.
- Para builds desktop não empacotados, `app.setAsDefaultProtocolClient('agla')` pode ser útil, respeitando escolha do usuário. Para AppX/MSIX, a declaração do pacote é essencial.

Teste Windows (PowerShell):

```powershell
Start-Process 'agla://matrices/inv?v=1&a=4%2C7%3B2%2C6&run=0'
```

Validar instalação, atualização, comportamento com janela aberta e desinstalação. Respeitar as confirmações do navegador e do Windows.

### 6.3. Web e PWA

A alternativa web deve usar a mesma estrutura canônica, codificada em fragmento HTTPS. Não depender do registro de `agla://` por uma PWA: os esquemas personalizados oferecidos pelas APIs web comuns possuem restrições (por exemplo, prefixo `web+`) e suporte variável. O protocolo `agla://` destina-se ao app desktop registrado nesta fase. Não implementar um segundo protocolo PWA no MVP.

## 7. Integração com as 71 questões Quarto

### 7.1. Inventário real

Localizar o QMD informado pelo mantenedor e preservá-lo. Se o arquivo não estiver no workspace, solicitar seu caminho ao mantenedor. Não substituir o conteúdo por exercícios inventados nem modificar a numeração existente.

Produzir um inventário com 71 registros (um por questão), usando IDs estáveis e preservando subitens:

| Campo | Finalidade |
|---|---|
| `id` | Identificador, por exemplo `q001` |
| `source` | Arquivo/âncora da questão original |
| `topic` | Tema matemático |
| `steps` | Uma ou mais operações ordenadas com campos reais |
| `coverage` | `full`, `partial`, `unsupported` |
| `notes` | Justificativa da cobertura e eventuais passos manuais |
| `expected` | Resultados de referência independentes, quando verificáveis |

Usar um catálogo JSON ou YAML versionado como fonte única dos links PT/EN. O enunciado permanece no QMD original ou em sua edição traduzida. Um registro pode ter várias etapas e links; não forçar uma URI a representar uma solução inteira quando existem operações distintas.

Exemplo de estrutura (ilustrativo):

```yaml
id: exemplo-inversa
coverage: full
steps:
  - mode: matrices
    operation: inv
    inputs:
      a: '4,7;2,6'
    autoRun: false
    label:
      pt: Abrir cálculo da matriz inversa
      en: Open inverse matrix calculation
```

Classificar questões teóricas, questões de múltipla escolha e problemas não suportados. Uma questão pode ser verificável na calculadora apenas em parte; explicar qual parte. Não criar links incorretos só para atingir 71/71. Para questões com origem em material de terceiros, verificar a autorização/licença antes de republicar enunciados.

### 7.2. Geração dos links

Implementar um utilitário de build (JavaScript/Node, por exemplo) que leia o catálogo, valide cada etapa contra o contrato público e gere as duas URLs com `URLSearchParams`.

Integrar ao Quarto por geração de fragmentos Markdown, shortcode ou filtro Lua/Pandoc, conforme a estrutura existente. Evitar edição manual de 71 URLs em dois idiomas. Preservar os arquivos de origem e possibilitar regeneração determinística. O Quarto renderizado não deve depender de servidor de integração.

Exemplo simples de Markdown no QMD (gerado):

```markdown
[Abrir na Calculadora GAAL](agla://matrices/inv?v=1&a=4%2C7%3B2%2C6&run=0)

[Resolver no navegador](https://lsbjordao.github.io/agla-calc/#v=1&mode=matrices&operation=inv&a=4%2C7%3B2%2C6&run=0)
```

Verificar o `href` do HTML renderizado e o funcionamento com clique real em navegadores suportados. Se houver reescrita pelo renderizador, adaptar o filtro/shortcode ou emitir HTML seguro com atributos corretamente escapados. Não usar JavaScript para contornar avisos de segurança de abertura externa.

Para PDF, verificar leitores específicos: alguns bloqueiam esquemas personalizados. Sempre manter link HTTPS e instruções manuais; não prometer suporte universal em PDF. A edição inglesa deve reutilizar os mesmos dados de entrada, IDs e resultados da portuguesa.

## 8. Compartilhamento pela própria calculadora (segunda etapa)

Adicionar ação **Compartilhar cálculo / Share calculation** somente após estabilizar o receptor de deep links:

- Copiar link para aplicativo instalado (`agla://`).
- Copiar link para versão web (`https://.../#...`).
- Selecionar, opcionalmente, abrir apenas os dados ou calcular ao abrir.
- Não incluir estado pessoal, dados de outros cálculos ou preferências do usuário.
- Gerar links com base na operação e nos campos atualmente visíveis/relevantes, usando o mesmo serializador do livro.
- Para cenas complexas ou dados que excedam o limite de URI, considerar exportação/importação de arquivo versionado `.agla.json` em fase posterior. Não introduzir outro formato no MVP.

## 9. Segurança, privacidade e robustez

Links externos são entrada não confiável, mesmo quando procedentes do próprio livro. Aplicar allowlist de modo/operação/campos e rejeitar versões desconhecidas, duplicatas, parâmetros não previstos, caracteres de controle, URIs malformadas e valores acima dos limites documentados. Não mesclar parâmetros em objetos sem proteção contra chaves perigosas como `__proto__`, `constructor` e `prototype`.

Limites iniciais propostos (ajustar com testes reais): 4.096 bytes por URI, 2.048 caracteres por campo e limites matemáticos específicos de tamanho de matriz, quantidade de expressões e complexidade de cálculo. O tamanho máximo efetivamente aceito por navegadores/Windows/leitores pode ser menor; validar em cada plataforma e oferecer entrada manual. Não usar o limite como garantia universal.

- Não executar `eval`, `Function`, comandos de shell, navegação externa, acesso a arquivos ou downloads indicados por URI. Reutilizar o parser matemático próprio, com limites de custo adequados.
- Renderizar dados como texto, sem interpolação insegura em HTML, e testar entradas de XSS e injeção em linha de comando.
- `run=1` permite apenas operações matemáticas locais suportadas. Rejeitar ou pedir confirmação para operações de custo excessivo; não executar efeitos externos.
- Não exigir telemetria, chamadas à rede nem registrar conteúdo integral das entradas em logs persistentes.
- Não confiar em origem declarada por URI; qualquer aplicativo/site pode chamar o esquema. Deep links não são autenticação nem canal de retorno.
- Em falha, informar o problema em PT/EN, sem fechar a aplicação, corromper cálculos anteriores ou iniciar loops de ativação.

## 10. Testes e critérios de aceite

### 10.1. Testes automatizados

- Round-trip: objeto canônico → URI desktop/fragmento web → objeto canônico equivalente.
- Casos com `+`, `-`, `=`, `%`, `&`, `#`, frações, raízes, acentos, Unicode e equações multilinhas.
- Versão não suportada, modo/operação inválidos, campo obrigatório ausente, parâmetros duplicados/desconhecidos e URI excessiva.
- Entradas maliciosas e tentativas de passar opções Electron; ausência de execução, navegação ou mudança indevida de estado.
- Aplicação de dados antes do cálculo e respeito a `run=0`/`run=1`.
- Compatibilidade com `?mode=` e inicialização normal.
- Resultados de referência independentes para exercícios; não considerar a saída do próprio aplicativo como única prova de correção matemática.
- Preservar toda a suíte de testes existente (`npm test` ou comando atualizado do projeto).

### 10.2. Testes de integração e E2E

| Cenário | Resultado esperado |
|---|---|
| Linux Flatpak fechado | Clique real abre uma janela na operação correta |
| Linux Flatpak aberto | Instância existente recebe os novos parâmetros |
| Windows pacote instalado fechado/aberto | Mesmo comportamento, sem janelas duplicadas |
| Abrir pelo terminal / navegador | Mesma interpretação dos dados |
| Sem rede, app e QMD HTML/PDF locais | Desktop calcula offline quando o leitor permitir a URI |
| App não instalado ou navegador bloqueia | Alternativa web/instruções manuais continuam disponíveis |
| Versão web | Fragmento reproduz entrada sem API; `hashchange` funciona |
| Idiomas PT/EN | Mesmos dados e resultados; rótulos localizados |
| Entrada inválida | Erro claro e estado anterior preservado |
| Gráficos 2D/3D | Cena correspondente produzida pelo motor existente |
| Atualização do pacote | Identidade, configurações e integração preservadas |
| Quarto renderizado | Links válidos e navegáveis; nenhum link para operação inexistente |

Testar em Debian/Flatpak (X11 e Wayland quando disponíveis) e Windows com pacote AppX/MSIX instalado. Não marcar uma plataforma como validada se houve apenas inspeção estática ou teste no modo de desenvolvimento.

**Definição de pronto:** protocolo documentado e versionado; fluxo desktop e alternativa web funcionando; nenhuma dependência de backend; segurança e regressões testadas; inventário completo das 71 questões com cobertura explicitada, links somente onde suportados; documentação e exemplos PT/EN; passos de build/reprodução registrados. Qualquer lacuna de plataforma ou de cobertura deve ser declarada.

## 11. Plano de execução e entregáveis

| Fase | Entrega |
|---|---|
| 0 | Auditoria do código atualizado e do QMD real; catálogo de modos/operações e inventário das questões |
| 1 | Contrato v1, parser/serializador, validação e aplicação de estado na versão web; testes unitários |
| 2 | Electron main/preload/IPC; inicialização e instância única; integração desktop em ambiente de desenvolvimento |
| 3 | Registro Linux e Windows; builds instaláveis, verificação dos metadados e testes reais por plataforma |
| 4 | Piloto Quarto com questões reais representativas de vetores, matrizes, sistemas, cônicas e gráficos (conforme o inventário) |
| 5 | Expansão para as 71 questões, revisão matemática, edições PT/EN e auditoria de cobertura |
| 6 | Compartilhar cálculo na interface, documentação final e testes de regressão |

Entregar código e testes no repositório existente, especificação pública do protocolo, catálogo de questões, gerador de links, QMD atualizado (ou derivados preservando o original), relatório de testes e lista de limitações. Não publicar releases, abrir PRs do Flathub ou modificar o repositório externo de submissão sem autorização separada.

## 12. Referências técnicas oficiais

- Electron — Deep Links: https://www.electronjs.org/docs/latest/tutorial/launch-app-from-url-in-another-app
- Electron — IPC: https://www.electronjs.org/docs/latest/tutorial/ipc
- Electron — app API: https://www.electronjs.org/docs/latest/api/app
- Flatpak — convenções de integração desktop: https://docs.flatpak.org/en/latest/conventions.html
- freedesktop.org — Desktop Entry Specification: https://specifications.freedesktop.org/desktop-entry/latest-single/
- freedesktop.org — Shared MIME-info Database: https://specifications.freedesktop.org/shared-mime-info/latest-single/
- Microsoft — extensões de integração de aplicativos desktop empacotados: https://learn.microsoft.com/en-us/windows/apps/desktop/modernize/desktop-to-uwp-extensions
- electron-builder v26 — ciclo de build: https://www.electron.build/v26/docs/features/build-lifecycle/
- Quarto — Markdown: https://quarto.org/docs/authoring/markdown-basics
- Flathub — requisitos: https://docs.flathub.org/docs/for-app-authors/requirements

