# OB — Painéis internos da Oliveira & Benedet

Painéis internos do escritório — **Comercial**, **Relacionamento**, **Financeiro** e **Administração** — com frontend estático em HTML/CSS/JS e backend em Firebase (Auth + Firestore).

> Este README é o mapa do projeto. Toda alteração deve atualizá-lo (seção do módulo, árvore em **Estrutura** e **Histórico de melhorias**) — ver [CLAUDE.md](CLAUDE.md).

## Tecnologias

- HTML, CSS e JavaScript vanilla
- Firebase Auth
- Cloud Firestore (com cache local em IndexedDB)
- Chart.js (painel Comercial)

## Estrutura

```text
escritorio/
├── index.html                  # painel inicial (links para as áreas) + painel Comercial (?view=dashboard)
├── OB_Dashboard_Rede.html      # redireciona para index.html?view=dashboard
├── relacionamento.html         # área de Relacionamento
├── financeiro.html             # Cobrança e Gestão Financeira
├── admin.html                  # Administração (usuários e advogados)
├── firebase-config.public.js
├── firebase.json               # hospedagem Firebase + caminho das regras
├── firestore.rules
├── _config.yml                 # exclusões do GitHub Pages
├── CNAME
├── robots.txt
├── CLAUDE.md                   # instruções para o Claude (README sempre atualizado)
├── README.md
├── REGRAS_CARDS_TEMPO.md       # regras dos cards de tempo do Comercial
├── TESTE_MANUAL_15MIN.md       # checklist manual antes de publicar
├── package.json
├── playwright.config.js
├── assets/                     # logos e favicon
├── scripts/
│   ├── admin.js                # Administração: usuários e lista de advogados
│   ├── auth-hint.js            # evita o modal de login piscar entre páginas
│   ├── cobranca.js             # Financeiro
│   ├── dashboard.js            # painel Comercial
│   ├── firestore-cache.js      # cache local do Firestore (IndexedDB)
│   ├── home.js                 # login do painel inicial
│   ├── password-eye.js         # mostrar/ocultar senha
│   ├── relacionamento.js       # Relacionamento
│   ├── theme.js                # modo claro/escuro
│   ├── import-firestore.html   # importador (ferramenta interna)
│   ├── firestore-backup.mjs    # backup (GitHub Actions)
│   ├── restore-firestore-backup.ps1
│   ├── install-git-hooks.mjs
│   ├── run-smoke-local.mjs
│   └── serve.mjs               # servidor local (npm run serve)
├── styles/
│   ├── admin.css
│   ├── admin-form.css
│   ├── auth.css
│   ├── cobranca.css
│   ├── dashboard.css
│   └── relacionamento.css
├── tests/
│   ├── e2e/
│   │   ├── smoke.spec.js
│   │   └── real-flow.spec.js
│   └── firestore.rules.test.mjs
├── .github/                    # workflows (CI e backup), templates e instruções
└── .githooks/pre-push          # roda npm run validate antes do push
```

## Requisitos

- Navegador moderno
- Projeto Firebase configurado
- Node.js 22+
- Docker Desktop (para OWASP ZAP Baseline)

## Configuração do Firebase

1. Crie um projeto no Firebase.
2. Ative Authentication com email/senha.
3. Ative Cloud Firestore.
4. Configure `firebase-config.public.js` com as credenciais web do seu projeto.
5. Publique as regras de `firestore.rules` (`firebase deploy --only firestore:rules`). **Sempre que `firestore.rules` mudar, publique de novo.**

## Como abrir os painéis

Como o projeto é estático, basta servir a pasta com qualquer servidor estático. No Windows:

```powershell
npm run serve
```

| Área | Endereço local |
|---|---|
| Painel inicial (links para as áreas) | `http://localhost:8000/index.html` |
| Comercial (contratos) | `http://localhost:8000/index.html?view=dashboard` (ou `OB_Dashboard_Rede.html`, que redireciona) |
| Relacionamento | `http://localhost:8000/relacionamento.html` |
| Financeiro | `http://localhost:8000/financeiro.html` |
| Administração | `http://localhost:8000/admin.html` |

Todas exigem login do Firebase; cada usuário só entra nas áreas liberadas no seu perfil (ver **Login e permissões**).

Arquivos internos (documentação, regras, testes, ferramentas de importação/backup) ficam no repositório mas não são publicados no GitHub Pages — veja `exclude` em `_config.yml` — nem na hospedagem Firebase — veja `hosting.ignore` em `firebase.json`.

Os modais de login usam a mesma identidade visual em todas as áreas. Os campos de senha possuem o botão **password-eye** para mostrar ou ocultar a senha; a implementação compartilhada fica em `scripts/password-eye.js` e os estilos comuns em `styles/auth.css`.

### Padrão de layout dos dashboards

Cada linha de painéis tem **2 tabelas de mesma largura** (`grid2` = `1fr 1fr`). Não deixe painel sozinho em largura total nem colunas desiguais.

## Painel Comercial (`index.html?view=dashboard`)

- `scripts/dashboard.js` + `styles/dashboard.css`; coleção `contratos` e documentos `meta/lists` (áreas, ações, tipos, origens, advogados, meses) e `meta/photos` (fotos dos advogados).
- Abas: **Dashboard**, **Registros** e **Configurações**.

### Filtro de período (header, aba Dashboard)

- Abre no **mês atual** no pill `‹ Mês Ano ›`; as setas voltam/avançam um mês.
- Ao lado: **7 / 30 / 90 dias / Tudo** e calendário **De/Até** (o `×` volta para o mês).
- Modo mês usa o mês de referência do contrato (`mes`) e, se o contrato tiver data, confere também o ano.
- 7/30/90 e De/Até usam a data do contrato (`data` → `dtAssinatura` → `dtChegada`); contratos sem data só entram em "Tudo" e no modo mês.
- Clicar num card de mês ou num ponto do gráfico de evolução seleciona aquele mês.

### Advogados

A lista de advogados é gerenciada **somente na Administração** (`meta/lists.ADVS`). Em Configurações do Comercial o cartão de Advogados é só para consulta, com link para a Administração; ao salvar as outras listas o Comercial grava com `merge` e sem `ADVS`, para não sobrescrever a lista.

### Backup do painel Comercial

Em Configurações, o grid **Backup & dados** exporta/restaura:

- contratos da coleção `contratos`;
- listas de configuração;
- fotos dos advogados;
- ordem dos painéis.

A restauração consulta os contratos atuais, remove os que não estão no arquivo e grava os dados em lotes de até 450 operações. A operação exige usuário autenticado e confirmação antes de efetivar as alterações.

## Área de Relacionamento (`relacionamento.html`)

- `relacionamento.html`: estrutura da interface.
- `scripts/relacionamento.js`: autenticação, CRUD, métricas, importação e sincronização (com fila offline em IndexedDB).
- `styles/relacionamento.css`: estilos da página.

O acesso exige autenticação pelo Firebase Auth. O cabeçalho mostra **"Relacionamento"**, o usuário autenticado e a opção de sair. O login oferece recuperação de senha por email.

### Filtro de período (header)

