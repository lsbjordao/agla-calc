# AGLA Calculator

**English** | [Português (Brasil)](README.pt-BR.md)

AGLA Calculator is a free, open-source calculator for analytic geometry and linear algebra. It shows intermediate calculation steps and lets you explore mathematical objects in two and three dimensions.

Designed for university students and teachers, it brings together tools for working with vectors, matrices, linear systems, lines, planes and conic sections.

**[Open in your browser](https://lsbjordao.github.io/agla-calc/)** · **[Get it from the Microsoft Store](https://apps.microsoft.com/detail/9p5jbktgdqxd)**

The interface is available in English and Brazilian Portuguese, with light and dark themes. Once installed and loaded, the application can also be used offline.

## Features

- **Vectors:** vector operations and problems involving parameters and constraints.
- **Matrices:** determinants, inverses and other matrix operations, with exact results where applicable.
- **Linear systems:** solve and analyze systems of equations, following the calculation steps.
- **Analytic geometry:** work with points, distances, lines and planes.
- **Conic sections:** explore circles, parabolas, ellipses and hyperbolas and their geometric properties.
- **2D and 3D graphs:** visualize results and explore geometric relationships.
- **Standard and scientific calculators:** perform everyday calculations within the same application.

Several modes include an **Example** button with sample inputs to help you get started.

## Screenshots

### Conic sections

Classify a conic section, examine its properties and see its graph.

![Conic section analysis](assets/screenshots/wide-conics.png)

### Matrices

Calculate a matrix inverse and follow the solution using exact fractions.

![Matrix inverse calculation](assets/screenshots/wide-inverse-matrix.png)

### 3D geometry

Explore planes and other spatial objects in an interactive graph.

![Interactive 3D plane](assets/screenshots/wide-plane-3d.png)

## Graphical analysis

The **Graphs → Graphical Analysis** mode lets you plot points, lines, functions and conic sections together. Try entering:

```text
y = mx + b
x^2 + y^2 = 4
P = (a,b)
```

Adjust the parameters to see how the objects change. Pan and zoom around the Cartesian plane, examine supported intersections and explore approximate geometric properties.

[Open Graphical Analysis](https://lsbjordao.github.io/agla-calc/?mode=graphical-analysis)

Not all equation types or intersections are supported. Some graphical properties are calculated numerically and displayed as approximations.

## Getting started

1. Open the calculator or install the application.
2. Choose a mode from the sidebar, such as **Vectors**, **Matrices**, **Linear Systems** or **Conics**.
3. Enter your values or select **Example** to try an operation.
4. Select **Calculate** to see the result, calculation steps and graph, where available.

Use **Ctrl+K** to search for operations, **PT / EN** to switch languages, and the sun or moon icon to change the theme.

## Download and installation

| Platform | Access |
| --- | --- |
| Web | [Open AGLA Calculator](https://lsbjordao.github.io/agla-calc/) |
| Windows | [Microsoft Store](https://apps.microsoft.com/detail/9p5jbktgdqxd) |
| Linux | [GitHub Releases](https://github.com/lsbjordao/agla-calc/releases) |

The web application can also be installed as a PWA in supported browsers. Linux Flatpak packages are distributed through this repository; AGLA Calculator is not published on Flathub.

## About the project

AGLA Calculator is maintained by **Lucas Sá Barreto Jordão** as an educational resource for studying and exploring analytic geometry and linear algebra.

The source code is open for inspection and contributions. Suggestions, bug reports and examples of incorrect results are welcome in the [Issues](https://github.com/lsbjordao/agla-calc/issues) section.

AI tools assisted the development of this project. The application is still evolving, and results used in academic work or critical applications should be independently verified.

## Contributing

To run the application locally, install Python 3 and Node.js, then run the following commands from the repository directory:

```bash
npm start
```

Open `http://localhost:8000`. To run the automated tests, use `npm test`.

## License

Released under the [MIT License](LICENSE).
