# Monitoramento de Sensores — Desafio Prático (Trilha T2)

Aplicação web desenvolvida para o **Processo Seletivo Simplificado do LAISA, Agrifuture Hub e LIAMA (UNIVASF — Colegiado de Engenharia Agrícola e Ambiental)**, na **Trilha T2 (Software: web, mobile e dados)**.

A ferramenta consome arquivos JSON com medições de sensores, exibe a série temporal de cada sensor em gráficos interativos e destaca automaticamente os valores que saem da faixa definida.

---

## Links de entrega

- **Aplicação publicada (GitHub Pages):** https://peagasss.github.io/Desafio.t2.laisa/
- **Vídeo explicativo (até 2 minutos):** *(inserir link público do vídeo aqui antes da entrega)*

---

## Funcionalidades implementadas

### Mínimo obrigatório
- **Consumo de arquivo JSON de sensores:** carregamento automático do arquivo padrão (`public/data/sensores.json`) e importação de novos arquivos JSON diretamente pela interface (botão **Carregar JSON** ou arrastar e soltar na página).
- **Gráfico de série temporal por sensor:** cada sensor possui seu próprio card e gráfico independente (preservando unidade e escala), com faixa segura sombreada e linhas tracejadas para os limites mínimo e máximo.
- **Alertas de valores fora da faixa em três níveis:**
  1. **Banner resumido no topo** com total de ocorrências e sensores afetados (ou confirmação de normalidade).
  2. **Destaque visual no gráfico e no card** (pontos abaixo do mínimo em âmbar, pontos acima do máximo em vermelho e tooltip detalhando o desvio).
  3. **Tabela de ocorrências filtrável e agrupável** listando data/hora, sensor, valor lido, faixa definida e tipo de desvio, com filtros por **Sensor**, **Ocorrência** e **Data**, ordenação cronológica e **agrupamento visual** por Sensor, Ocorrência ou Data.
- **Resiliência e estados de interface:** tratamento de erros para JSON malformado ou estrutura inesperada, descarte seguro de registros inválidos com aviso, além dos estados de carregamento e vazio.

### Extras implementados
- **Filtro por período:** seleção de data/hora inicial e final com atalhos rápidos (**Tudo**, **Últimas 24h**, **Últimas 12h**), atualizando simultaneamente KPIs, gráficos e tabela de ocorrências.
- **Exportação em CSV pronta para Excel (PT-BR):** botões dedicados para exportar **leituras filtradas** e **alertas**, usando codificação UTF-8 com BOM (`\uFEFF`), separador `;` e vírgula decimal para abertura imediata no Microsoft Excel sem quebra de acentos ou colunas.
- **Exportação formatada em Excel (`.xlsx`):** gera uma planilha estilizada com três abas (**Resumo e Gráficos** com tabela consolidada e imagens dos gráficos embutidas, **Leituras** e **Alertas** com filtros automáticos e destaque de cores por status), carregada sob demanda (*lazy import* de `exceljs`).
- **Relatório visual em PDF:** botão **Relatório (PDF)** com folha de estilo `@media print` dedicada, ocultando controles interativos e formatando KPIs, gráficos e tabela de alertas prontos para salvar como PDF.
- **Publicação online automatizada:** deploy contínuo no **GitHub Pages** via GitHub Actions (`.github/workflows/deploy.yml`).
- **Faixas de alerta editáveis por sensor:** permite ajustar os limites mínimo e máximo de cada sensor na própria interface (com salvamento automático no `localStorage` e botão **Restaurar**), atendendo às diferentes exigências de culturas e fases fenológicas.
- **Resumo estatístico por sensor:** exibe última leitura, mínimo, média, máximo e **percentual de leituras fora da faixa** no período selecionado.
- **Filtro rápido "Mostrar apenas sensores em alerta":** isola rapidamente os sensores que precisam de atenção.
- **Exportação de gráfico em PNG:** botão **PNG** em cada card para baixar a imagem do gráfico com fundo branco sólido, pronta para uso em relatórios.

---

## Sobre o arquivo JSON de sensores

Como o arquivo JSON oficial da Comissão Organizadora ainda não estava disponível no momento da criação inicial da aplicação, o repositório inclui um arquivo **demonstrativo temporário** em `public/data/sensores.json` (sinalizado na interface) para viabilizar os testes visuais e funcionais.

Para utilizar o arquivo oficial da Comissão, há duas opções:
1. **Pela interface:** clicar em **Carregar JSON** (ou arrastar o arquivo `.json` para a tela).
2. **Como padrão do projeto:** substituir `public/data/sensores.json` pelo arquivo oficial.

