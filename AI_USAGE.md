# Registro de Uso de IA (`AI_USAGE.md`)

Este documento registra de forma transparente como ferramentas de Inteligência Artificial foram utilizadas durante o desenvolvimento do desafio da Trilha T2 (Processo Seletivo Simplificado — LAISA / Agrifuture Hub / LIAMA — UNIVASF). Ele serve de base para a seção **Declaração de uso de IA** do `README.md`.

## Ferramentas utilizadas
- **Google Antigravity** (assistente de programação no ambiente de desenvolvimento, com modelo de linguagem **Gemini**).

---

## Decisões de Planejamento (Escolhas Feitas pelo Candidato)

Antes de qualquer linha de código ser escrita, **eu conduzi e escolhi todas as etapas do planejamento** (Entendimento, Stack, Visualização/UX, Extras e Plano de Implementação). A IA apresentou comparativos técnicos com prós e contras, mas **cada decisão final foi tomada por mim** considerando meu perfil, o prazo e a necessidade de defender e modificar o código na entrevista técnica:

### 1. Entendimento e Diretrizes do Projeto
- **Minhas definições:** uso de **Node.js** no fluxo de desenvolvimento, identidade visual limpa criada do zero (sem logos institucionais), prioridade total para o mínimo obrigatório antes dos extras, código legível sem abstrações desnecessárias e transparência integral no registro de uso de IA.

### 2. Escolha da Stack
- **Base do front-end**
  - *Opções apresentadas pela IA:* (A) HTML + CSS + JavaScript puro (ES Modules) + Vite; (B) React + Vite; (C) Vue ou Svelte + Vite.
  - **Minha escolha:** **Opção A (HTML, CSS e JavaScript puro modularizado + Vite)**, para manter domínio total do código na entrevista técnica e controle direto sobre o design.
- **Biblioteca de gráficos**
  - *Opções apresentadas pela IA:* (A) Chart.js (+ `chartjs-plugin-annotation`); (B) Apache ECharts; (C) Plotly.js; (D) D3.js.
  - **Minha escolha:** **Opção A (Chart.js com plugin de anotações)**, pelo equilíbrio entre leveza, estética customizável e facilidade de alteração ao vivo.
- **Carregamento do arquivo JSON**
  - *Opções apresentadas pela IA:* (A) Apenas arquivo estático; (B) Apenas upload pelo usuário; (C) Ambos (arquivo padrão + upload/arrastar e soltar).
  - **Minha escolha:** **Opção C (ambos)**, garantindo funcionamento imediato na versão publicada e flexibilidade para testar novos arquivos JSON.

### 3. Escolha de Visualização e UX
- **Estrutura do layout**
  - *Opções apresentadas pela IA:* (A) Cards de resumo no topo + grade com um gráfico por sensor; (B) Um gráfico principal com abas por sensor; (C) Todos os sensores sobrepostos no mesmo gráfico.
  - **Minha escolha:** **Opção A**, preservando a escala e a unidade individual de cada sensor.
- **Destaque de valores fora da faixa**
  - *Opções apresentadas pela IA:* (A) Faixa segura sombreada + linhas tracejadas de limite + pontos destacados em cor semântica; (B) Mudar a cor da linha inteira; (C) Apenas linhas horizontais de mínimo e máximo.
  - **Minha escolha:** **Opção A**, para leitura imediata e acessível.
- **Exibição dos alertas**
  - *Opções apresentadas pela IA:* (A) Apenas marcador no gráfico; (B) Hierarquia em 3 níveis (banner no topo + destaque no card/gráfico + lista de ocorrências); (C) Pop-ups/toasts flutuantes.
  - **Minha escolha:** **Opção B**, evitando poluição visual e garantindo rastreabilidade completa das ocorrências.

### 4. Escolha dos Extras e Publicação
- **Plataforma de publicação online**
  - *Opções apresentadas pela IA:* GitHub Pages, Vercel ou Netlify.
  - **Minha escolha:** **GitHub Pages** (com deploy automático via GitHub Actions), centralizando código e publicação no mesmo repositório.
- **Extras selecionados por mim:**
  - *Do enunciado:* filtro por período, exportação em CSV (compatível com Excel em PT-BR) e publicação online.
  - *Complementares ao contexto agrícola (apresentados pela IA e aprovados por mim):* faixas editáveis por sensor com `localStorage`, resumo estatístico com percentual fora da faixa, filtro "Mostrar apenas sensores em alerta" e exportação de gráfico em PNG.
  - *Descartados conscientemente:* backend/banco de dados, login, envio real de notificações e modelos preditivos, evitando complexidade desnecessária.

### 5. Estratégia para os Dados (JSON)
- *Opções apresentadas pela IA:* (1) Apenas upload com estado vazio aguardando o JSON oficial; (2) Parser flexível + arquivo temporário explicitamente identificado como demonstrativo.
- **Minha escolha:** **Opção 2**, considerando que o JSON oficial só será disponibilizado posteriormente pela Comissão.

---

## Registro de Prompts Enviados por Mim (Fora da Montagem do Plano)

Abaixo estão documentados os prompts enviados por mim durante a execução, validação, testes e refinamentos da aplicação (excluindo as interações dedicadas à montagem do plano de implementação):

