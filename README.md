# AGLA Calculator · Calculadora GAAL

PWA de Geometria Analítica e Álgebra Linear, sem dependências, preparado para a Microsoft Store.
Cópia enxuta de `calculadora-gaal`, sem o seletor de exercícios e com interface em português e inglês.

## Acesso online

A calculadora está disponível em <https://lsbjordao.github.io/agla-calc/>.
Cada atualização enviada à branch `main` é publicada automaticamente pelo GitHub Pages.

## Idioma

- Seletor **PT · EN** no canto superior direito. A escolha fica salva em `localStorage` (`gaal-lang-v1`). Ao trocar, a página recarrega e mantém o modo, a operação e os dados digitados.
- Sem escolha salva, o app usa português quando o sistema está em português e inglês nos demais casos.
- Nome exibido: **AGLA Calculator** (EN) e **Calculadora GAAL** (PT). O `manifest.webmanifest` usa o nome em inglês.
- Os motores de cálculo (`src/*.js`) continuam escrevendo em português. A tradução acontece só na apresentação: `src/i18n.js` passa cada texto exibido por `tr()`, que consulta `src/i18n-en.js` (frases exatas e modelos com lacunas `{0}`, `{1}`…).
- **Ao criar ou alterar uma mensagem em português**, acrescente a frase correspondente em `src/i18n-en.js`. Sem ela, o texto aparece em português também na interface em inglês. `tests/i18n.test.mjs` verifica as lacunas e os rótulos dos modos.

## Tema claro e escuro

- O botão com ícone de lua ou sol, ao lado de **PT · EN**, alterna entre claro e escuro. A escolha fica salva em `localStorage` (`gaal-theme-v1`). Sem escolha salva, o app segue o tema do sistema.
- `src/theme-init.js` aplica o tema no `<head>`, antes da primeira pintura, para a página não piscar clara no escuro.
- O escuro segue o do Windows 11: fundo `#202020`, superfícies elevadas mais claras e destaque `#60cdff` com texto preto. As regras ficam em `dark.css`, **gerado** a partir de `style.css`. Ao mudar uma cor em `style.css`, rode `node scripts/build-dark-css.mjs`. `tests/theme.test.mjs` falha se `dark.css` ficar desatualizado e confere o contraste das combinações principais.
- Os gráficos (SVG e canvas) trocam as cores por `themeColor()`, de `src/theme.js`. Uma cor nova num gráfico precisa de uma entrada em `DARK_PLOT_COLORS`; o teste acusa a falta.

## Análise Gráfica

Em **Gráficos → Análise Gráfica** (`?mode=graphical-analysis`), adicione equações ou pontos para explorá-los no mesmo plano. Por exemplo, `y=mx+b`, `x^2+y^2=4` e `P=(a,b)` criam controles compartilhados para os parâmetros de uma letra. Retas e cônicas aceitam multiplicação implícita e os dois membros, como `8y^2+32y=2x+8`. Funções explícitas como `y=sin(x)` e `y=1/x` também são desenhadas. Use ponto nos decimais.

- Cada parâmetro tem slider e campo numérico. Em **Configurar**, ajuste limites e incremento.
- Em **Propriedades aproximadas**, veja os elementos de uma cônica e escolha quais desenhar. **Abrir em Cônicas** leva os coeficientes numéricos para o modo Cônicas sem apagar a cena.
- Interseções reta–reta, reta–cônica e circunferência–circunferência, e a distância ponto–reta, são calculadas numericamente, com a equação substituída e o discriminante quando houver.
- Arraste para deslocar e use a roda para zoom. A cena fica salva em `localStorage` (`gaal-graphical-analysis-v1`).

Ainda não há interseção entre cônicas arbitrárias, equações implícitas não quadráticas nem curvas paramétricas. A aba veio de `calculadora-gaal` sem o botão **Explorar graficamente** do banco de exercícios, que não existe aqui. O motor (`src/graphical-analysis.js`) escreve em português e a interface (`src/graphical-analysis-ui.js`) traduz pelo `tr()`.

