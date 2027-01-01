# Arquitetura do front-end

## 1. Visão geral

Uma única aplicação desktop, com tecnologias diferentes em camadas:

- Svelte + TypeScript: interface.
- Tauri: empacotamento desktop e comunicação entre UI e backend.
- Rust: domínio estrutural, orquestração da análise e integração com o solver.
- Solver esparso (ainda não implementado): CHOLMOD é a primeira opção (D-002 em `DECISIONS.md`); a escolha final está pendente no backend (P-005 em `../../backend/docs/DECISIONS.md`).

O front-end comunica com o backend por serviços Tauri e não simula análises por conta própria. No navegador, sem runtime Tauri, a análise permanece indisponível. Enquanto não houver solver, é o backend que devolve um resultado mock.

Comandos de desenvolvimento: `npm run dev`/`npm run build` para o Vite e `npm run tauri -- dev` para iniciar a aplicação desktop Tauri 2. A configuração desktop fica em `../backend/tauri.conf.json`.

## 2. Organização do front-end

```
frontend/src/
├── main.ts                    # ponto de entrada
├── App.svelte                 # layout, estado do modelo e fluxos da interface
├── app.css
└── lib/
    ├── domain/                # tipos do modelo, malha, GDL, prontidão e visualização de resultados
    ├── logging/               # API central de logs
    ├── services/
    │   ├── analysis/          # contrato e serviço de análise
    │   ├── modelExport/       # gravação do modelo em JSON
    │   ├── modelImport/       # leitura e validação de modelos
    │   ├── resultsImport/     # leitura e validação de resultados
    │   └── tauri/             # diagnóstico IPC
    └── viewport/              # cena Three.js, vistas e plano de trabalho
```

`App.svelte` ainda concentra layout, estado e formulários. Ao evoluir uma área, extraia a parte correspondente para `components/` ou `state/`, sem criar diretórios vazios antecipadamente.

## 3. Responsabilidades

- `components/` (ainda não criado): componentes visuais reutilizáveis; não implementar regras FEM aqui.
- `viewport/`: cena 3D, câmera, grid, seleção e representação visual.
- `domain/`: tipos de domínio provisórios e validações do modelo, independentes da UI.
- `state/` (ainda não criado): estado compartilhado do modelo, seleção, ferramentas e operações.
- `services/`: portas para backend, importação/exportação e operações assíncronas.
- `logging/`: API central e destinos dos logs.

## 4. Dependências e fronteiras

- Componentes dependem de serviços/estado e tipos de domínio, não de implementações nativas Tauri diretamente.
- Serviços encapsulam o IPC e validam as respostas do backend; não há fallback simulado para análise.
- O viewport recebe dados de modelo e seleção e emite intenções/eventos; não deve ser dono da verdade do modelo.
- Validação não deve depender de componentes Svelte.
- Logging deve ser chamado por serviços e fluxos de domínio, com componentes registrando apenas eventos de interação úteis.
- Backend/solver é a autoridade para validações matemáticas e análise estrutural.
- Front-end pode validar completude básica para UX, mas não substitui a validação do backend.

## 5. Interfaces provisórias

Portas em uso ou previstas:

- `ModelService`: criar/editar modelo e obter estado do modelo.
- `AnalysisService`: validar e iniciar análise; acompanhar progresso; receber resultados.
- `ResultsImportService`: selecionar, ler e validar arquivo de resultados.
- `Logger`: registrar eventos estruturados.

Os contratos de modelo e resultados continuam provisórios. O contrato de transporte em uso está definido pelos tipos em `src/lib/services/analysis/contracts.ts` e `src/lib/services/resultsImport/index.ts`; ele não define formulações nem resultados de engenharia.

### Etapa 8 — análise

O serviço Tauri fica em `src/lib/services/analysis/`; `src/lib/services/tauri/` encapsula o diagnóstico IPC. A inicialização valida a resposta do comando `backend_diagnostic`. A análise chama `run_analysis` e valida o documento de resultados; o backend atual ainda não contém solver e retorna um resultado mock, usado apenas para validar a integração da interface. Progresso e cancelamento não são exibidos porque o backend não os suporta.

## 6. Estado da aplicação

Manter separados:
- modelo estrutural;
- seleção atual;
- ferramenta ativa;
- configurações do viewport (câmera, grid, snap, plano de trabalho);
- estado da análise;
- resultados atuais e origem deles;
- mensagens/logs.

Evitar guardar todo o estado em `App.svelte` ou duplicar a mesma informação em componentes diferentes.