Mesmo padrão do Comercial: pill `‹ Mês Ano ›` (abre no mês atual), **7 / 30 / 90 dias / Tudo** e **De/Até**. Vale para **Visão geral, Por SDR e Interações** e some nas outras abas.

### Abas

- **Visão geral**: indicadores (Contatos, Taxa de conexão, Clientes ativados, **Contratados** com taxa de conversão, Indicações, Interesse, Satisfação), cada um com a **variação vs período anterior** (mês anterior, mesmos N dias antes ou intervalo equivalente; contagens em %, taxas em p.p.; não aparece em "Tudo"). Painéis, 2 por linha, nesta ordem:
  1. Funil de relacionamento (Contatos → Conexões → Interesse → Clientes ativados → Indicações geradas → Contratados) · Resultado da abordagem
  2. Interesse por serviço · Atividade no período (barras por dia: contatos em dourado, conexões em verde)
  3. Desempenho por SDR · Por advogado (interessados × contratados)
  4. Conquistas (ativações, contratações e indicações) · Contatos por tipo
- **Por SDR**: comparativo (com coluna **Contratados** e indicador "Mais contratações") e detalhe por SDR.
- **Trabalho do dia**: aniversariantes, fila de reativação e clientes "quentes".
- **Interações**: tabela de contatos com busca, filtros de Tipo e SDR e pills **Todos / Falamos / Não atendeu** e **Todos / Ativado / Acompanhar / Contratado / Não contratado**, na mesma linha. A coluna **Resultado** mostra o resultado e a contratação; **Sinais** mostra Feliz, Satisfeito/Insatisfeito, Interesse (serviço · advogado) ou Sem interesse, Indicaria ou Não indicaria e indicações.
- **Clientes**: carteira, importação CSV/Excel e exportação CSV.
- **Configurações**: tipos de contato, SDRs, serviços, áreas, origens e backup JSON.

### Modal "Registrar contato"

- Cliente, data, SDR e tipo de contato.
- Com conexão: feliz, satisfeito, interesse → **Qual serviço?** e **Advogado responsável** (lista da Administração), indicaria e indicados (cada indicado vira cliente com a origem rastreada).
- **Resultado da abordagem**: pills *Cliente ativado* / *Acompanhar depois* e o select **Contratado / Não contratado**, que começa vazio e é **obrigatório** quando houve conexão.

### Dados do relacionamento

Os dados são mantidos exclusivamente no Firestore:

- `relacionamento_clientes`: carteira de clientes.
- `relacionamento_interacoes`: ligações, mensagens, retornos e indicações. Campos principais: `clienteId`, `data`, `sdr`, `tipo`, `conexao`, `feliz`, `satisfeito` (`'1'`/`'0'`/`'na'`), `interesse`, `servico`, `advogado`, `indicaria`, `indicados`, `resultado` (`ativado`/`acompanhar`/`nenhum`), `contratacao` (`contratado`/`nao_contratado`), `obs`.
- `meta/relacionamento_config`: SDRs, serviços, áreas, tipos e origens.
- `meta/lists` (**somente leitura** aqui): lista de advogados (`ADVS`).

O `localStorage` não é usado para clientes, interações ou configurações. O backup manual é feito por JSON dentro da própria página. A restauração mostra a quantidade de registros, pede confirmação e envia os dados em lotes de até 450 operações, com indicação de progresso.

## Administração (`admin.html`)

Área do proprietário. Estilos em `styles/admin.css` e `styles/admin-form.css` (não inclua estilos em `admin.html`); o cabeçalho usa o mesmo logo e as mesmas dimensões responsivas do painel inicial.

### Usuários

Use **Novo usuário** para informar email, senha inicial, nome e painéis permitidos. O formulário cria a conta no Firebase Authentication e o perfil correspondente em `admin_users`, identificado por e-mail, com os painéis em `panels.dashboard`, `panels.financeiro`, `panels.relacionamento` e `panels.admin`. Para liberar o primeiro proprietário, configure seu e-mail em `meta/security.adminEmails` (ou seu UID em `meta/security.adminUids`) no Firebase Console.

Usuários criados por **Novo usuário** têm o `uid` da conta gravado no perfil; as regras só aceitam o acesso vindo dessa conta. Perfis antigos, sem `uid`, continuam valendo pelo e-mail. O documento `meta/security` só pode ser lido por proprietários.

Ao editar um usuário, o campo de senha pode ficar vazio para manter a senha atual. O botão **Excluir usuário** remove o perfil de acesso em `admin_users`, bloqueando o acesso aos painéis; a conta correspondente do Firebase Authentication deve ser removida pelo Console ou por uma função administrativa quando necessário.

### Advogados

Lista única de advogados, gravada em `meta/lists.ADVS` e usada pelo Comercial (contratos, ranking e fotos) e pelo Relacionamento (advogado responsável):

- **Novo advogado**: adiciona (sem duplicar nomes).
- **Editar**: renomeia e atualiza também `contratos.adv`, `relacionamento_interacoes.advogado` e a foto em `meta/photos`.
- **Remover**: bloqueado se o advogado aparece em algum contrato.

## Financeiro — Gestão de Cobrança (`financeiro.html`)

A página de controle financeiro e gestão de cobranças atua sobre a Carteira Própria, Clientes Externos (Honorários O&B), Acordos de Lojas e Títulos Judiciais:

- `financeiro.html`: estrutura do dashboard financeiro e modais de lançamento.
- `scripts/cobranca.js`: lógica de negócio, sincronização em tempo real de parcelas, cálculos de juros/correção e persistência no Firebase.
- `styles/cobranca.css`: estilização responsiva do painel e modais do módulo financeiro.

### Funcionalidades e Trabalhos Realizados

1. **Sincronização Dinâmica e Bi-direcional de Parcelamento**:
   - Atualização automática em tempo real entre os campos **Valor original** (`#f-valor`), **Nº de parcelas** (`#f-nparc`) e **Valor de cada parcela** (`#f-vparc`) no modal de lançamento (carteiras próprias e externas).
   - Cálculo automático do valor de cada parcela utilizando a fórmula de juros compostos (PMT) com base na taxa informada em **Juros mensais (%)**.
   - Ao alterar o **Valor de cada parcela**, o número de parcelas é recalculado e ajustado automaticamente mantendo o valor original fixo.
   - Ao alterar **Valor original**, **Nº de parcelas** ou **Juros mensais**, o valor de cada parcela é recalculado instantaneamente.
   - Atualização automática da caixa de prévia do cálculo (`#calc-rows`).

2. **Resiliência e Estabilidade do Modal de Lançamento**:
   - Proteções defensivas (`try/catch`) e guardas de verificação no DOM na função de abertura e alternância de modalidades (`openModal` e `switchTipoModal`).
   - Fallbacks seguros para configurações do sistema (`S.config`) e lista de advogados caso os dados ainda estejam sendo carregados do Firebase.

3. **Persistência no Cloud Firestore e Fila Offline**:
   - Coleções exclusivas no Firestore: `cobranca_propria_vista`, `cobranca_propria_parc`, `cobranca_clientes_vista`, `cobranca_clientes_parc`, `cobranca_acordos`, `cobranca_judicial` e `meta/cobranca_config`.
   - Suporte a fila de saída offline (*outbox* em IndexedDB) para garantir que gravações efetuadas sem sinal de internet sejam sincronizadas automaticamente assim que a conexão for reestabelecida.