## Busca

A busca (Ctrl+K) aceita termos em PT e EN. As palavras-chave dos exercícios removidos foram mantidas em `src/operation-search.js` (`exerciseTerms`), sem enunciados nem números de questão, para que continuem levando às operações certas.

## Desenvolvimento

```bash
npm start   # http://localhost:8000
npm test
```

A versão aparece discretamente no pé da barra lateral e vem de `src/version.js`. Ao publicar uma nova versão, troque o número em três lugares: `src/version.js`, o nome do cache em `sw.js` (`agla-shell-vX.Y.Z`) e `desktop/package.json` (`cd desktop && npm version X.Y.Z --no-git-tag-version`). `tests/version.test.mjs` falha se os três divergirem. Inclua no cache qualquer arquivo novo. Sem a troca do nome do cache, quem já abriu o app continua vendo a versão antiga. `tests/service-worker.test.mjs` falha se um módulo de `src/` ficar fora da lista; a troca do nome continua manual.

`?mode=<modo>` abre o app direto num modo (por exemplo `?mode=matrices`). Os `shortcuts` do manifest usam esse parâmetro. As capturas do manifest ficam em `assets/screenshots/` (wide 1280×800, narrow 540×960, interface em inglês). Se a interface mudar, refaça as capturas.

## Publicação na Microsoft Store

1. Publique o site em HTTPS, por exemplo no GitHub Pages (`.nojekyll` já está incluído).
2. A URL da política de privacidade é `<site>/privacy.html`.
3. Em <https://www.pwabuilder.com>, informe a URL, confira o relatório do manifest e gere o pacote **Windows**. Use o Package ID, o Publisher e o Publisher display name do Partner Center.
4. No Partner Center, reserve o nome **AGLA Calculator** como "Aplicativo MSIX ou PWA". Opcionalmente, crie a listagem em pt-BR como "Calculadora GAAL". Depois envie o `.msixbundle` gerado, com capturas de tela, descrição e categoria Educação.

### Alternativa: pacote Electron (sem o PWA Builder)

A pasta `desktop/` embala o mesmo app web no Electron e gera pacotes `.appx` (x64 e arm64) para o mesmo produto do Partner Center. Use quando o empacotamento do PWA Builder estiver fora do ar.

- O `electron-builder` só gera AppX no Windows. Por isso o pacote é feito pelo workflow **Build Microsoft Store package (Electron)** (`.github/workflows/store-appx.yml`), que roda numa máquina Windows do GitHub Actions.
- Em **Actions → Build Microsoft Store package (Electron) → Run workflow**, informe os três valores de **Partner Center → Gerenciamento de produto → Identidade do produto**: `Package/Identity/Name`, `Package/Identity/Publisher` (começa com `CN=`) e `Package/Properties/PublisherDisplayName`. Ao terminar, baixe o artefato `agla-calculator-store-packages` e envie os dois `.appx` no Partner Center. A Store assina os pacotes, sem precisar de certificado.
- A versão do pacote vem de `desktop/package.json` (`1.0.1` vira `1.0.1.0`). Cada novo envio precisa de uma versão maior. Para trocar depois pelo pacote PWA no mesmo produto, gere o pacote PWA com uma versão maior que a do Electron.
- Os arquivos do app são copiados da raiz por `desktop/scripts/copy-web.mjs` e servidos pelo esquema `app://`. Os ícones dos blocos ficam em `desktop/build/appx/` e foram gerados pela API de imagens do PWA Builder a partir de `assets/icon-512.png`.
- O `main.js` remove o menu padrão do Electron e, com ele, os atalhos de zoom. Por isso o zoom é refeito em `desktop/zoom.js`: **Ctrl +**, **Ctrl −**, **Ctrl 0** e **Ctrl + roda do mouse**, de 50 % a 300 %. O nível fica salvo em `zoom.json`, na pasta de dados do app. Todo arquivo exigido pelo `main.js` precisa estar em `files` no `electron-builder.config.cjs`; `tests/desktop-zoom.test.mjs` confere.
- Para testar localmente: `cd desktop && npm install && npm start`.

