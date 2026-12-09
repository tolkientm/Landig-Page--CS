/* =========================================================
   David Passos Advocacia — LP Defesa em Crimes Sexuais
   URL: davidpassosadvocacia.com.br/defesa-sigilosa
   ========================================================= */
(function () {
  'use strict';

  /* ---------- CONFIGURAÇÃO ---------- */
  var CONFIG = {
    // Número no formato internacional, só dígitos (55 + DDD + número)
    whatsappNumero: '5527999983156',
    // Mensagem DISCRETA: fica visível no celular do cliente, por isso não cita o tipo de crime.
    whatsappMensagem: 'Olá, vim pelo site. Preciso de um atendimento sigiloso sobre um caso criminal.',
    // Acrescenta "(Protocolo: DP-XXXXX)" no fim da mensagem. O código liga a conversa
    // do WhatsApp ao clique do anúncio (GCLID) na planilha de leads.
    incluirProtocolo: true,
    // Identifica esta LP nos relatórios
    landingPage: 'crimes_sexuais',
    // OPCIONAL: URL do Web App do Google Apps Script (arquivo planilha-leads.gs).
    // Deixe vazio para não enviar nada.
    leadWebhookUrl: '',
    // OPCIONAL: só use se NÃO for usar o GTM. Formato 'AW-123456789/AbCdEfGhIjK'.
    // Com o GTM configurado, deixe vazio para não contar a conversão em dobro.
    googleAdsConversaoDireta: ''
  };

  /* ---------- Armazenamento seguro ---------- */
  var DIA = 864e5;
  function ler(chave) {
    try { return JSON.parse(localStorage.getItem(chave)); } catch (e) { return null; }
  }
  function gravar(chave, valor) {
    try { localStorage.setItem(chave, JSON.stringify(valor)); } catch (e) {}
  }

  /* ---------- Atribuição: GCLID / GBRAID / WBRAID / UTMs ---------- */
  var CAMPOS = ['gclid', 'gbraid', 'wbraid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];

  function atribuicao() {
    var daUrl = {};
    var temAlgo = false;
    try {
      var q = new URLSearchParams(window.location.search);
      CAMPOS.forEach(function (k) {
        var v = q.get(k);
        if (v) { daUrl[k] = v.slice(0, 300); temAlgo = true; }
      });
    } catch (e) {}

    if (temAlgo) {
      // Último clique vence. O GCLID vale 90 dias no Google Ads.
      daUrl.chegada = new Date().toISOString();
      gravar('dp_attr', { d: daUrl, exp: Date.now() + 90 * DIA });
      return daUrl;
    }
    var salvo = ler('dp_attr');
    return (salvo && salvo.exp > Date.now()) ? salvo.d : {};
  }

  function protocolo() {
    var salvo = ler('dp_lead');
    if (salvo && salvo.exp > Date.now()) return salvo.id;
    var letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem 0/O, 1/I
    var id = 'DP-';
    for (var i = 0; i < 5; i++) id += letras.charAt(Math.floor(Math.random() * letras.length));
    gravar('dp_lead', { id: id, exp: Date.now() + 30 * DIA });
    return id;
  }

  var ATTR = atribuicao();
  var LEAD = protocolo();

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: 'dp_atribuicao',
    lp: CONFIG.landingPage,
    lead_id: LEAD,
    gclid: ATTR.gclid || '',
    gbraid: ATTR.gbraid || '',
    wbraid: ATTR.wbraid || '',
    utm_source: ATTR.utm_source || '',
    utm_medium: ATTR.utm_medium || '',
    utm_campaign: ATTR.utm_campaign || '',
    utm_term: ATTR.utm_term || '',
    utm_content: ATTR.utm_content || ''
  });

  /* ---------- Google Ads direto (sem GTM), opcional ---------- */
  if (CONFIG.googleAdsConversaoDireta) {
    var awId = CONFIG.googleAdsConversaoDireta.split('/')[0];
    var gs = document.createElement('script');
    gs.async = true;
    gs.src = 'https://www.googletagmanager.com/gtag/js?id=' + awId;
    document.head.appendChild(gs);
    window.gtag('js', new Date());
    window.gtag('config', awId);
  }

  /* ---------- Envio do lead para a planilha (opcional) ---------- */
  var enviado = false;
  function enviarLead(origem) {
    if (!CONFIG.leadWebhookUrl || enviado) return;
    enviado = true;
    var dados = JSON.stringify({
      protocolo: LEAD,
      origem: origem,
      lp: CONFIG.landingPage,
      pagina: window.location.origin + window.location.pathname,
      gclid: ATTR.gclid || '', gbraid: ATTR.gbraid || '', wbraid: ATTR.wbraid || '',
      utm_source: ATTR.utm_source || '', utm_medium: ATTR.utm_medium || '',
      utm_campaign: ATTR.utm_campaign || '', utm_term: ATTR.utm_term || '',
      utm_content: ATTR.utm_content || '', chegada: ATTR.chegada || ''
    });
    try {
      fetch(CONFIG.leadWebhookUrl, {
        method: 'POST', mode: 'no-cors', keepalive: true,
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: dados
      });
    } catch (e) {
      try { navigator.sendBeacon(CONFIG.leadWebhookUrl, dados); } catch (e2) {}
    }
  }

  /* ---------- Link do WhatsApp em todos os botões ---------- */
  var mensagem = CONFIG.whatsappMensagem + (CONFIG.incluirProtocolo ? ' (Protocolo: ' + LEAD + ')' : '');
  var waUrl = 'https://wa.me/' + CONFIG.whatsappNumero + '?text=' + encodeURIComponent(mensagem);

  document.querySelectorAll('.js-whatsapp').forEach(function (btn) {
    btn.setAttribute('href', waUrl);
    btn.setAttribute('target', '_blank');
    btn.setAttribute('rel', 'noopener');

    btn.addEventListener('click', function () {
      var origem = btn.getAttribute('data-origem') || 'desconhecida';

      // Evento de conversão para o GTM (acionador: Evento personalizado "whatsapp_click")
      window.dataLayer.push({
        event: 'whatsapp_click',
        botao_origem: origem,
        lp: CONFIG.landingPage,
        lead_id: LEAD,
        gclid: ATTR.gclid || ''
      });

      if (CONFIG.googleAdsConversaoDireta) {
        window.gtag('event', 'conversion', {
          send_to: CONFIG.googleAdsConversaoDireta,
          transaction_id: LEAD // evita contar o mesmo lead duas vezes
        });
      }

      enviarLead(origem);
    });
  });

  /* ---------- Aviso de cookies (LGPD) ---------- */
  var barra = document.getElementById('cookieBar');
  var flutuante = document.querySelector('.whatsapp-float');
  var escolha = null;
  try { escolha = localStorage.getItem('dp_consent'); } catch (e) {}

  function ajustarFlutuante() {
    if (!flutuante) return;
    flutuante.style.bottom = (barra && !barra.hidden) ? (barra.offsetHeight + 14) + 'px' : '';
  }

  if (barra && !escolha) {
    barra.hidden = false;
    ajustarFlutuante();
    window.addEventListener('resize', ajustarFlutuante);
    barra.querySelectorAll('[data-consent]').forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-consent');
        try { localStorage.setItem('dp_consent', v); } catch (e) {}
        window.gtag('consent', 'update', {
          ad_storage: v, ad_user_data: v, analytics_storage: v, ad_personalization: 'denied'
        });
        window.dataLayer.push({ event: 'consentimento_' + (v === 'granted' ? 'aceito' : 'recusado') });
        barra.hidden = true;
        ajustarFlutuante();
      });
    });
  }

  /* ---------- Animação de entrada ao rolar ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (el) { observer.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------- FAQ: mantém apenas uma resposta aberta ---------- */
  var faqItems = document.querySelectorAll('.faq__item');
  faqItems.forEach(function (item) {
    item.addEventListener('toggle', function () {
      if (item.open) {
        faqItems.forEach(function (outro) { if (outro !== item) outro.open = false; });
      }
    });
  });

  /* ---------- Carrossel de avaliações ---------- */
  var track = document.getElementById('reviewsTrack');
  if (track) {
    var passo = function () {
      var card = track.querySelector('.review');
      if (!card) return track.clientWidth;
      var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return card.getBoundingClientRect().width + gap;
    };
    var mover = function (dir) {
      var fim = track.scrollWidth - track.clientWidth - 2;
      if (dir > 0 && track.scrollLeft >= fim) track.scrollTo({ left: 0 });
      else if (dir < 0 && track.scrollLeft <= 2) track.scrollTo({ left: track.scrollWidth });
      else track.scrollBy({ left: dir * passo() });
    };
    document.querySelectorAll('.reviews__btn').forEach(function (b) {
      b.addEventListener('click', function () { mover(Number(b.getAttribute('data-dir'))); });
    });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); mover(1); }
      if (e.key === 'ArrowLeft')  { e.preventDefault(); mover(-1); }
    });
  }

  /* ---------- Ano atual no rodapé ---------- */
  var ano = document.getElementById('ano');
  if (ano) ano.textContent = new Date().getFullYear();
})();
