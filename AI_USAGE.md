# Registro de Uso de IA (`AI_USAGE.md`)

Este documento registra de forma transparente como ferramentas de Inteligência Artificial foram utilizadas durante o desenvolvimento do desafio da Trilha T2 (Processo Seletivo Simplificado — LAISA / Agrifuture Hub / LIAMA — UNIVASF). Ele serve de base para a seção **Declaração de uso de IA** do `README.md`.

## Ferramentas utilizadas
- **Google Antigravity** (assistente de programação no ambiente de desenvolvimento, com modelo de linguagem Gemini).

---

## Registro por etapa

### Planejamento (Etapas 1 a 5 — Entendimento, Stack, UX, Extras e Plano)
- **O que a IA gerou/propôs:**
  - Levantamento de perguntas de alinhamento sobre o enunciado, disponibilidade do JSON oficial, ambiente local e identidade visual.
  - Comparativo objetivo (prós, contras e esforço) para escolha de stack (HTML/CSS/JS puro + Vite vs. frameworks), biblioteca de gráficos (Chart.js vs. ECharts/Plotly/D3) e carregamento de dados (estático + upload).
  - Proposta de arquitetura de interface (cards de resumo, um gráfico por sensor, faixa segura com pontos destacados, hierarquia de alertas em 3 níveis e responsividade).
  - Seleção de extras relevantes ao contexto agrícola (filtro por período, exportação em CSV compatível com Excel, publicação no GitHub Pages, faixas editáveis com `localStorage`, estatísticas por sensor e filtro de sensores em alerta).
  - Estrutura de pastas modular e ordem de implementação priorizando o mínimo obrigatório.
- **O que eu decidi, ajustei ou defini:**
  - Defini os requisitos do contexto (prazo, necessidade de código simples e compreensível para a entrevista técnica, uso de Node.js e visual limpo criado do zero sem logos).
  - Esclareci a ausência temporária do JSON oficial e de limites pré-definidos no enunciado.
  - Avaliei as opções apresentadas em cada etapa e aprovei a stack, a direção de UX, o pacote de extras e o plano de implementação.

### Passo 1 — Base do projeto e estrutura de pastas
- **O que a IA gerou:**
  - Criação dos arquivos iniciais de configuração (`package.json`, `vite.config.js`, `.gitignore`), instalação das dependências (`vite`, `chart.js`, `chartjs-plugin-annotation`) e criação dos diretórios `public/data`, `src/data`, `src/logic`, `src/ui` e `src/styles`.
  - Criação deste registro inicial em `AI_USAGE.md`.
- **O que eu revisei/ajustei:**
  - Aprovei a estrutura e solicitei seguir com a melhor opção para os dados enquanto o JSON oficial não é disponibilizado.

### Passo 2 — Camada de dados e regras de alerta
- **O que a IA gerou:**
  - `public/data/sensores.json`: arquivo temporário explicitamente marcado como demonstrativo (4 sensores agrícolas, 48 leituras) para viabilizar o desenvolvimento e os testes até a liberação do JSON oficial.
  - `src/data/parser.js`: adaptador/validador flexível capaz de normalizar 3 formatos comuns de séries temporais (agrupado por sensor, lista plana de leituras e tabela por timestamp), descartar registros corrompidos com aviso e inferir faixas iniciais quando o JSON não trouxer limites.
  - `src/logic/alerts.js`: funções puras para classificar leituras (`normal`, `below`, `above`), gerar lista de alertas e calcular estatísticas por sensor (mínimo, máximo, média e % fora da faixa).
  - Verificação automatizada via Node.js nos 3 formatos suportados e em JSON inválido.
- **O que eu revisei/ajustei:**
  - Aprovei o avanço para a camada visual e os gráficos.