## Linux (Flatpak)

O Flatpak usa o mesmo `desktop/main.js` e os mesmos arquivos web do pacote da Store; só muda a embalagem. Os arquivos ficam em `flatpak/`:

- `io.github.lsbjordao.agla-calc.yml`: manifesto. Baixa o Electron pronto para Linux (x86_64 e aarch64), na mesma versão de `desktop/package.json`, e põe o app em `resources/app`. Usa a base `org.electronjs.Electron2.BaseApp` e não precisa de `npm` nem de rede.
- `io.github.lsbjordao.agla-calc.desktop` e `io.github.lsbjordao.agla-calc.metainfo.xml`: atalho e metadados da loja (descrição em PT e EN, capturas, versões).

O ID `io.github.lsbjordao.agla-calc` segue a regra do Flathub para `io.github`: corresponde ao repositório `github.com/lsbjordao/agla-calc` (com `agla_calc` o verificador do Flathub procura um repositório que não existe). Ele aparece também em `desktopName`, no `desktop/package.json`, para o Linux associar a janela ao ícone. O pacote da Store tem a identidade própria do Partner Center. O repositório se chamava `MS-Gaal-Calc` e foi renomeado para o ID não carregar o "MS".

Para montar e testar localmente (o builder roda no próprio sandbox e não enxerga o `/tmp` do sistema, por isso as pastas ficam em `~/.cache`):

```bash
flatpak install --user flathub org.flatpak.Builder org.freedesktop.Sdk//26.08 org.electronjs.Electron2.BaseApp//26.08
flatpak run org.flatpak.Builder --user --install --force-clean --state-dir=$HOME/.cache/agla-flatpak/state $HOME/.cache/agla-flatpak/build flatpak/io.github.lsbjordao.agla-calc.yml
flatpak run io.github.lsbjordao.agla-calc
```

O manifesto monta a partir da pasta local. **A cada nova versão:**

1. Acrescente um `<release>` no topo de `<releases>` no `metainfo.xml` (`tests/version.test.mjs` confere).
2. Faça commit, crie a tag `vX.Y.Z` e envie (`git push origin vX.Y.Z`).
3. O workflow abaixo anexa os pacotes `.flatpak` à release da tag.

Ao trocar a versão do Electron em `desktop/package.json`, troque também as duas URLs e os `sha256` no manifesto (estão em `SHASUMS256.txt`, na página da versão do Electron).

### Pacote `.flatpak` nas Releases

O workflow **Build Flatpak bundle (Linux)** (`.github/workflows/flatpak-bundle.yml`) roda a cada tag `vX.Y.Z`. Ele monta `agla-calculator-x86_64.flatpak` e `agla-calculator-aarch64.flatpak` (no runner ARM gratuito do GitHub) e os anexa à release da tag, criando a release se ela ainda não existir. Quem usa Linux instala com `flatpak install --user agla-calculator-x86_64.flatpak`; o runtime vem do Flathub. Pela aba Actions dá para rodar à mão e, com `release_tag`, anexar os pacotes a uma release já existente.

### Flathub

O Flathub não aceita manifesto escrito ou assistido por IA nem pull request de envio aberto por IA, e exige declarar o código gerado por IA no app ([política](https://docs.flathub.org/docs/for-app-authors/requirements#generative-ai-policy)). O envio, se for feito, é manual: manifesto próprio, pull request contra o branch `new-pr` de `flathub/flathub` e respostas aos revisores.

## Licença

MIT. Veja `LICENSE`.
