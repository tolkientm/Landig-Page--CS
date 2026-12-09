/**
 * David Passos Advocacia — Planilha de leads + conversões offline do Google Ads
 *
 * COMO INSTALAR (5 minutos):
 * 1. Crie uma Planilha Google nova. Menu Extensões > Apps Script.
 * 2. Apague o código que aparecer e cole este arquivo inteiro. Salve.
 * 3. Implantar > Nova implantação > Tipo: "App da Web".
 *      Executar como: Eu   |   Quem pode acessar: Qualquer pessoa
 * 4. Autorize e copie a URL que termina em /exec.
 * 5. No script.js da landing page, cole essa URL em CONFIG.leadWebhookUrl.
 *
 * A planilha recebe uma linha a cada contato pelo WhatsApp, com o PROTOCOLO
 * (o mesmo que aparece no fim da mensagem do cliente) e o GCLID do anúncio.
 * Nenhum nome, telefone ou informação do caso é gravado aqui.
 *
 * QUANDO UM CLIENTE CONTRATAR:
 * - Procure o protocolo da conversa na aba "Leads".
 * - Escreva SIM na coluna "Contratou", a data em "Data contratação" e,
 *   se quiser, o valor dos honorários.
 * - Menu "Google Ads" > "Gerar arquivo de importação".
 * - Baixe a aba "Importar Google Ads" como CSV e envie em:
 *   Google Ads > Metas > Conversões > Uploads.
 */

var ABA_LEADS = 'Leads';
var ABA_IMPORT = 'Importar Google Ads';
// Precisa ser IGUAL ao nome da ação de conversão offline criada no Google Ads.
var NOME_CONVERSAO_OFFLINE = 'Contrato fechado - Crimes Sexuais';
var FUSO = 'America/Sao_Paulo';

var CABECALHO = [
  'Data/hora', 'Protocolo', 'Botão', 'Landing page', 'Página',
  'GCLID', 'GBRAID', 'WBRAID',
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'Chegada ao site',
  'Contratou (SIM/NÃO)', 'Data contratação', 'Valor (R$)'
];

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var d = JSON.parse(e.postData.contents);
    var aba = obterAba_(ABA_LEADS);
    if (aba.getLastRow() === 0) {
      aba.appendRow(CABECALHO);
      aba.setFrozenRows(1);
    }
    aba.appendRow([
      new Date(), limpar_(d.protocolo), limpar_(d.origem), limpar_(d.lp), limpar_(d.pagina),
      limpar_(d.gclid), limpar_(d.gbraid), limpar_(d.wbraid),
      limpar_(d.utm_source), limpar_(d.utm_medium), limpar_(d.utm_campaign),
      limpar_(d.utm_term), limpar_(d.utm_content), limpar_(d.chegada),
      '', '', ''
    ]);
    return ContentService.createTextOutput('ok');
  } catch (err) {
    return ContentService.createTextOutput('erro');
  } finally {
    lock.releaseLock();
  }
}

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Google Ads')
    .addItem('Gerar arquivo de importação', 'gerarImportacao')
    .addToUi();
}

function gerarImportacao() {
  var leads = obterAba_(ABA_LEADS).getDataRange().getValues();
  var saida = obterAba_(ABA_IMPORT);
  saida.clear();
  saida.appendRow(['Parameters:TimeZone=' + FUSO]);
  saida.appendRow(['Google Click ID', 'Conversion Name', 'Conversion Time', 'Conversion Value', 'Conversion Currency']);

  var total = 0;
  for (var i = 1; i < leads.length; i++) {
    var r = leads[i];
    var gclid = r[5];
    var contratou = String(r[14]).trim().toUpperCase();
    if (!gclid || contratou !== 'SIM') continue;
    var data = r[15] instanceof Date ? r[15] : new Date();
    saida.appendRow([
      gclid,
      NOME_CONVERSAO_OFFLINE,
      Utilities.formatDate(data, FUSO, 'yyyy-MM-dd HH:mm:ss'),
      r[16] || '',
      'BRL'
    ]);
    total++;
  }
  SpreadsheetApp.getUi().alert(total + ' conversão(ões) prontas na aba "' + ABA_IMPORT + '". Baixe como CSV e envie ao Google Ads.');
}

function obterAba_(nome) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(nome) || ss.insertSheet(nome);
}

function limpar_(v) {
  v = (v === undefined || v === null) ? '' : String(v).slice(0, 300);
  // Impede que um valor vire fórmula na planilha
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}