## Login e permissões

Todas as áreas exigem login pelo Firebase Auth. O acesso aos dados é controlado em `firestore.rules` pela função `canAccess(painel)`:

- **Proprietário** (e-mail em `meta/security.adminEmails` ou UID em `meta/security.adminUids`): acessa tudo, inclusive `admin_users` e `meta/security`.
- **Demais usuários**: precisam de um perfil ativo em `admin_users/{email}` com o painel liberado em `panels` (e, quando o perfil tem `uid`, a conta precisa ser a mesma).

| Painel (`panels.*`) | O que libera |
|---|---|
| `dashboard` | `contratos` (com validação dos campos) e `meta/lists`, `meta/photos`, `meta/importAudit` |
| `relacionamento` | `relacionamento_clientes`, `relacionamento_interacoes`, `meta/relacionamento_config` e **leitura** de `meta/lists` (advogados) |
| `financeiro` | coleções `cobranca_*` e `meta/cobranca_config` |
| `admin` | hoje só fica registrado no perfil: a Administração (e o link para ela no painel inicial) funciona apenas para **proprietários** |

Qualquer coleção não mapeada é negada. Depois de alterar `firestore.rules`, publique: `firebase deploy --only firestore:rules`.

Para tornar um usuário proprietário:

1. Abra Firebase Console → Authentication → Users e copie o e-mail (ou o UID).
2. Em Firestore Database → Data, crie ou edite o documento `meta/security`.
3. Inclua o e-mail no array `adminEmails` (ou o UID no array `adminUids`).

## Plano de testes (copiar e executar no Windows)

### 1. Instalar dependências

```powershell
npm install
npx playwright install
```

## Automação local de validação

Objetivo: reduzir regressão no fluxo de produção e garantir o mesmo comportamento entre máquina local e CI.

O comando abaixo roda validação unificada:

- checagem de sintaxe do arquivo principal (`node --check scripts/dashboard.js`)
- smoke E2E do Playwright com fallback automático para Chrome local quando necessário

```powershell
npm run validate
```

Se quiser rodar só o smoke com fallback automático:

```powershell
npm run test:e2e:smoke:local
```

Para ativar validação automática antes de cada push, instale o hook de `pre-push`:

```powershell
npm run hooks:install
```

Depois disso, todo `git push` executa `npm run validate` automaticamente. Se a validação falhar, o push é bloqueado.

### Troubleshooting rápido da automação

- Smoke falhando por browser do Playwright ausente/corrompido:

```powershell
npx playwright install --with-deps chromium
```

- Forçar uso de Chrome do sistema em uma execução:

```powershell
$env:PW_CHROME_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe"
npm run validate
```

- Reinstalar o hook de pre-push:

```powershell
npm run hooks:install
```

### 2. Subir o dashboard local

```powershell
npm run serve
```

Acesse: `http://localhost:8000/index.html`

### 3. Rodar testes E2E (Playwright)

Em outro terminal:

```powershell
npm run test:e2e
```

Para o fluxo autenticado real (sem bypass), configure credenciais de teste e rode:

```powershell
$env:E2E_EMAIL="usuario1@dominio.com"
$env:E2E_PASSWORD="senha_do_usuario1"
$env:E2E_USER2_EMAIL="usuario2@dominio.com"
$env:E2E_USER2_PASSWORD="senha_do_usuario2"
npm run test:e2e:real
```

Observações:

- O teste exige `E2E_EMAIL` e `E2E_PASSWORD`.
- A validação de permissão cruzada usa `E2E_USER2_EMAIL` e `E2E_USER2_PASSWORD` (se não informar, esse caso é pulado).

Cobertura atual do smoke (`tests/e2e/smoke.spec.js`):

- carregamento do painel inicial e do Comercial pela rota `OB_Dashboard_Rede.html`
- carregamento das páginas de Relacionamento e de Administração
- navegação entre abas (Dashboard, Registros e Configurações)
- ausência de erros de runtime no carregamento
- alternância de tema claro/escuro persistente
- campo de busca, barra de sincronização e modal de novo registro
- modal de cliente do Relacionamento sem opção duplicada de Instagram

Cobertura adicional no fluxo autenticado real (`npm run test:e2e:real`):

- login/logout real com Firebase Auth
- CRUD ponta a ponta com persistência após reload
- busca e filtro por advogado em Registros
- paginação de Registros (quando houver mais de 1 página)
- importação JSON via `scripts/import-firestore.html` e validação no dashboard

### 4. Rodar testes das regras do Firestore

```powershell
npm run test:rules
```

Cobertura atual (`tests/firestore.rules.test.mjs`):

- contratos: leitura, create, update e delete para perfil com acesso; bloqueio para anônimo e para campos não permitidos
- `meta`: leitura para perfil com acesso, bloqueio para anônimo e `meta/security` só para proprietário
- perfil com `uid`: aceita só a própria conta
- isolamento entre painéis (Comercial × Relacionamento × Financeiro)
- proprietário gerencia `admin_users`; coleções não mapeadas são negadas

### 5. Rodar OWASP ZAP Baseline

Com Docker Desktop aberto, em outro terminal:

```powershell
docker pull ghcr.io/zaproxy/zaproxy:stable
docker run --rm -t -v "${PWD}:/zap/wrk" ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t "http://host.docker.internal:8000/index.html" -m 5 -r zap-report.html
```

Resultado esperado:

- arquivo `zap-report.html` gerado na raiz do projeto
- prioridade de correção: High primeiro, depois Medium

### 6. Rodar checklist manual (15 min)

Antes de publicar, execute o roteiro em `TESTE_MANUAL_15MIN.md` para validar os fluxos que ainda dependem de verificacao humana (login real, CRUD ponta a ponta, importador e responsividade).

## Ordem recomendada de execução

1. `npm run serve`
2. `npm run validate`
3. `npm run test:rules`
4. ZAP Baseline
5. Checklist manual (15 min)

Critério de pronto:

- sem alertas High no ZAP
- testes E2E passando
- testes de regras do Firestore passando

## CI no GitHub Actions

O repositório agora inclui pipeline automática em [.github/workflows/ci-tests.yml](.github/workflows/ci-tests.yml).

Execuções automáticas:

- push
- pull request

Jobs executados:

- Validação unificada (sintaxe + smoke E2E)
- Firestore Rules (com Java 21)
- Security ZAP Baseline

Relatórios gerados como artefatos da execução:

- playwright-report
- zap-report

## Backup automatico do Firestore (GitHub Actions)

Foi adicionada uma rotina automatica em [.github/workflows/firestore-backup.yml](.github/workflows/firestore-backup.yml) que:

- executa diariamente (03:15 UTC) e tambem por acionamento manual
- exporta os dados do Firestore para JSON
- comprime e criptografa o arquivo de backup com AES-256
- publica o backup como artefato do GitHub Actions com retencao de 7 dias

Script utilizado:

- [scripts/firestore-backup.mjs](scripts/firestore-backup.mjs)

### Segredos necessarios

Configure em Settings -> Secrets and variables -> Actions:

