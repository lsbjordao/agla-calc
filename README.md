# AGLA Calculator · Calculadora GAAL

[English](#english) | [Português (Brasil)](#português-brasil)

## English

AGLA Calculator is a free, open-source calculator for analytic geometry and linear algebra. It shows intermediate calculation steps and lets you explore mathematical objects in two and three dimensions.

Designed for university students and teachers, it brings together tools for working with vectors, matrices, linear systems, lines, planes and conic sections.

**[Open in your browser](https://lsbjordao.github.io/agla-calc/)** · **[Get it from the Microsoft Store](https://apps.microsoft.com/detail/9p5jbktgdqxd)** · **[Practice questions](https://lsbjordao.github.io/gaal-questoes/)**

The interface is available in English and Brazilian Portuguese, with light and dark themes. Once installed and loaded, the application can also be used offline.

### Features

- **Vectors:** vector operations and problems involving parameters and constraints.
- **Matrices:** determinants, inverses and other matrix operations, with exact results where applicable.
- **Linear systems:** solve and analyze systems of equations, following the calculation steps.
- **Analytic geometry:** work with points, distances, lines and planes.
- **Conic sections:** explore circles, parabolas, ellipses and hyperbolas and their geometric properties, or find the equation from given elements such as center, focus and vertex.
- **2D and 3D graphs:** visualize results and explore geometric relationships.
- **Standard and scientific calculators:** perform everyday calculations within the same application.

Several modes include an **Example** button with sample inputs to help you get started.

To practice, see the [question bank](https://lsbjordao.github.io/gaal-questoes/): questions with solutions, in Portuguese and English. Many of them open in the calculator with the data already filled in.

**Trace and element relationships** under Matrices with conditions solves linear constraints on matrix entries, including `trace(A)` and one-based references like `A[1,2]`. B may be a matrix or a constant multiple of A or its transpose. It reports inconsistent or insufficient conditions instead of choosing arbitrary values.

**Analyze two lines** under Lines and planes accepts symmetric or parametric equations in 2D or 3D. It reports the relative position, intersection, angle and orthogonality, and optionally evaluates a polynomial at a unique intersection. Skew lines with orthogonal direction vectors are not called perpendicular.

### Screenshots

#### Conic sections

Classify a conic section, examine its properties and see its graph.

![Conic section analysis](assets/screenshots/wide-conics.png)

#### Matrices

Calculate a matrix inverse and follow the solution using exact fractions.

![Matrix inverse calculation](assets/screenshots/wide-inverse-matrix.png)

#### 3D geometry

Explore planes and other spatial objects in an interactive graph.

![Interactive 3D plane](assets/screenshots/wide-plane-3d.png)

### Graphical analysis

The **Graphs → Graphical Analysis** mode lets you plot points, lines, functions and conic sections together. Try entering:

```text
y = mx + b
x^2 + y^2 = 4
P = (a,b)
```

Adjust the parameters to see how the objects change. Pan and zoom around the Cartesian plane, examine supported intersections and explore approximate geometric properties.

[Open Graphical Analysis](https://lsbjordao.github.io/agla-calc/?mode=graphical-analysis)

Not all equation types or intersections are supported. Some graphical properties are calculated numerically and displayed as approximations.

### Getting started

1. Open the calculator or install the application.
2. Choose a mode from the sidebar, such as **Vectors**, **Matrices**, **Linear Systems** or **Conics**.
3. Enter your values or select **Example** to try an operation.
4. Select **Calculate** to see the result, calculation steps and graph, where available.

Use **Ctrl+K** to search for operations, **PT / EN** to switch languages, and the sun or moon icon to change the theme.

### Download and installation

| Platform | Access |
| --- | --- |
| Web | [Open AGLA Calculator](https://lsbjordao.github.io/agla-calc/) |
| Windows | [Microsoft Store](https://apps.microsoft.com/detail/9p5jbktgdqxd) |
| Linux | [Flatpak package](https://github.com/lsbjordao/agla-calc/releases/latest) ([how to install](#installing-on-linux)) |

The web application can also be installed as a PWA in supported browsers. Linux Flatpak packages are distributed through this repository; AGLA Calculator is not published on Flathub.

#### Installing on Linux

The package works on any distribution with Flatpak. Run the commands below in a terminal.

1. **Install Flatpak**, if you do not have it yet. Fedora already includes it.

   ```bash
   sudo apt install flatpak      # Debian, Ubuntu, Linux Mint
   sudo pacman -S flatpak        # Arch, Manjaro
   ```

   If you have just installed Flatpak, log out and back in so that new applications appear in the menu.

2. **Add Flathub.** The calculator itself is not there, but the runtime it needs is.

   ```bash
   flatpak remote-add --user --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
   ```

3. **Download and install the calculator** (about 90 MB, plus the runtime the first time).

   ```bash
   wget https://github.com/lsbjordao/agla-calc/releases/latest/download/agla-calculator-x86_64.flatpak
   flatpak install --user ./agla-calculator-x86_64.flatpak
   ```

   On ARM computers, replace `x86_64` with `aarch64` in both commands. If you are not sure which one you have, run `uname -m`.

4. **Open it** from the applications menu as **AGLA Calculator**, or run:

   ```bash
   flatpak run io.github.lsbjordao.agla-calc
   ```

**To update**, delete the old file, download the new one and repeat step 3. `flatpak update` does not update the calculator, because it is not on Flathub.

**To uninstall**, run `flatpak uninstall --user io.github.lsbjordao.agla-calc`.

**Links that open the calculator** (`agla://`) work from version 1.1.0 onwards. To test, run the command below: the calculator should open with a determinant equal to 5.

```bash
xdg-open 'agla://matrices/det?v=1&a=2%2C1%3B1%2C3&run=1'
```

### About the project

AGLA Calculator is maintained by **Lucas Sá Barreto Jordão** as an educational resource for studying and exploring analytic geometry and linear algebra.

The source code is open for inspection and contributions. Suggestions, bug reports and examples of incorrect results are welcome in the [Issues](https://github.com/lsbjordao/agla-calc/issues) section.

AI tools assisted the development of this project. The application is still evolving, and results used in academic work or critical applications should be independently verified.

### Contributing

To run the application locally, install Python 3 and Node.js, then run the following commands from the repository directory:

```bash
npm start
```

Open `http://localhost:8000`. To run the automated tests, use `npm test`.

The experimental deep-link implementation, supported operations and known platform limitations are described in [the protocol documentation](docs/agla-uri-protocol.md).

### License

Released under the [MIT License](LICENSE).

---

## Português (Brasil)

[English](#english) | **Português (Brasil)**

**Geometria Analítica e Álgebra Linear, da conta ao gráfico.**

A AGLA Calculator é uma calculadora gratuita e de código aberto para estudar e trabalhar com Geometria Analítica e Álgebra Linear. Além de apresentar resultados, ela mostra etapas da resolução e permite visualizar objetos matemáticos em duas e três dimensões.

Foi pensada especialmente para estudantes e professores do ensino superior, mas pode ser usada por qualquer pessoa que precise explorar vetores, matrizes, sistemas lineares, retas, planos e cônicas.

**[Abrir a calculadora no navegador](https://lsbjordao.github.io/agla-calc/)** · **[Instalar pela Microsoft Store](https://apps.microsoft.com/detail/9p5jbktgdqxd)** · **[Questões para estudo](https://lsbjordao.github.io/gaal-questoes/)**

A interface está disponível em **português e inglês**, com temas claro e escuro. Depois de carregada e instalada, a aplicação também pode ser usada sem conexão à internet.

### O que você pode fazer

- **Vetores:** realizar operações vetoriais e trabalhar com condições envolvendo parâmetros.
- **Matrizes:** calcular determinantes, inversas e outras operações de Álgebra Linear, incluindo resultados exatos quando aplicável.
- **Sistemas lineares:** resolver e analisar sistemas, acompanhando as etapas de cálculo.
- **Geometria analítica:** estudar pontos, distâncias, retas e planos.
- **Cônicas:** investigar circunferências, parábolas, elipses e hipérboles, com suas propriedades e representações, ou encontrar a equação a partir de elementos dados, como centro, foco e vértice.
- **Gráficos 2D e 3D:** visualizar resultados e explorar relações geométricas.
- **Calculadora padrão e científica:** realizar operações usuais sem sair da aplicação.

As operações disponíveis variam conforme o modo selecionado. Há botões de **Exemplo** em diversos modos para começar com valores preenchidos.

Para praticar, use o [banco de questões](https://lsbjordao.github.io/gaal-questoes/): questões com solução, em português e inglês. Muitas delas abrem na calculadora com os dados já preenchidos.

Em **Matrizes com condições → Traço e relações entre elementos**, informe condições lineares como `trace(A)=9` e `A[1,1]=2*A[2,2]`. Os índices começam em 1; B pode ser uma matriz ou um múltiplo constante de A ou de sua transposta. Condições inconsistentes ou insuficientes são informadas.

Em **Retas e planos → Analisar duas retas**, informe equações simétricas ou paramétricas em 2D ou 3D. A operação mostra posição relativa, interseção, ângulo e ortogonalidade, e pode avaliar um polinômio no ponto de interseção único. Retas reversas com diretores ortogonais não são chamadas de perpendiculares.

### Conheça a interface

#### Cônicas

Identifique uma cônica, examine seus elementos e acompanhe sua representação no plano.

![Análise de cônicas na AGLA Calculator](assets/screenshots/wide-conics.png)

#### Matrizes

Calcule a inversa de uma matriz e acompanhe a resolução, inclusive com frações exatas.

![Cálculo de matriz inversa](assets/screenshots/wide-inverse-matrix.png)

#### Geometria em 3D

Visualize planos e outros objetos espaciais em um gráfico interativo.

![Visualização tridimensional de um plano](assets/screenshots/wide-plane-3d.png)

### Análise Gráfica: experimente no plano cartesiano

O modo **Gráficos → Análise Gráfica** permite reunir pontos, retas, funções e cônicas no mesmo plano. Você pode, por exemplo, inserir:

```text
y = mx + b
x^2 + y^2 = 4
P = (a,b)
```

Quando uma expressão contém parâmetros, é possível variar seus valores e observar o efeito no gráfico. Você também pode mover o plano, ajustar o zoom e examinar interseções e propriedades aproximadas nas situações suportadas.

**[Abrir diretamente a Análise Gráfica](https://lsbjordao.github.io/agla-calc/?mode=graphical-analysis)**

*Observação:* a análise gráfica não resolve todos os tipos de equação ou interseção; algumas propriedades são calculadas numericamente e apresentadas como aproximações.

### Como usar

1. Abra a [calculadora online](https://lsbjordao.github.io/agla-calc/) ou instale o aplicativo.
2. Escolha um modo no menu lateral, como **Vetores**, **Matrizes**, **Sistemas lineares** ou **Cônicas**.
3. Informe os valores solicitados, ou selecione **Exemplo** para conhecer uma operação.
4. Clique em **Calcular** para ver o resultado e, quando disponível, a resolução e o gráfico.

Para localizar uma operação, use a busca no canto superior direito ou pressione **Ctrl+K**. Os botões **PT / EN** alternam o idioma, e o ícone de sol ou lua muda o tema.

### Onde acessar

| Plataforma | Acesso |
| --- | --- |
| **Navegador** | [Usar a AGLA Calculator](https://lsbjordao.github.io/agla-calc/) |
| **Windows** | [Instalar pela Microsoft Store](https://apps.microsoft.com/detail/9p5jbktgdqxd) |
| **Linux** | [Baixar o pacote Flatpak](https://github.com/lsbjordao/agla-calc/releases/latest) ([como instalar](#instalação-no-linux)) |

No navegador, também é possível instalar o aplicativo como PWA quando essa opção estiver disponível. No Linux, os pacotes Flatpak são distribuídos pelo próprio repositório; **a AGLA Calculator não está publicada no Flathub**.

#### Instalação no Linux

O pacote funciona em qualquer distribuição com Flatpak. Execute os comandos abaixo em um terminal.

1. **Instale o Flatpak**, se ainda não tiver. O Fedora já vem com ele.

   ```bash
   sudo apt install flatpak      # Debian, Ubuntu, Linux Mint
   sudo pacman -S flatpak        # Arch, Manjaro
   ```

   Se acabou de instalar o Flatpak, encerre a sessão e entre de novo para que os novos aplicativos apareçam no menu.

2. **Adicione o Flathub.** A calculadora não está lá, mas o ambiente de execução (*runtime*) de que ela precisa está.

   ```bash
   flatpak remote-add --user --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
   ```

3. **Baixe e instale a calculadora** (cerca de 90 MB, mais o runtime na primeira vez).

   ```bash
   wget https://github.com/lsbjordao/agla-calc/releases/latest/download/agla-calculator-x86_64.flatpak
   flatpak install --user ./agla-calculator-x86_64.flatpak
   ```

   Em computadores ARM, troque `x86_64` por `aarch64` nos dois comandos. Se não souber qual é o seu, execute `uname -m`.

4. **Abra** pelo menu de aplicativos, com o nome **Calculadora GAAL**, ou execute:

   ```bash
   flatpak run io.github.lsbjordao.agla-calc
   ```

**Para atualizar**, apague o arquivo antigo, baixe o novo e repita o passo 3. O comando `flatpak update` não atualiza a calculadora, porque ela não está no Flathub.

**Para desinstalar**, execute `flatpak uninstall --user io.github.lsbjordao.agla-calc`.

**Links que abrem a calculadora** (`agla://`) funcionam a partir da versão 1.1.0. Para testar, execute o comando abaixo: a calculadora deve abrir com um determinante igual a 5.

```bash
xdg-open 'agla://matrices/det?v=1&a=2%2C1%3B1%2C3&run=1'
```

### Sobre o projeto

A AGLA Calculator é um projeto independente, desenvolvido e mantido por **Lucas Sá Barreto Jordão**, com a proposta de reunir operações comuns de Geometria Analítica e Álgebra Linear em uma ferramenta de consulta, estudo e exploração visual.

O código-fonte está disponível para consulta e contribuição. Sugestões, relatos de erros e exemplos de resultados incorretos podem ser enviados pela seção [Issues](https://github.com/lsbjordao/agla-calc/issues).

O desenvolvimento contou com assistência de ferramentas de inteligência artificial. O projeto segue em evolução, e resultados usados em trabalhos acadêmicos ou aplicações críticas devem ser verificados independentemente.

### Para quem deseja contribuir

Para executar uma cópia local, tenha Python 3 instalado e rode, na pasta do projeto:

```bash
npm start
```

Depois, acesse `http://localhost:8000`. Para executar os testes automatizados, use `npm test` (é necessário ter Node.js instalado).

A implementação experimental de deep links, as operações disponíveis e as limitações de plataforma estão na [documentação do protocolo](docs/agla-uri-protocol.md).

Os arquivos da aplicação, testes e configurações de empacotamento estão disponíveis neste repositório.

### Licença

Distribuído sob a licença **MIT**. Consulte o arquivo [LICENSE](LICENSE).
