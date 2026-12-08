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
    // Mensagem propositalmente DISCRETA: ela fica visível no celular do cliente,
    // por isso não cita "crime sexual". O escritório identifica a origem pela palavra "sigiloso".
    whatsappMensagem: 'Olá, vim pelo site. Preciso de um atendimento sigiloso sobre um caso criminal.',
    // Identifica esta LP nos relatórios do GTM / Google Ads
    landingPage: 'crimes_sexuais'
  };

  /* ---------- Link do WhatsApp em todos os botões ---------- */
  var waUrl = 'https://wa.me/' + CONFIG.whatsappNumero +
              '?text=' + encodeURIComponent(CONFIG.whatsappMensagem);

  var botoes = document.querySelectorAll('.js-whatsapp');

  botoes.forEach(function (btn) {
    btn.setAttribute('href', waUrl);
    btn.setAttribute('target', '_blank');
    btn.setAttribute('rel', 'noopener');

    btn.addEventListener('click', function () {
      var origem = btn.getAttribute('data-origem') || 'desconhecida';

      // Evento para o Google Tag Manager (use como acionador de conversão)
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        event: 'whatsapp_click',
        botao_origem: origem,
        lp: CONFIG.landingPage
      });

      // Se usar a tag do Google Ads direto (gtag), descomente e troque o ID:
      // if (typeof gtag === 'function') {
      //   gtag('event', 'conversion', { send_to: 'AW-XXXXXXXXX/XXXXXXXXXXXX' });
      // }
    });
  });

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
        faqItems.forEach(function (outro) {
          if (outro !== item) outro.open = false;
        });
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
      if (dir > 0 && track.scrollLeft >= fim) {
        track.scrollTo({ left: 0 });
      } else if (dir < 0 && track.scrollLeft <= 2) {
        track.scrollTo({ left: track.scrollWidth });
      } else {
        track.scrollBy({ left: dir * passo() });
      }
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