- `FIREBASE_SERVICE_ACCOUNT_JSON`: JSON completo da conta de servico do Firebase (ou em base64)
- `BACKUP_ENCRYPTION_PASSPHRASE`: frase secreta para criptografar o backup

### Visibilidade dos dados

- Se o repositorio for privado: somente colaboradores com acesso conseguem baixar os artefatos.
- Se o repositorio for publico: o fluxo pode ficar visivel para terceiros. Nesse caso, recomenda-se mover o backup para um repositorio privado dedicado.

### Politica de retencao

- A retencao esta configurada em 7 dias (`retention-days: 7`).
- Na pratica, backups acima desse periodo sao removidos automaticamente pelo GitHub.

### Restauracao local (quando precisar)

Exemplo de descriptografia no Windows (PowerShell), sem depender do OpenSSL:

```powershell
.\scripts\restore-firestore-backup.ps1 -EncryptedFile "C:\Users\henri\Downloads\firestore-backup-26795378218.zip"
```

Se o arquivo vier do GitHub Actions como `.zip`, basta passar o caminho completo no parâmetro `-EncryptedFile`; o script encontra o `.enc` dentro do ZIP automaticamente, faz a descriptografia e grava o JSON final na mesma pasta do arquivo de entrada, a menos que você informe `-OutputFile`.

## Importador Firestore (seguranca e auditoria)

O utilitario [scripts/import-firestore.html](scripts/import-firestore.html) foi atualizado com controles adicionais.

### Reautenticacao obrigatoria

Antes de executar as acoes abaixo, a tela pede confirmacao de usuario e senha novamente:

- Importar
- Exportar backup (Excel)
- Renumerar registros

### Modos para registros existentes

- Completar apenas campos faltantes (padrao)
- Atualizar todos os campos presentes no arquivo (seguro)
- Substituir documento pelos dados do arquivo

No modo seguro, somente os campos presentes no JSON/Excel sao atualizados. Campos ausentes no arquivo nao sao sobrescritos.

### Historico de auditoria

As operacoes de importacao, exportacao e renumeracao gravam historico em `meta/importAudit` no Firestore com:

- quem executou (`uid` e `email`)
- o que foi feito (`action`)
- quando foi feito (`at`)
- detalhes da operacao (`details`)

Para controle de tamanho, o historico mantem os 300 eventos mais recentes.

### Sugestao futura

- Adicionar botao "Ver historico" no proprio importador para consultar a auditoria sem abrir o Firebase Console.

## Segurança

- `firebase-config.js` deve ser tratado como arquivo local do ambiente.
- O `.gitignore` já foi configurado para evitar novos commits desse arquivo.
- Se ele já foi commitado antes, o ideal é removê-lo do versionamento e, se necessário, rotacionar as credenciais do projeto.
- A configuração pública em `firebase-config.public.js` faz parte do frontend e, isoladamente, não protege nem expõe os dados do projeto; a proteção real depende de Auth e `firestore.rules`.
- As regras liberam cada coleção só para os perfis com o painel correspondente (ver **Login e permissões**); qualquer coleção não mapeada é negada.

## Histórico de melhorias

Resumo das etapas de migração, segurança, refatoração e novas funcionalidades (antes no arquivo `HISTORICO_MELHORIAS.md`).

**Projeto:** Oliveira & Benedet — Dashboard de Contratos  
**Data:** Abril 2026  
**Stack:** HTML + CSS + JS (vanilla) + Firebase Firestore + Firebase Auth

### Relacionamento, filtros por período e advogados centralizados (Dezembro 2026)

Branch `relacionamento021226`.

#### Filtro de período no header (Relacionamento e Comercial)

- Um único filtro no topo da página, no lugar dos filtros separados de cada aba.
- **Abre no mês atual** num pill `‹ Dezembro 2026 ›`; as setas voltam/avançam um mês.
- Ao lado: botões **7 / 30 / 90 dias / Tudo** e calendário **De/Até** (o `×` volta para o mês).
- Relacionamento: vale para **Visão geral, Por SDR e Interações** e some nas outras abas.
- Comercial (`index.html`): substitui o chip com a lista de meses e a barra "Acumulado Total / Janeiro / Fevereiro…"; aparece só na aba Dashboard.
  - Modo mês usa o mês de referência do contrato (`mes`) e, se houver data, confere também o ano.
  - 7/30/90 e De/Até usam a data do contrato (`data` → `dtAssinatura` → `dtChegada`); contratos sem data só entram em "Tudo" e no modo mês.
  - Clicar num card de mês ou no gráfico de evolução seleciona aquele mês.
- O header do Relacionamento passou a mostrar só **"Relacionamento"**.

#### Advogados centralizados na Administração

- Nova seção **Advogados** em `admin.html`, no mesmo layout de "Acessos cadastrados": adicionar, renomear e remover.
- Fonte única: `meta/lists.ADVS` (a mesma que o Comercial já lia), usada pelo Comercial e pelo Relacionamento.
- **Renomear** atualiza também `contratos.adv`, `relacionamento_interacoes.advogado` e a foto em `meta/photos`.
- **Remover** é bloqueado se o advogado aparece em algum contrato.
- Comercial: o cartão de Advogados em Configurações ficou só para consulta, com link para a Administração. `serverSaveLists` grava com `merge` e sem `ADVS`, para não sobrescrever a lista.
- `firestore.rules`: leitura de `meta/lists` liberada para quem acessa o Relacionamento (escrita continua só no Comercial/Admin).

#### Modal "Registrar contato"

- Novo campo **Advogado responsável** abaixo de "Qual serviço?" (aparece só com interesse = Sim; campo `advogado`).
- **Resultado da abordagem**: mantidos os pills *Cliente ativado* / *Acompanhar depois*; *Sem retorno* virou um select **Contratado / Não contratado** (campo `contratacao`), que começa vazio e é **obrigatório** quando houve conexão.

#### Aba Interações

- Filtros na mesma linha da busca: pills **Todos / Falamos / Não atendeu** e **Todos / Ativado / Acompanhar / Contratado / Não contratado**, além do período do topo.
- Coluna **Resultado** mostra também o selo de contratação.
- Coluna **Sinais** mostra o advogado no selo de interesse e os novos selos 👍 Satisfeito / 👎 Insatisfeito, Sem interesse e Não indicaria.

#### Visão geral

- Layout em **2 tabelas por linha, metade da largura cada**, nesta ordem: Funil · Resultado da abordagem / Interesse por serviço · Atividade no período / Desempenho por SDR · Por advogado / Conquistas · Contatos por tipo.
- Novo indicador **Contratados** (com taxa de conversão sobre as conexões).
- Cada indicador mostra a **variação vs período anterior** (mês anterior, mesmos N dias antes ou intervalo equivalente; contagens em %, taxas em p.p.).
- **Funil**: "Ativações + indicações" separado em *Clientes ativados* e *Indicações geradas*; nova etapa final *Contratados*.
- Novos painéis **Resultado da abordagem** e **Por advogado** (interessados × contratados).
- **Atividade no período**: barras por dia (contatos em dourado, conexões em verde), com resumo de total, média e pico.
- **Conquistas** inclui contratações (com o advogado).

#### Por SDR

