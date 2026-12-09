# Guia de configuração: Google Tag Manager + Google Ads + GCLID

Landing page: `davidpassosadvocacia.com.br/defesa-sigilosa`

## O que já está instalado na página

| Item | Onde | O que faz |
|---|---|---|
| Google Tag Manager | `index.html` (head e logo após o `<body>`) | Carrega todas as tags. Fica desligado enquanto o ID for `GTM-XXXXXXX`. |
| Consent Mode v2 | `index.html` (head) | Informa ao Google a escolha do visitante. Personalização de anúncios fica sempre desligada (remarketing é proibido para temas criminais). |
| Aviso de cookies (LGPD) | `index.html` + `script.js` | Barra com "Aceitar" e "Recusar". A escolha fica salva no navegador. |
| Captura de GCLID / GBRAID / WBRAID / UTMs | `script.js` | Guarda por 90 dias os dados do clique no anúncio, mesmo se a pessoa voltar depois sem o `?gclid=` na URL. |
| Protocolo do lead | `script.js` | Gera um código (ex.: `DP-7K3QX`) que vai no fim da mensagem do WhatsApp. É o que liga a conversa ao anúncio. |
| Evento de conversão | `script.js` | Cada clique em botão de WhatsApp envia `whatsapp_click` ao dataLayer com `lead_id`, `gclid` e `botao_origem`. |
| Política de Privacidade | `privacidade.html` | Linkada no rodapé e no aviso de cookies. |

## Passo 1: Google Ads (conversão)

1. Google Ads > **Metas > Conversões > Nova ação de conversão > Site**.
2. Configure manualmente:
   - Nome: `Clique WhatsApp - Crimes Sexuais`
   - Categoria: **Contato**
   - Valor: não usar (ou um valor fixo estimado por lead)
   - Contagem: **Uma**
   - Janela de conversão: 30 dias
3. Na tela de instalação, escolha **Usar o Gerenciador de tags do Google** e anote:
   - **ID da conversão** (só números, ex.: `123456789`)
   - **Rótulo da conversão** (ex.: `AbCdEfGhIjKlMn`)
4. **Configurações da conta > Tagueamento automático: ATIVADO.** Sem isso não existe GCLID.

## Passo 2: Google Tag Manager

1. Crie uma conta em tagmanager.google.com e um contêiner **Web**. Anote o ID (`GTM-ABC1234`).
2. No `index.html`, troque `GTM-XXXXXXX` pelo seu ID **em dois lugares**: no `<head>` e no `<noscript>` logo após o `<body>`.
3. No GTM: **Administrador > Importar contêiner**
   - Arquivo: `gtm-container-importar.json`
   - Espaço de trabalho: Existente (Default)
   - Opção: **Mesclar > Substituir tags, acionadores e variáveis conflitantes**
4. Em **Variáveis**, edite:
   - `CONST - Google Ads ID (numeros)`: cole o ID da conversão (só números)
   - `CONST - Rotulo conversao WhatsApp`: cole o rótulo
5. Clique em **Visualizar** para testar (passo 4) e depois em **Enviar > Publicar**.

O contêiner importado cria:

- **Google Tag - Google Ads**: dispara em todas as páginas.
- **Vinculador de conversões**: dispara em todas as páginas e guarda o GCLID em cookie próprio.
- **Google Ads - Conversão WhatsApp**: dispara no evento `whatsapp_click`. Usa o protocolo como ID da transação, então o mesmo visitante não conta duas vezes.

> Se a importação der erro, crie as 3 tags à mão com os mesmos nomes e configurações. O acionador é do tipo **Evento personalizado**, com nome de evento `whatsapp_click`.

## Passo 3 (recomendado): planilha de leads e contratos fechados

Clique no WhatsApp não é cliente. Para o Google aprender a trazer **quem contrata**, envie os contratos fechados de volta ao Google Ads.

1. Siga as instruções no topo do arquivo `planilha-leads.gs` (Planilha Google > Extensões > Apps Script > Implantar como App da Web).
2. Cole a URL `/exec` em `script.js` > `CONFIG.leadWebhookUrl`.
3. No Google Ads, crie uma segunda conversão: **Nova ação de conversão > Importar > Outras fontes de dados ou CRMs > Acompanhar conversões de cliques**, com o nome `Contrato fechado - Crimes Sexuais`. O nome precisa ser igual ao do `.gs`.
4. Quando alguém contratar: ache o protocolo da conversa na planilha e marque **SIM**. Depois use o menu **Google Ads > Gerar arquivo de importação**, baixe a aba como CSV e envie em **Conversões > Uploads**.

A planilha não grava nome, telefone nem informações do caso. Grava só o protocolo e os dados do anúncio.

## Passo 4: testar antes de ligar a campanha

1. No GTM, clique em **Visualizar** e abra a página com um GCLID de teste:
   `https://davidpassosadvocacia.com.br/defesa-sigilosa?gclid=TESTE123&utm_source=google`
2. Clique em um botão do WhatsApp. No Tag Assistant, confira:
   - evento `whatsapp_click` com `lead_id` e `gclid = TESTE123`
   - tag **Google Ads - Conversão WhatsApp** com status *Disparada*
3. A mensagem do WhatsApp deve terminar com `(Protocolo: DP-XXXXX)`.
4. Se a planilha estiver ligada, deve aparecer uma linha nova com o GCLID `TESTE123`. Apague essa linha depois.
5. No Google Ads, a conversão aparece como "Gravando conversões" em até 24 horas.

## Passo 5: configurações da campanha

- **Sufixo do URL final** (nível da conta ou da campanha):
  `utm_source=google&utm_medium=cpc&utm_campaign={campaignid}&utm_content={adgroupid}&utm_term={keyword}`
- **Meta da campanha:** use `Clique WhatsApp - Crimes Sexuais` como conversão principal. Se configurar a de contrato fechado, deixe-a como secundária até juntar cerca de 15 a 30 contratos.
- **Não use** remarketing, Correspondência do cliente nem segmentos personalizados. O Google bloqueia esses recursos em anúncios de advocacia criminal.
- Para cada grupo de anúncio (Custódia, Maria da Penha), use outra cópia da página com `landingPage` diferente no `script.js`. Assim os relatórios ficam separados.

## Onde trocar cada coisa

| O quê | Arquivo | Procure por |
|---|---|---|
| ID do GTM | `index.html` | `GTM-XXXXXXX` (2 vezes) |
| Número do WhatsApp / mensagem | `script.js` | `whatsappNumero`, `whatsappMensagem` |
| Tirar o protocolo da mensagem | `script.js` | `incluirProtocolo: false` |
| URL da planilha | `script.js` | `leadWebhookUrl` |
| Exigir aceite antes de medir | `index.html` | `var PADRAO = 'granted'` → `'denied'` |
| Google Ads sem GTM (não recomendado) | `script.js` | `googleAdsConversaoDireta` |
