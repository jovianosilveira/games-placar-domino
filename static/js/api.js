// Comum às duas telas: chamada ao servidor, carregando, aviso, janela de baixo e tema.
(function () {
  var csrf = document.querySelector('meta[name="csrf-token"]').getAttribute('content');
  var carregando = document.getElementById('carregando');
  var carregandoTexto = document.getElementById('carregando-texto');
  var toastEl = document.getElementById('toast');
  var fundo = document.getElementById('janela-fundo');
  var toastTimer = null;

  async function api(metodo, url, corpo, textoCarregando) {
    if (textoCarregando) {
      carregandoTexto.textContent = textoCarregando;
      carregando.hidden = false;
    }
    try {
      var opcoes = {
        method: metodo,
        credentials: 'same-origin',
        headers: { 'X-CSRF-Token': csrf, 'Accept': 'application/json' }
      };
      if (corpo !== undefined) {
        opcoes.headers['Content-Type'] = 'application/json';
        opcoes.body = JSON.stringify(corpo);
      }
      var resp;
      try {
        resp = await fetch(url, opcoes);
      } catch (e) {
        throw new Error('Sem conexão. Confira a internet e tente de novo.');
      }
      var dados = {};
      try { dados = await resp.json(); } catch (e) { dados = {}; }
      if (resp.status === 401 && url !== '/api/entrar') {
        window.location.href = '/entrar';
        throw new Error(dados.erro || 'Digite a senha para entrar.');
      }
      if (!resp.ok) throw new Error(dados.erro || 'Algo deu errado. Tente de novo.');
      return dados;
    } finally {
      carregando.hidden = true;
    }
  }

  function toast(mensagem, tipo) {
    toastEl.textContent = mensagem;
    toastEl.className = 'toast' + (tipo === 'erro' ? ' erro' : '');
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 3200);
  }

  function aviso(el, mensagem) {
    if (!el) return;
    if (mensagem) { el.textContent = mensagem; el.hidden = false; }
    else { el.textContent = ''; el.hidden = true; }
  }

  // Janela: sai só pelo X (data-fechar) ou pelo Cancelar. ESC e toque fora não fecham.
  var aberta = null;

  function abrirJanela(id) {
    var janela = document.getElementById(id);
    if (aberta && aberta !== janela) fecharJanela(true);
    aberta = janela;
    toastEl.hidden = true; // recado velho não fica por cima da janela
    fundo.hidden = false;
    fundo.classList.remove('saindo');
    janela.hidden = false;
    janela.classList.remove('saindo');
    janela.classList.add('entrando');
    document.body.classList.add('janela-aberta');
    var foco = janela.querySelector('input, .opcao.on, .btn-primario');
    if (foco) setTimeout(function () { foco.focus(); }, 60);
  }

  function fecharJanela(imediato) {
    var janela = aberta;
    if (!janela) return;
    aberta = null;
    document.body.classList.remove('janela-aberta');
    if (imediato === true) {
      janela.hidden = true;
      janela.classList.remove('entrando', 'saindo');
      return;
    }
    janela.classList.remove('entrando');
    janela.classList.add('saindo');
    fundo.classList.add('saindo');
    var fim = function () {
      janela.removeEventListener('animationend', fim);
      if (janela === aberta) return; // reabriu antes de terminar de fechar
      janela.hidden = true;
      janela.classList.remove('saindo');
      if (!aberta) { fundo.hidden = true; fundo.classList.remove('saindo'); }
    };
    janela.addEventListener('animationend', fim);
    setTimeout(fim, 260);
  }

  document.addEventListener('click', function (e) {
    var botao = e.target.closest('[data-fechar]');
    if (botao) fecharJanela();
  });

  // Tema Claro | Escuro, salvo no aparelho
  function marcarTema() {
    var atual = document.documentElement.getAttribute('data-tema') === 'escuro' ? 'escuro' : 'claro';
    document.querySelectorAll('.tema-opcao').forEach(function (b) {
      var on = b.getAttribute('data-tema') === atual;
      b.classList.toggle('on', on);
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }
  document.querySelectorAll('.tema-opcao').forEach(function (b) {
    b.addEventListener('click', function () {
      var tema = b.getAttribute('data-tema');
      if (tema === 'escuro') document.documentElement.setAttribute('data-tema', 'escuro');
      else document.documentElement.removeAttribute('data-tema');
      try { localStorage.setItem('domino-tema', tema); } catch (e) { /* sem armazenamento */ }
      marcarTema();
    });
  });
  marcarTema();

  window.Domino = {
    api: api,
    toast: toast,
    aviso: aviso,
    abrirJanela: abrirJanela,
    fecharJanela: fecharJanela
  };
})();