- Nova coluna **Contratados** (com taxa de conversão), indicador "Mais contratações" e Contratados no detalhe de cada SDR.

#### Documentação

- `HISTORICO_MELHORIAS.md` foi incorporado a este README (seção **Histórico de melhorias**) e removido.
- README revisado: estrutura completa de arquivos, endereços de cada área, seções do Comercial, Relacionamento e Administração, modelo de permissões (`canAccess` por painel) e cobertura atual dos testes.
- Novo `CLAUDE.md` com a regra de manter o README sempre atualizado e o padrão de 2 painéis por linha.

### Implantação

- Publicar as regras: `firebase deploy --only firestore:rules`.

---

### Atualizacao complementar (Junho 2026)

### Administracao de usuarios (Setembro 2026)

- O painel `admin.html` passou a criar contas diretamente no Firebase Authentication com email e senha inicial.
- O mesmo cadastro grava as permissões de painéis no documento correspondente de `admin_users`.
- A edição mantém a senha atual quando o campo de nova senha fica vazio.
- O botão de exclusão remove o perfil de acesso em `admin_users`, com confirmação; a remoção da conta de Authentication continua sendo uma operação administrativa separada.
- Os estilos do formulário administrativo foram centralizados em `styles/admin-form.css`, mantendo campos e painéis com o padrão visual arredondado do projeto.

#### Backup automatico (GitHub Actions)

- Workflow dedicado para backup diario/manual do Firestore
- Arquivo exportado, comprimido e criptografado (AES-256)
- Retencao automatica de 7 dias para artefatos
- Atualizacao das actions para versoes compativeis com Node 24

#### Endurecimento do importador

- Remocao da acao destrutiva de "limpar colecao"
- Reautenticacao obrigatoria (usuario e senha) para:
  - Importar
  - Exportar backup
  - Renumerar

#### Auditoria de operacoes

- Registro de historico em `meta/importAudit` contendo:
  - quem executou (`uid` e `email`)
  - o que executou (`action`)
  - quando executou (`at`)
  - detalhes da operacao (`details`)
- Politica de limite: manter os ultimos 300 eventos

#### Sugestao registrada

- Adicionar botao "Ver historico" no `import-firestore.html` para consulta da auditoria diretamente na interface.

---

### Migração para Firebase (Ontem)

Antes das melhorias de hoje, o projeto foi migrado do fluxo local baseado em arquivos para uma arquitetura em Firebase.

#### Estrutura anterior
- Dashboard local com suporte de servidor Python e base em JSON
- Arquivos do fluxo antigo:
  - `OB_Server.py`
  - `ob_data.json`
  - `run_server.bat`

#### O que foi feito na migração
- Configuração do projeto no **Firebase**
- Integração do dashboard com **Cloud Firestore**
- Importação da base JSON existente para o Firestore
- Adaptação da aplicação para leitura e escrita online
- Configuração do **Firebase Auth** para controle de acesso
- Ajuste da base para operação centralizada, sem depender do servidor local em Python

#### Resultado da migração
- Os dados passaram a ficar centralizados no Firestore
- O dashboard deixou de depender do fluxo local com arquivo JSON como fonte principal
- A autenticação passou a fazer parte do fluxo da aplicação
- O sistema ficou preparado para regras de acesso por usuário/admin

---

### Resumo Geral

Após a migração para Firebase, o projeto passou por três fases de refatoração focadas em **segurança**, **organização** e **boas práticas**, seguidas de uma fase de limpeza visual.

---

### Fase 1 — Segurança de Dados e XSS

#### Problemas identificados
- `SEED_DATA` continha nomes reais de clientes embutidos no HTML fonte público
- Renderização de dados diretamente com `innerHTML` sem sanitização (vulnerabilidade XSS)
- Ausência de Content Security Policy (CSP)

#### O que foi feito
- **`SEED_DATA` esvaziado** → `const SEED_DATA = [];`
- **Funções de escape criadas** em `dashboard.js`:
  - `escHtml(v)` — escapa `& < > ' "` para entidades HTML
  - `escAttr(v)` — escapa atributos HTML (inclui backtick)
  - `escJsSQ(v)` — escapa aspas simples em strings JS
- Todas as chamadas de `innerHTML` com dados dinâmicos passaram a usar `escHtml()` / `escAttr()`
- **CSP adicionada** no `<head>` do HTML:
  ```html
  <meta http-equiv="Content-Security-Policy" content="
    default-src 'self' https: data: blob:;
    script-src 'self' https:;
    style-src 'self' 'unsafe-inline' https:;
    connect-src 'self' https://*.googleapis.com https://*.firebaseio.com ...;
  ">
  ```

---

### Fase 2 — Remoção de Handlers Inline

#### Problema identificado
- ~47 atributos `onclick`, `onchange`, `oninput` diretamente no HTML
- Padrão conflita com CSP restritiva e dificulta manutenção

#### O que foi feito
- Todos os handlers inline foram removidos do HTML
- Substituídos por `addEventListener` centralizados na função `bindStaticEvents()` em `dashboard.js`
- Uso de **event delegation** para elementos dinâmicos:
  - `ctbody` → editar/excluir por `data-action` + `data-uid`
  - `pag-btns` → paginação por `data-page`
  - `view-cfg` → adicionar/remover configurações por `data-cfg-add-key` / `data-remove-cfg-key`
  - `month-bar` → filtro de mês por `data-month`
  - `photo-rank` → upload de foto por `data-photo-input-id`

---

### Fase 3 — Separação de Arquivos e CSP Final

#### Problema identificado
- Todo CSS e JS estavam embutidos no HTML (arquivo único com +2.000 linhas)
- `unsafe-inline` necessário no `script-src` enquanto JS ficasse inline

#### O que foi feito

##### Arquivos criados
| Arquivo | Conteúdo |
|---|---|
| `styles/dashboard.css` | Todo o CSS extraído do `<style>` |
| `scripts/dashboard.js` | Todo o JS extraído do `<script>` |
| `firestore.rules` | Regras de segurança do Firestore |

##### HTML resultante (`OB_Dashboard_Rede.html`)
- Apenas marcação + referências externas
- `unsafe-inline` removido do `script-src` (CSP mais restritiva)

##### `firestore.rules` — Regras de produção
- Leitura: qualquer usuário autenticado
- Escrita: apenas admins (duas opções de controle)
  - **Opção A:** Custom claim `admin: true` no token Firebase Auth
  - **Opção B:** UID listado em `/meta/security.adminUids` (recomendada)
- Validação de campos em `contratos`: tipos, tamanhos e valores permitidos
- `uid` imutável após criação
- Bloqueio padrão para todas as outras coleções

---

### Fase 4 — Limpeza Visual (Encoding)

#### Problema identificado
- A extração dos arquivos causou corrupção de encoding (mojibake) em caracteres especiais
- Acentos, emojis e símbolos foram substituídos por `?` ou sequências incorretas

#### O que foi feito

**PowerShell** — remoção de caracteres de substituição (`U+FFFD`):
```powershell
$files = @("OB_Dashboard_Rede.html","scripts/dashboard.js","styles/dashboard.css")
foreach($f in $files){
  $c = Get-Content -Path $f -Raw
  $c = $c -replace [string][char]0xFFFD, ''
  Set-Content -Path $f -Value $c -Encoding utf8
}
```