1. **Direcionamento inicial do projeto (briefing):**
   - Definição do contexto do Processo Seletivo (LAISA, Agrifuture Hub e LIAMA — UNIVASF, Trilha T2), regras de avaliação, meu perfil (designer gráfico e front-end aprendendo análise de dados), exigência de código simples para defesa na entrevista técnica, padrões de qualidade em português do Brasil e obrigação de registrar o uso de IA em `AI_USAGE.md`.
2. **Definição sobre a disponibilidade do JSON oficial (antes do Passo 2):**
   > *"O JSON oficial só irá sair daqui a 2 dias, siga com a melhor opção."*
3. **Aprovação para avançar ao Passo 3 e verificação do local de desenvolvimento:**
   > *"Siga, por favor. Aliás, onde está sendo produzido?"*
4. **Aprovação para avançar ao Passo 4 (Extras):**
   > *"Siga, por favor."*
5. **Aprovação para os Passos 5 e 6 e envio do commit:**
   > *"Sim, siga para os passos 5 e 6 e siga com o commit, caso não tenha feito."*
6. **Depuração de execução local no Windows (`npm run build`):**
   > *"Tentei dar o `npm run build` e: `'vite' não é reconhecido como um comando interno ou externo, um programa operável ou um arquivo em lotes`."*
   - *Resolução orientada pela IA:* executar `npm install` antes de `npm run dev` ou `npm run build` após baixar o repositório, pois `node_modules/` não é versionado.
7. **Solicitação de arquivo JSON completo para testes:**
   > *"Preciso também de um arquivo JSON completo para fins de testes. Crie um para mim."*
8. **Solicitação de filtros e agrupamento na tabela de Ocorrências de Alerta:**
   > *"Na tabela final, especificamente em 'Ocorrências de Alerta: Registro cronológico das medições abaixo do mínimo ou acima do máximo configurado.', preciso que dê para filtrar por 'Ocorrência', 'Data e Hora' e 'Sensor'. No caso não seria só filtrar, mas também agrupar a visualização por algum destes filtros."*
9. **Solicitação de atualização desta documentação de uso de IA:**
   > *"Documente todos os prompts dados por mim (exceto os da montagem do plano de implementação) e documente em `AI_USAGE.md`. Dê ênfase que eu escolhi todas as etapas do planejamento, ainda citando as opções que você deu."*

---

## Registro Técnico por Etapa de Implementação

### Passo 1 — Base do projeto e estrutura de pastas
- **O que a IA gerou:** `package.json`, `vite.config.js`, `.gitignore`, instalação das dependências (`vite`, `chart.js`, `chartjs-plugin-annotation`) e criação da estrutura `public/data`, `src/data`, `src/logic`, `src/ui` e `src/styles`.
- **Minha atuação:** aprovação da estrutura e definição da estratégia para o JSON temporário.

### Passo 2 — Camada de dados e regras de alerta
- **O que a IA gerou:** `public/data/sensores.json` (temporário demonstrativo), `src/data/parser.js` (normalização de 3 formatos de JSON, descarte seguro de registros inválidos e inferência de faixa inicial) e `src/logic/alerts.js` (classificação de desvios e estatísticas).
- **Minha atuação:** validação da estratégia para compatibilidade futura com o JSON oficial e liberação para a interface.

### Passo 3 — Interface principal e gráficos (Mínimo Obrigatório)
- **O que a IA gerou:** `index.html`, `src/styles/tokens.css`, `src/styles/main.css`, `src/ui/charts.js`, `src/ui/render.js`, `src/ui/states.js` e `src/main.js`.
- **Minha atuação:** validação da entrega do mínimo obrigatório e acompanhamento do ambiente de desenvolvimento.

### Passo 4 — Extras de análise e contexto agrícola
- **O que a IA gerou:** `src/logic/filters.js`, `src/data/storage.js`, `src/logic/csvExport.js`, edição inline de faixas por sensor, estatística de média nos cards e exportação de gráficos em PNG com fundo branco.
- **Minha atuação:** validação dos extras e liberação para polimento e publicação.

### Passos 5 e 6 — Polimento, GitHub Pages e documentação
- **O que a IA gerou:** melhorias de acessibilidade (ativação por teclado no upload, normalização de faixa `mínimo > máximo`, estilo de botões desabilitados), `.github/workflows/deploy.yml`, `README.md`, ativação do GitHub Pages e envio do commit inicial.
- **Minha atuação:** teste local no Windows, validação da versão publicada e revisão contínua.

### Refinamentos posteriores (testes e tabela de alertas)
- **O que a IA gerou:**
  - `public/data/sensores-teste-completo.json` (6 sensores, 7 dias, 336 leituras válidas, 1 sensor 100% normal, 1 sensor sem faixa explícita e 2 registros inconsistentes propositais) e refinamento em `src/data/parser.js` (`inferDefaultRange`) para evitar limite mínimo negativo em sensores não negativos.
  - Filtros (Sensor, Ocorrência, Data e ordenação por Data e Hora) e agrupamento visual (`Agrupar por`: Sensor, Ocorrência ou Data) na tabela de **Ocorrências de Alerta** (`src/logic/filters.js`, `index.html`, `src/styles/main.css`, `src/ui/render.js` e `src/main.js`), sincronizados com a exportação de CSV de alertas.
- **Minha atuação:** identificação da necessidade de um dataset robusto de testes e especificação funcional dos filtros e agrupamentos da tabela de alertas.
