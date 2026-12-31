// Janelinha "Instalar o app": aparece só no celular, só para quem abriu pelo navegador.
// Quem entra pelo ícone instalado nunca vê. "Agora não" esconde por 3 dias.
(function () {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () { /* sem service worker */ });
  }

  var janela = document.getElementById('janela-instalar');
  if (!janela) return; // tela de senha não mostra

  var CHAVE = 'domino-instalar-adiado';
  var DIAS = 3;
  var ua = navigator.userAgent || '';
  var iphone = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var android = /Android/i.test(ua);
  var chromeIphone = /CriOS/i.test(ua); // Chrome do iPhone: o Compartilhar fica à esquerda do endereço
  var pedido = null; // evento do Chrome para instalar com um toque
  var D = window.Domino;

  function instalado() {
    return window.matchMedia('(display-mode: fullscreen)').matches ||
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
  }

  function adiado() {
    try {
      var quando = parseInt(localStorage.getItem(CHAVE) || '0', 10);
      return quando && (Date.now() - quando) < DIAS * 86400000;
    } catch (e) { return false; }
  }

  function adiar() {
    try { localStorage.setItem(CHAVE, String(Date.now())); } catch (e) { /* sem armazenamento */ }
  }

  function mostrar(modo) {
    if (instalado() || adiado()) return;
    if (document.body.classList.contains('janela-aberta')) return; // não atropela outra janela
    document.getElementById('instalar-android').hidden = modo !== 'android';
    document.getElementById('instalar-iphone-chrome').hidden = !(modo === 'iphone' && chromeIphone);
    document.getElementById('instalar-iphone').hidden = !(modo === 'iphone' && !chromeIphone);
    document.getElementById('btn-instalar-sim').hidden = modo !== 'botao';
    document.getElementById('btn-instalar-ok').hidden = modo === 'botao';
    D.abrirJanela('janela-instalar');
  }

  function fecharAdiando() {
    adiar();
    D.fecharJanela();
  }

  document.getElementById('btn-instalar-depois').addEventListener('click', fecharAdiando);
  document.getElementById('btn-instalar-fechar').addEventListener('click', fecharAdiando);
  document.getElementById('btn-instalar-ok').addEventListener('click', fecharAdiando);

  document.getElementById('btn-instalar-sim').addEventListener('click', async function () {
    if (!pedido) { fecharAdiando(); return; }
    var evento = pedido;
    pedido = null;
    evento.prompt();
    try {
      var escolha = await evento.userChoice;
      D.fecharJanela();
      if (escolha && escolha.outcome === 'accepted') D.toast('Pronto. Abra pelo ícone na tela inicial.');
      else adiar();
    } catch (e) { fecharAdiando(); }
  });

  window.addEventListener('appinstalled', function () {
    if (!janela.hidden) D.fecharJanela();
  });

  if (instalado() || adiado() || !(iphone || android)) return;

  if (android) {
    var esperando = setTimeout(function () { mostrar('android'); }, 4000);
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      pedido = e;
      clearTimeout(esperando);
      setTimeout(function () { mostrar('botao'); }, 1200);
    });
  } else {
    setTimeout(function () { mostrar('iphone'); }, 1500);
  }
})();