**Restaurações no HTML** (via HTML entities):
| Antes | Depois |
|---|---|
| `Oliveira & Benedet - Dashboard` | `Oliveira & Benedet — Dashboard` (`&#8212;`) |
| `Configuracoes` | `Configurações` |
| `Atualizar` | `↻ Atualizar` (`&#8635;`) |
| `Limpar` | `✕ Limpar` (`&#10005;`) |
| `Confirmar Exclusao` | `Confirmar Exclusão` |
| Ícones cfg: `A`, `Ac`, `Adv`... | `🏛 ⚡ 👤 📋 📡 📅` (HTML entities) |
| Fechar modal: `-` | `×` (`&times;`) |

**Restaurações no JS** (via Unicode escapes):
| Antes | Depois |
|---|---|
| `MEDALS=['#1','#2','#3',...]` | `MEDALS=['🥇','🥈','🥉',...]` |
| Indicadores de sort: `asc/desc/sort` | `↑ ↓ ↕` (`\u2191 \u2193 \u2195`) |
| Botões tabela: `Edit` / `Del` | `✏` / `🗑` (HTML entities em template string) |
| Ícone câmera: `Foto` | `📷` |
| Paginação: `<` / `>` | `‹` / `›` (`&lsaquo; &rsaquo;`) |
| `TIPOS`: texto com Êxito corrompido | `\u00C9xito` (Unicode escape) |

---

### Como Tornar um Usuário Admin

1. Acesse **Firebase Console → Authentication → Users** e copie o **User UID**
2. Acesse **Firestore Database → Data**
3. Crie (ou edite) o documento: `meta / security`
4. Adicione o campo:
   - **Field:** `adminUids`
   - **Type:** `array`
   - **Value:** o UID copiado
5. Salve — o usuário terá acesso de escrita imediatamente

Para adicionar mais admins no futuro, basta adicionar mais UIDs ao mesmo array.

---

### Estrutura Final do Projeto

```
escritorio/
├── index.html               # Painel inicial com links para as áreas
├── OB_Dashboard_Rede.html   # Rota de compatibilidade para o dashboard
├── firebase-config.js       # Configuração Firebase local (no .gitignore)
├── firebase-config.public.js# Configuração Firebase pública
├── firebase.json            # Configuração de hospedagem Firebase
├── firestore.rules          # Regras de segurança Firestore
├── styles/
│   └── dashboard.css        # Todo o CSS
└── scripts/
    ├── dashboard.js         # Toda a lógica da aplicação
    └── import-firestore.html# Utilitário de importação de dados (uso pontual)
```

---

### Pendências Futuras (Opcionais)

- [x] `README.md` com instruções de setup e deploy
- [x] `.gitignore` para excluir arquivos desnecessários do repositório
- [ ] Perfis de acesso mais refinados no Firebase Auth (ex.: somente leitura vs. admin)
- [x] Testes básicos de regressão

---

### Recomendações Futuras (04/05/2026)

As itens abaixo foram identificados na análise técnica do projeto e registrados para implementação futura, quando o controle de acesso for formalizado.

#### Status operacional atual (06/05/2026)

No momento, o aplicativo continua restrito a um grupo pequeno de 4 pessoas.

Por decisão operacional, as regras do Firestore permanecem temporariamente mais abertas para usuários autenticados, evitando atrito de uso enquanto o acesso ainda é controlado manualmente.

Isso significa que o endurecimento com diferenciação real entre usuário comum e admin foi adiado de forma consciente para a próxima fase de expansão.

#### Gestão de Usuários (contexto atual)

Por enquanto, usuários são adicionados manualmente no Firestore via painel Firebase Console. O grupo de acesso é isolado e controlado diretamente pelo array `adminUids` em `meta/security`. Firebase Auth foi configurado mas não há diferenciação de perfis dentro do app — todos os usuários autenticados têm o mesmo nível de acesso na interface.

#### Firestore Rules — Restrições de update/delete para admins

Atualmente `update` e `delete` da coleção `contratos` permitem qualquer usuário autenticado. Quando o controle de perfis for necessário, as regras devem evoluir para:

```javascript
function isAdmin() {
  return signedIn() &&
    request.auth.uid in get(/databases/$(database)/documents/meta/security).data.adminUids;
}

match /contratos/{docId} {
  allow read:   if signedIn();
  allow create: if signedIn() && validContrato(request.resource.data);
  allow update: if isAdmin();
  allow delete: if isAdmin();
}
```

Obs: leitura do documento `meta/security` dentro da regra tem custo de 1 leitura adicional por operação — aceitável para operações de escrita, mas deve ser avaliado se for aplicado a leituras também.

Enquanto isso, manter esse modelo só é aceitável porque o acesso ainda é limitado e conhecido. Ao abrir o sistema para mais usuários, essa alteração deixa de ser opcional e passa a ser prioridade imediata.

#### Testes Firestore Rules — Cobertura de admin

Quando as regras acima forem implementadas, adicionar os seguintes casos de teste em `tests/firestore.rules.test.mjs`:

- Deve **negar** `delete` para usuário autenticado sem permissão de admin
- Deve **permitir** `delete` para usuário com UID em `adminUids`
- Deve **negar** `update` para não-admin
- Deve **permitir** `update` para admin
- Validação de tipo do campo `etapa` (deve ser inteiro 1–5)
- Validação de tamanho de campos string (ex: `cliente` max 200 chars)
- Campo `uid` imutável após criação (`request.resource.data.uid == resource.data.uid`)

#### Testes E2E — Fluxos adicionais

Quando o fluxo de autenticação for estabilizado, adicionar em `tests/e2e/smoke.spec.js`:

- Login e logout com credenciais de teste
- Criar novo registro via modal e verificar aparição no painel
- Editar um registro existente e confirmar a persistência
- Excluir um registro com confirmação
- Filtrar por advogado e verificar resultado
- Busca textual retorna resultados esperados
- Paginação avança e retrocede corretamente

---

### Fase 7 — Limpeza do Repositório (03/05/2026)

#### Objetivo
Remover do repositório todos os arquivos que não são utilizados pelo site publicado no GitHub Pages / Firebase Hosting.

#### O que foi removido

| Arquivo/Pasta | Motivo |
|---|---|
| `05. DASHBOARD/` *(pasta inteira)* | Versões antigas do dashboard, dados CSV/JSON locais, servidor Python (`OB_Server.py`) — arquivos de trabalho/histórico sem uso no site |
| `tests/regression.test.mjs` | Arquivo de testes unitários — não faz parte da build publicada |
| `tests/` *(pasta vazia)* | Removida após exclusão do arquivo de testes |

#### Mantidos intencionalmente

| Arquivo | Motivo |
|---|---|
| `scripts/import-firestore.html` | Utilitário de importação de dados ainda em uso pontual |
| `firebase-config.js` | Configuração local (já ignorada pelo `.gitignore` e pelo `firebase.json`) |
| `HISTORICO_MELHORIAS.md` e `README.md` | Documentação — ignoradas pelo `firebase.json` na hospedagem |

---

### Fase 5 — Paridade Visual com Versão Final (03/05/2026)