### Passo 3 — Interface principal e gráficos (Mínimo Obrigatório)
- **O que a IA gerou:**
  - `index.html`: estrutura semântica em português com cabeçalho, botão de carregamento de JSON, estados de tela (carregamento, erro, vazio) e blocos do painel.
  - `src/styles/tokens.css` e `src/styles/main.css`: design system claro minimalista (paleta orgânica/técnica, cores semânticas apenas para status, números tabulares e layout responsivo mobile-first).
  - `src/ui/charts.js`: gráficos de série temporal com Chart.js e `chartjs-plugin-annotation` (faixa segura sombreada, linhas tracejadas de mínimo/máximo e pontos fora da faixa destacados).
  - `src/ui/render.js`, `src/ui/states.js` e `src/main.js`: renderização segura de banner de alerta, KPIs, cards de sensores, tabela de ocorrências, carregamento do JSON padrão, upload manual e arrastar/soltar (drag-and-drop).
- **O que eu revisei/ajustei:**
  - Aprovei o avanço para a implementação dos extras.

### Passo 4 — Extras de análise e contexto agrícola
- **O que a IA gerou:**
  - `src/logic/filters.js`: filtro por período (início/fim e atalhos adaptados ao intervalo real do JSON) e filtro "Mostrar apenas sensores em alerta".
  - `src/data/storage.js`: persistência das faixas personalizadas de cada sensor no `localStorage` com opção de restauração.
  - `src/logic/csvExport.js`: exportação em CSV de leituras filtradas e de alertas com UTF-8 BOM (`\uFEFF`), separador `;` e vírgula decimal para abertura imediata no Excel em português.
  - `src/ui/charts.js`, `src/ui/render.js`, `src/main.js`, `index.html` e `src/styles/main.css`: barra de filtros e exportação, editor inline de faixa mínima/máxima por sensor, estatística de média nos cards e exportação do gráfico em PNG com fundo branco.
- **O que eu revisei/ajustei:**
  - Aprovei os extras e solicitei seguir para polimento, documentação e commit no repositório.

### Passos 5 e 6 — Polimento, publicação no GitHub Pages e documentação final
- **O que a IA gerou:**
  - Ajustes de acessibilidade e UX: ativação por teclado (`Enter`/`Espaço`) no botão de carregamento de JSON, normalização automática caso o usuário informe `mínimo > máximo` e estilização de botões desabilitados.
  - `.github/workflows/deploy.yml`: pipeline do GitHub Actions para build com Node.js 22 e publicação automática no GitHub Pages.
  - `README.md`: documentação completa em português do Brasil com links, funcionalidades (mínimo e extras), instruções de execução, substituição do JSON oficial, decisões técnicas e declaração de uso de IA.
  - Validação final do build de produção (`npm run build`) e envio do commit inicial para o repositório remoto.
- **O que eu revisei/ajustei:**
  - Solicitei a criação de um arquivo JSON completo para testes de múltiplos cenários e validação local.

### Extra de testes — Dataset completo e refinamento do parser
- **O que a IA gerou:**
  - `public/data/sensores-teste-completo.json`: arquivo de testes com 6 sensores agrícolas, 7 dias de leituras (336 leituras válidas), 1 sensor 100% normal, 1 sensor sem faixa explícita e 2 registros inconsistentes propositais para validar o tratamento de erros.
  - Ajuste em `src/data/parser.js` (`inferDefaultRange`) para não inferir limite mínimo negativo quando todas as medições observadas forem não negativas (ex.: radiação solar).

### Refinamento da tabela de ocorrências de alerta
- **O que eu decidi/solicitei:**
  - Solicitei filtros (Sensor, Ocorrência e Data/Hora) e agrupamento visual diretamente na tabela de **Ocorrências de Alerta**.
- **O que a IA gerou:**
  - `src/logic/filters.js`: funções puras `filterAlerts` e `groupAlerts` (agrupamento por Sensor, Ocorrência ou Data).
  - `index.html`, `src/styles/main.css`, `src/ui/render.js` e `src/main.js`: barra de controles na tabela de alertas com contador dinâmico, cabeçalhos de grupo estilizados, botão de limpar filtros e sincronização com a exportação de CSV de alertas.