A camada de leitura (`src/data/parser.js`) foi projetada para aceitar automaticamente três formatos comuns de séries temporais:
- **Agrupado por sensor:** lista de sensores contendo suas respectivas listas de leituras (`timestamp`/`data` e `valor`/`value`).
- **Lista plana de leituras:** array de registros contendo `sensor`, `timestamp` e `valor`.
- **Tabela por timestamp:** array de registros com um campo de data/hora e uma coluna numérica por sensor.

Caso o arquivo não informe limites mínimo e máximo, a aplicação calcula uma faixa inicial de referência (`média ± 1,5 desvio padrão`) e permite ajustá-la livremente na interface.

---

## Como executar localmente

### Pré-requisitos
- [Node.js](https://nodejs.org/) versão 18 ou superior (testado na versão 22).

### Passo a passo
```bash
# 1. Clonar o repositório
git clone https://github.com/Peagasss/Desafio.t2.laisa.git
cd Desafio.t2.laisa

# 2. Instalar as dependências
npm install

# 3. Iniciar o servidor de desenvolvimento
npm run dev
```

Para gerar a versão de produção e testá-la localmente:
```bash
npm run build
npm run preview
```

---

## Decisões técnicas e arquitetura

A prioridade técnica foi entregar um código **simples, legível, modular e fácil de manter**, evitando abstrações desnecessárias:

- **HTML, CSS e JavaScript puro (ES Modules) com Vite:** elimina a complexidade de frameworks pesados, mantém controle total sobre o design e permite alterações rápidas em qualquer regra ou estilo.
- **Chart.js + `chartjs-plugin-annotation`:** biblioteca leve, confiável e com excelente controle estético para desenhar a zona segura sombreada, linhas de referência e pontos destacados por condição.
- **Separação clara de responsabilidades:**

```text
Desafio.t2.laisa/
├── .github/workflows/deploy.yml  # Publicação automática no GitHub Pages
├── public/data/sensores.json     # Arquivo JSON padrão (substituível pelo oficial)
├── src/
│   ├── data/
│   │   ├── parser.js             # Leitura, validação e normalização do JSON
│   │   └── storage.js            # Persistência das faixas personalizadas (localStorage)
│   ├── logic/
│   │   ├── alerts.js             # Classificação de desvios e estatísticas por sensor
│   │   ├── filters.js            # Filtro por período e por status de alerta
│   │   ├── csvExport.js          # Geração e download de CSV compatível com Excel
│   │   └── excelExport.js        # Geração de Excel (.xlsx) formatado com abas e gráficos
│   ├── ui/
│   │   ├── charts.js             # Gráficos Chart.js, anotações de faixa e exportação PNG
│   │   ├── render.js             # Renderização de banner, KPIs, cards e tabela de alertas
│   │   └── states.js             # Estados de carregamento, erro, vazio e avisos
│   ├── styles/
│   │   ├── tokens.css            # Variáveis de cor, tipografia e espaçamento
│   │   └── main.css              # Layout responsivo mobile-first e componentes
│   └── main.js                   # Estado central e orquestração de eventos
├── index.html                    # Estrutura semântica da aplicação
├── vite.config.js                # Configuração do Vite (caminho relativo para GitHub Pages)
├── AI_USAGE.md                   # Histórico detalhado de uso de IA por etapa
└── README.md                     # Documentação da entrega
```

---

## Declaração de uso de IA

Em conformidade com as regras do processo seletivo, declaro que utilizei ferramentas de Inteligência Artificial como apoio ao desenvolvimento deste desafio:

- **Ferramentas utilizadas:**
  - **Google Antigravity** (com modelo de linguagem **Gemini 4 Neon**).
  - **Claude** (com modelo **Sonnet 5.5**), usado no refinamento inicial da proposta ao apresentar uma visão oposta às ideias iniciais, ajudando a identificar e preencher lacunas.
- **Onde foi utilizada:**
  - Estruturação do processo de **Engenharia de Prompt** e confronto crítico de requisitos antes da codificação (Claude Sonnet 5.5).
  - Apoio na comparação técnica de stack, biblioteca de gráficos e estrutura de pastas (Google Antigravity — Gemini 4 Neon).
  - Geração inicial da arquitetura modular em JavaScript (adaptador `parser.js`, regras de alerta, filtros, agrupamento, exportação CSV/PNG e integração com Chart.js).
  - Estruturação inicial do HTML, CSS responsivo (`tokens.css` e `main.css`), workflow do GitHub Pages e redação da documentação.
- **Minha participação:**
  - Elaboração do prompt estruturado em etapas, definição dos requisitos e restrições, direção de design (tema claro minimalista sem logos), escolha de todas as decisões arquiteturais do planejamento, testes locais/funcionais e revisão do código para apresentação na entrevista técnica.

O registro detalhado do processo de Engenharia de Prompt, das escolhas de planejamento e da prototipagem encontra-se no arquivo [AI_USAGE.md](./AI_USAGE.md).