#### Objetivo
Alinhar `OB_Dashboard_Rede.html` + `dashboard.js` + `dashboard.css` à versão de referência
`05. DASHBOARD/OB_Dashboard_2026-04-30 versão final.html`, preservando toda a infraestrutura
Firebase/Auth/CSP/sync já existente.

#### Mudanças em `scripts/dashboard.js`

##### Rótulos de seções corrigidos
| Antes | Depois |
|---|---|
| `"Advogado × Mês · Resumo"` | `"Advogado × Mês · Resumo Executivo"` |
| `"Contratos por Advogado - por Mês"` | `"Contratos Assinados por Advogado — por Mês"` |
| `"Tempo Médio no Comercial"` | `"Tempo Médio no Comercial — Permanência da Pasta"` |

##### KPIs do dashboard alinhados à versão final
- Conjunto final: **Total Contratos, Em Andamento, Concluídos, Variação, Tempo Médio**
- Adicionado helper `isDoneRecord()` para calcular status concluído

##### Typos corrigidos
- `"Área Líer"` → `"Área Líder"`
- `"Advogado Líer"` → `"Advogado Líder"`

##### Linguagem "Contrato" → "Registro"
- Modal: `"Novo/Editar Contrato"` → `"Novo/Editar Registro"`
- Mensagens de exclusão: `"contrato"` → `"registro"`
- Contador de registros: `"(n)"` → `"— n registros"`

##### Widgets dinâmicos do dashboard
- Contêiner de widgets com ordenação configurável pelo usuário
- Persistência da ordem em `localStorage`
- Widget de **Tempo Médio no Comercial** adicionado

##### Cards da aba Registros migrados para estrutura final
- `.reg-hdr` com grid header: `.reg-cli`, `.pdots`, `.reg-meta`, badges, `.reg-btn`
- `.reg-panel` expansível com `.panel-body`
- `.etapa-bar` com botões `.eb`
- `.dg` grade de datas com campos `.ifield`
- `.dur-strip` / `.dur-grid` para cálculo de duração
- `.docs-sel` com `.doc-chip.sel` (substituiu `.pendente`)
- `.pfooter` com `.pstatus` e `.pacts`
- `toggleRegCard()` atualizado para novos IDs de painel
- doc-chip toggle: classe `pendente` → `sel`

##### KPI cards superiores da aba Registros removidos
- Função `renderRegKpis()` removida
- Chamada de `renderRegKpis()` removida

#### Mudanças em `OB_Dashboard_Rede.html`

- `#sync-bar` movido do topo (após o header) para o **rodapé** da página (antes dos modais), dentro de `#app`
- `<div class="kpi-row" id="reg-kpi-row">` removido da view `#view-reg`
- Placeholder do campo de busca: `""` → `"Buscar..."`
- Título padrão do modal: `Novo Registro`

#### Mudanças em `styles/dashboard.css`

##### Barra de sync convertida para rodapé
- `.sync-bar`: `position:relative`, `border-top` (em vez de `border`), sem `margin-bottom`
- `#app`: `padding-bottom` aumentado para acomodar a barra de rodapé

##### Cards do dashboard compactados
- `.kpi-val`: font-size `38px` → `30px`; `.kpi`: padding `18px` → `14px`
- `.card`: padding reduzido; `.ct`: `margin-bottom` reduzido
- `.mc-n`: font-size `46px` → `36px`, padding ajustado
- `.pr` (foto rank): gaps menores; `.av` `46px` → `40px`; `.pr-n` font-size `26px` → `21px`

##### Cards da aba Registros ajustados ao tamanho da versão final
- `.reg-hdr`: padding e gap reduzidos
- `.reg-cli`: font-size `13px`
- `.reg-btn`: tamanho reduzido
- `.panel-body`: padding reduzido
- `.pfooter`: padding reduzido
- Regra `#view-reg .kpi-row` removida (grid de 4 colunas que não existe mais)

##### Alturas dos canvas de gráficos ajustadas
- `evolChart`: `210px`
- `advChart`: `240px` → `220px`
- Donuts: `170px`

---

### Fase 6 — Consolidação de Dados e Melhorias de UX (01–03/05/2026)

#### 6.1 Consolidação e importação de dados para o Firestore

##### Problema
O Firestore continha apenas 68 registros (fonte: `ob_data.json`), enquanto 6 arquivos HTML diferentes cada um embutia datasets maiores (até 182 registros), gerados por usuários distintos ao longo do tempo.

##### O que foi feito

**Exportação individual por HTML (PowerShell)**
- Extraído o array `SEED_DATA` de cada um dos 6 arquivos HTML
- Gerado um CSV por arquivo na pasta `05. DASHBOARD/exports_csv_por_html/`:

| Arquivo CSV | Registros |
|---|---|
| `OB_Dashboard_2026-04-27.csv` | 73 |
| `OB_Dashboard_2026-04-28_1_somente_dados_mês_março_e_abril.csv` | 104 |
| `OB_Dashboard_2026-04-30.csv` | 182 |
| `OB_Dashboard_2026-04-30_versão_final.csv` | 145 |
| `OB_Dashboard_ATUALIZADO_4.csv` | 181 |
| `OB_Dashboard_Rede.csv` | 68 |

**Agrupamento**
- Todos os CSVs concatenados em `00_AGRUPADO_TODOS_CSVS.csv` (734 linhas, coluna `origem_csv` identificando a fonte)
- Delimitador `;` para compatibilidade com Excel BR

**Merge / deduplicação (`merge_dedup.ps1`)**
- Agrupamento por `uid + data + cliente`
- Campos com conflito entre fontes: unidos com ` | `
- Coluna `origem_csv`: fontes listadas separadas por ` | `
- Coluna `n_fontes`: quantidade de arquivos que contribuíram para o registro
- Resultado: **498 registros únicos** em `00_MESCLADO_DEDUP_v2.csv`

> **Lição aprendida (PowerShell encoding):**  
> `Get-Content` e `Import-Csv -Encoding UTF8` corrompem acentos.  
> Solução: `[System.IO.File]::ReadAllBytes()` + `[System.Text.Encoding]::UTF8.GetString()`.  
> Para gravação com BOM (compatibilidade Excel): `New-Object System.Text.UTF8Encoding $true`.

**Conversão CSV → JSON (`csv_para_json.ps1`)**
- Campos excluídos do JSON: `origem_csv`, `n_fontes` (metadados do merge)
- Campo `etapa` convertido para inteiro
- Campo `docsPendentes` inicializado como array vazio `[]`
- Gerado `importar_firestore.json` (331 KB, 498 registros)

**Importação via `scripts/import-firestore.html`**
- Login com Firebase Auth
- Upload do `importar_firestore.json`
- Opção "Pular registros que já existem" ativada por padrão
- 498 registros importados para a coleção `contratos` no Firestore

---

#### 6.2 Remoção da aba Contratos da navegação

##### Motivo
A aba **Contratos** (tabela paginada) e a aba **Registros** (cards com pipeline) exibiam essencialmente os mesmos dados. Manter as duas causava redundância e confusão.

