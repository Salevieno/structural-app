# Backend FEM — guia de desenvolvimento

## O que é este backend?

Este diretório contém o núcleo computacional de uma aplicação desktop de análise estrutural pelo Método dos Elementos Finitos (MEF/FEM). O front-end permite construir e visualizar a estrutura; este backend interpreta os dados segundo regras de engenharia, valida o modelo, monta o problema matemático, executa a análise e devolve resultados.

A aplicação é inicialmente um único produto desktop:
- **Front-end:** Svelte + TypeScript + Vite.
- **Desktop/IPC:** Tauri.
- **Domínio e cálculo:** Rust.
- **Persistência:** sem banco de dados no início; arquivos locais poderão ser definidos posteriormente.

O backend deve funcionar e ser testável sem abrir a interface. A lógica FEM não pode depender de Tauri, Svelte, Three.js ou HTML. Tauri será somente um adaptador que chama a biblioteca Rust.

## Responsabilidades

1. Receber solicitações segundo um contrato JSON versionado.
2. Desserializar e validar os dados.
3. Construir a representação interna da estrutura.
4. Identificar os graus de liberdade (DOFs) globais ativos.
5. Validar conectividade, propriedades, cargas, apoios e compatibilidade.
6. Calcular contribuições elementares.
7. Transformar contribuições locais para o sistema global quando necessário.
8. Montar matriz global de rigidez esparsa e vetor de forças.
9. Aplicar condições de contorno e deslocamentos prescritos.
10. Resolver o sistema e recuperar resultados.
11. Devolver resposta JSON estruturada, com sucesso ou diagnóstico de erro.

O backend não desenha a estrutura, não implementa regras de interação visual e não inventa unidades/formulações. Enquanto o solver não estiver implementado, `run_analysis` devolve um mock do fixture de resultados para validar a integração do front-end; esses valores não são uma análise real.

## Domínio e elementos iniciais

A ordem inicial é intencional:
1. **Treliça 1D:** primeiro elemento para validar domínio, DOFs, rigidez, montagem e solução.
2. **Chapa retangular simples de 4 nós:** primeiro elemento bidimensional, implementado logo após a treliça. O nome/forma não define a teoria de placa. A formulação, DOFs, orientação, integração, cargas e benchmarks precisam ser aprovados antes de implementar a matriz.
3. Vigas e outras famílias de chapa/laje ficam para etapas posteriores.

Não implementar todo o catálogo de elementos de uma vez.

## Conceitos fundamentais

### Estrutura (`structure`)
`structure` representa a estrutura física: nós, elementos, materiais, seções, cargas, deslocamentos prescritos, apoios e atribuições. O módulo raiz chama-se `structure.rs`, **não** `model.rs`.

A estrutura não armazena matriz global montada, estado temporário de solução ou resultados.

### Elementos
Cada família tem formulação própria. Um elemento conhece conectividade, DOFs locais, propriedades exigidas, matriz de rigidez local, vetor equivalente de cargas e recuperação de resultados. Não monta diretamente a matriz global.

### Graus de liberdade
Não impor seis DOFs a todo nó. O mapa global de DOFs deve ser central e derivado das formulações. Um elemento sem resistência em uma componente não deve receber rigidez artificial. DOFs locais (por exemplo, axial) não podem ser confundidos com X/Y/Z globais sem transformação geométrica explícita.

### Montagem e solver
A montagem agrega contribuições em matriz esparsa e vetores globais. O solver recebe o sistema numérico e não conhece treliças, chapas ou vigas. Mantenha uma interface para permitir trocar a biblioteca numérica sem alterar formulações.

### Validação
Separar validação de formato (JSON/tipos/campos) de validação de engenharia (conectividade, DOFs, estabilidade, propriedades, apoios). Uma estrutura visualmente válida pode ser inválida para análise.

## Comunicação com o front-end

O contrato planejado está em [`docs/DATA_CONTRACTS.md`](docs/DATA_CONTRACTS.md); o documento indica no início o formato realmente em uso. JSON usa **camelCase**, pois essa é a convenção do front-end. Rust pode usar `snake_case` internamente com Serde (`rename_all = "camelCase"`).

Envelope planejado: `contractVersion`, `requestId`, `operation`, `payload`. A resposta repete versão e ID e contém `status`, `result`, `errors` e `warnings`. Não mantenha contratos paralelos camelCase/snake_case. Se o estado interno do front-end divergir, crie um adaptador explícito na fronteira.

## Organização atual

```text
backend/
├── Cargo.toml
├── build.rs
├── tauri.conf.json          # janela, build e empacotamento
├── capabilities/            # permissões da janela principal
├── icons/
├── input.json               # exemplo de solicitação, usado nos testes
├── src/
│   ├── main.rs              # inicia a aplicação Tauri
│   ├── lib.rs               # comandos IPC, resultado mock e testes
│   ├── structure.rs, structure/   # esqueleto: nós, elementos, materiais, seções, cargas, apoios
│   ├── elements.rs, elements/     # esqueleto: treliça, chapa e viga
│   ├── assembly.rs, assembly/     # esqueleto: mapa de DOFs, rigidez e vetor de cargas
│   ├── solver.rs, solver/         # esqueleto: solver linear
│   └── analysis.rs, analysis/     # esqueleto: orquestração e resultados
└── docs/
```

Os arquivos marcados como esqueleto estão **vazios de propósito**: servem de referência para a organização planejada em [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md). Eles ainda não são declarados em `lib.rs` e, portanto, não são compilados. Preencha e declare cada módulo na etapa do [`docs/ROADMAP.md`](docs/ROADMAP.md) que o utilizar. Os módulos `protocol` e `error`, também planejados, ainda não têm arquivo. Não crie outros arquivos vazios. Quando um módulo crescer, ele poderá declarar submódulos usando `structure.rs` + diretório `structure/`, por exemplo. `mod.rs` não é obrigatório.

As regras de trabalho para colaboradores e agentes de IA estão em [`../AGENTS.md`](../AGENTS.md).

## Integração atual

O executável inicia a aplicação Tauri 2; `lib.rs` registra os comandos IPC. O protótipo CLI anterior foi removido. Para a integração atual, `run_analysis` devolve um mock baseado em `frontend/docs/structural-results-example.json` e adapta os IDs/posições dos nós à solicitação. O resultado serve apenas para validar o fluxo do front-end e não é calculado pelo solver, que ainda não está implementado.