##### O que foi feito — `OB_Dashboard_Rede.html`
- Removido o botão `<button id="tab-ct" data-view="ct">Contratos</button>` da barra de navegação
- A `view-ct` (tabela) permanece no HTML para eventuais usos internos, mas não é mais acessível pelo menu

---

#### 6.3 Ícones nas abas de navegação

Adicionados ícones nas abas para melhor identidade visual:

| Aba | Antes | Depois |
|---|---|---|
| Dashboard | `Dashboard` | `📊 Dashboard` (`&#128202;`) |
| Registros | `📁 Registros` | sem mudança |
| Configurações | `Configurações` | `⚙ Configurações` (`&#9881;`) |

---

#### 6.4 Paginação na aba Registros

##### Problema
Com 498 registros no Firestore, a aba Registros renderizava todos os cards de uma só vez, tornando a página lenta e pesada.

##### O que foi feito

**`OB_Dashboard_Rede.html`**
- Adicionada barra de paginação abaixo de `#reg-list`:
  ```html
  <div class="pag">
    <div class="pag-info" id="reg-pag-info"></div>
    <div class="pag-btns" id="reg-pag-btns"></div>
  </div>
  ```

**`scripts/dashboard.js`**
- Estado de página: `let regPg=1`
- Tamanho de página: `const REG_PG=12`
- `renderReg()` atualizada para fatiar a lista: `list.slice((regPg-1)*REG_PG, regPg*REG_PG)`
- Botões de navegação gerados dinamicamente com `data-reg-page`, reutilizando estilos `.pb2` já existentes
- Reset para página 1 ao aplicar qualquer filtro (busca, mês, advogado, etapa) ou limpar filtros
- Função `goRegPg(p)` para navegar entre páginas via event delegation em `#reg-pag-btns`

##### Resultado
- Apenas 12 cards renderizados por vez (em vez de 498)
- Filtros continuam funcionando normalmente, reiniciando na página 1
- Ações dos cards (salvar, excluir, etapa, docs) preservadas sem alteração

---

### Fase 8 — Sincronização Firebase e Melhorias de UX (03/05/2026)

#### 8.1 Substituição do polling por listener em tempo real (onSnapshot)

##### Problema
A sincronização era feita com `setInterval` a cada 30s, causando re-renders completos da página periodicamente, mesmo sem alterações nos dados.

##### O que foi feito — `scripts/dashboard.js`
- Removido `startAutoSync()` (que usava `setInterval`)
- Criada função `startRealtimeSync()` com `fbDb.collection('contratos').onSnapshot(...)`
- Merge inteligente: para cada doc recebido, compara `updatedAt` local vs. remoto — só sobrescreve se a versão remota for mais recente
- Registros excluídos remotamente são removidos do array local
- Listener cancelado automaticamente ao fazer logout (`unsubContratos()`)
- Status da barra de sync exibe `"Tempo real"` em vez de `"Firebase conectado"`
- Variável `unsubContratos` armazena a função de cancelamento do listener

---

#### 8.2 Versionamento com campo `updatedAt`

##### Problema
Sem controle de versão, duas abas abertas simultaneamente podiam sobrescrever dados uma da outra.

##### O que foi feito
- `serverSave(record)` agora define `record.updatedAt = Date.now()` antes de gravar no Firestore
- `serverSave` passa a retornar `true` (sucesso) ou `false` (falha)
- `saveC` (modal) e `saveReg` (painel inline) usam o retorno para decidir se fecham ou não
- Adicionado `updatedAt` à lista de campos permitidos em `firestore.rules` dentro de `validContrato()`

---

#### 8.3 Confirmação de save antes de atualizar a UI

##### Problema
A UI atualizava otimisticamente antes da confirmação do Firebase — se o save falhasse, o dado errado ficava exibido.

##### O que foi feito — `saveC()` e `saveReg()`
- Botão "Salvar" desabilitado e texto alterado para `"Salvando..."` durante a operação
- Modal/painel só fecha após retorno `true` de `serverSave`
- Se o save falhar:
  - Botão reabilitado
  - Modal/painel permanece aberto
  - Mudança otimista no array `DB` é revertida (apenas em `saveC` para novos registros)

---

#### 8.4 Guarda de edição durante sync (`isEditing`)

- Variável `isEditing` adicionada: `true` enquanto modal ou painel inline estiver aberto
- `onSnapshot` ignora atualizações remotas enquanto `isEditing === true`
- `isEditing` volta para `false` ao fechar modal (`closeM`) ou ao salvar painel (`saveReg`)

---

#### 8.5 Trava contra chamadas paralelas (`isSyncing`)

- `loadFromFirebase()` retorna imediatamente se `isSyncing === true`
- Evita múltiplas requisições simultâneas ao Firestore na inicialização

---

#### 8.6 Campo Data = Data de Chegada no modal "Novo Registro"

##### O que foi feito
- O campo `Data` do modal (id `m-data`) passou a preencher tanto `data` quanto `dtChegada` ao salvar
- Ao editar um registro existente, o campo exibe `dtChegada` (com fallback para `data` em registros antigos)
- `saveC()` extrai `dtChegadaVal` e aplica nos dois campos

---

#### 8.7 Pré-preenchimento do Mês de Referência

- Ao abrir "Novo Registro", o campo Mês de Referência é pré-preenchido com o mês atual do calendário (`MESES_REF[new Date().getMonth()]`)
- Se houver um mês ativo selecionado no dashboard, esse é usado em vez do mês atual

---

#### 8.8 Ordenação dos meses de Janeiro a Dezembro

- `fillSelects()` agora ordena o campo `m-mes` usando a posição em `MESES_REF` como chave de ordenação
- Meses não encontrados em `MESES_REF` vão para o final da lista

---

#### 8.9 Ordenação padrão dos registros por número/controle

- Aba Registros (`getRegView`): ordenação padrão alterada de `data` decrescente para `numero` decrescente — o registro mais recente (maior número) aparece primeiro
- Tabela (aba Contratos interna): `sortCol` padrão alterado para `'numero'`, `sortDir` para `-1`

---

#### 8.10 Atualização completa do body após salvar/excluir

- `saveC()` agora chama `renderDash(); renderTbl(); renderReg()` após salvar com sucesso
- `saveReg()` agora chama `renderDash(); renderTbl(); renderReg()` após salvar com sucesso
- Exclusão já atualizava tudo — mantido sem alteração

---

#### 8.11 Correção de erros de JavaScript no console

##### Problema
`renderTbl()` tentava acessar elementos HTML (`ct-count`, `ctbody`, `pag-info`, `pag-btns`) que não existem na página atual (remanescentes da aba Contratos removida), causando `TypeError: Cannot set properties of null`.

##### O que foi feito
- Adicionadas verificações nulas (`if(!element) return`) antes de cada acesso a esses elementos
- `renderTbl()` retorna silenciosamente quando os elementos não estão presentes no DOM

---

#### 8.12 CSP — hash de script inline permitido

Aviso de Content-Security-Policy reportado pelo navegador referente a um script inline (provavelmente injetado por extensão ou ferramenta). O hash SHA256 fornecido pelo navegador foi adicionado à diretiva `script-src`:

```html
script-src 'self' https: 'sha256-vvt4KWwuNr51XfE5m+hzeNEGhiOfZzG97ccfqGsPwvE='
```

