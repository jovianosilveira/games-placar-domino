// Tela Sorteio: jogadores, liga/desliga "Joga", sorteio das duplas e começo da partida.
(function () {
  var D = window.Domino;
  var form = document.getElementById('form-jogador');
  var inputNome = document.getElementById('nome');
  var avisoJogador = document.getElementById('aviso-jogador');
  var lista = document.getElementById('lista-jogadores');
  var vazio = document.getElementById('vazio-jogadores');
  var tplJogador = document.getElementById('tpl-jogador');
  var tplDupla = document.getElementById('tpl-dupla');
  var btnSortear = document.getElementById('btn-sortear');
  var avisoSorteio = document.getElementById('aviso-sorteio');
  var resultado = document.getElementById('resultado');
  var grade = document.getElementById('grade-duplas');
  var sobraEl = document.getElementById('sobra');
  var sorteioAtual = null;
  var removerId = null;
  var metaEscolhida = 100;

  function desenharJogadores(jogadores) {
    lista.textContent = '';
    vazio.hidden = jogadores.length > 0;
    jogadores.forEach(function (j) {
      var item = tplJogador.content.firstElementChild.cloneNode(true);
      var idSw = 'sw_' + j.id;
      item.querySelector('.jog-nome').textContent = j.nome;
      item.querySelector('.avatar').textContent = j.nome.charAt(0).toUpperCase();
      var chave = item.querySelector('input');
      chave.id = idSw;
      chave.checked = !!j.vai_jogar;
      chave.setAttribute('aria-label', 'Vai jogar: ' + j.nome);
      item.querySelector('label').setAttribute('for', idSw);
      item.classList.toggle('off', !j.vai_jogar);
      chave.addEventListener('change', async function () {
        var valor = chave.checked;
        item.classList.toggle('off', !valor);
        try {
          await D.api('PATCH', '/api/jogadores/' + j.id, { vai_jogar: valor });
        } catch (e) {
          chave.checked = !valor;
          item.classList.toggle('off', valor);
          D.toast(e.message, 'erro');
        }
      });
      var remover = item.querySelector('.btn-remover');
      remover.setAttribute('aria-label', 'Remover ' + j.nome);
      remover.addEventListener('click', function () {
        removerId = j.id;
        document.getElementById('remover-nome').textContent = j.nome;
        D.abrirJanela('janela-remover');
      });
      lista.appendChild(item);
    });
  }

  function desenharSorteio(sorteio) {
    sorteioAtual = sorteio;
    if (!sorteio) { resultado.hidden = true; return; }
    grade.textContent = '';
    sorteio.duplas.forEach(function (dupla, i) {
      var card = tplDupla.content.firstElementChild.cloneNode(true);
      var titulo = 'Dupla ' + (i + 1);
      if (i > 1) { card.classList.add('espera'); titulo += ' (espera)'; }
      card.querySelector('.dupla-titulo').textContent = titulo;
      card.querySelector('.dupla-nomes').textContent = dupla.join(' e ');
      grade.appendChild(card);
    });
    if (sorteio.sobra && sorteio.sobra.length) {
      sobraEl.textContent = 'Fica de fora: ' + sorteio.sobra.join(', ');
      sobraEl.hidden = false;
    } else {
      sobraEl.hidden = true;
    }
    resultado.hidden = false;
  }

  async function carregar() {
    try {
      var dados = await D.api('GET', '/api/sorteio/estado');
      desenharJogadores(dados.jogadores);
      desenharSorteio(dados.sorteio);
    } catch (e) {
      D.toast(e.message, 'erro');
    }
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    var nome = inputNome.value.trim();
    if (!nome) {
      D.aviso(avisoJogador, 'Digite o nome do jogador.');
      inputNome.classList.add('campo-invalido');
      inputNome.focus();
      return;
    }
    var botao = form.querySelector('button[type="submit"]');
    botao.disabled = true;
    try {
      var dados = await D.api('POST', '/api/jogadores', { nome: nome }, 'Salvando jogador');
      D.aviso(avisoJogador, '');
      inputNome.classList.remove('campo-invalido');
      inputNome.value = '';
      desenharJogadores(dados.jogadores);
      inputNome.focus();
    } catch (err) {
      D.aviso(avisoJogador, err.message);
      inputNome.classList.add('campo-invalido');
    } finally {
      botao.disabled = false;
    }
  });

  inputNome.addEventListener('input', function () {
    inputNome.classList.remove('campo-invalido');
    D.aviso(avisoJogador, '');
  });

  async function sortear() {
    btnSortear.disabled = true;
    try {
      var dados = await D.api('POST', '/api/sorteios', {}, 'Sorteando duplas');
      D.aviso(avisoSorteio, '');
      desenharSorteio(dados.sorteio);
      resultado.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e) {
      D.aviso(avisoSorteio, e.message);
    } finally {
      btnSortear.disabled = false;
    }
  }
  btnSortear.addEventListener('click', sortear);
  document.getElementById('btn-ressortear').addEventListener('click', sortear);

  document.getElementById('btn-confirmar-remover').addEventListener('click', async function () {
    var botao = this;
    botao.disabled = true;
    try {
      var dados = await D.api('DELETE', '/api/jogadores/' + removerId, undefined, 'Removendo jogador');
      desenharJogadores(dados.jogadores);
      D.fecharJanela();
    } catch (e) {
      D.toast(e.message, 'erro');
    } finally {
      botao.disabled = false;
    }
  });

  // Começar partida
  var opcoesMeta = document.querySelectorAll('#opcoes-meta .opcao');
  opcoesMeta.forEach(function (b) {
    b.addEventListener('click', function () {
      metaEscolhida = parseInt(b.getAttribute('data-meta'), 10);
      opcoesMeta.forEach(function (o) {
        var on = o === b;
        o.classList.toggle('on', on);
        o.setAttribute('aria-checked', on ? 'true' : 'false');
      });
    });
  });

  document.getElementById('btn-comecar').addEventListener('click', function () {
    if (!sorteioAtual || sorteioAtual.duplas.length < 2) return;
    document.getElementById('comecar-a').textContent = sorteioAtual.duplas[0].join(' e ');
    document.getElementById('comecar-b').textContent = sorteioAtual.duplas[1].join(' e ');
    D.aviso(document.getElementById('aviso-comecar'), '');
    D.abrirJanela('janela-comecar');
  });

  document.getElementById('btn-confirmar-comecar').addEventListener('click', async function () {
    var botao = this;
    botao.disabled = true;
    try {
      await D.api('POST', '/api/partidas', { meta: metaEscolhida }, 'Abrindo partida');
      window.location.href = '/partida';
    } catch (e) {
      D.aviso(document.getElementById('aviso-comecar'), e.message);
      botao.disabled = false;
    }
  });

  // Zerar: nomes, duplas e partida em andamento
  document.getElementById('btn-zerar').addEventListener('click', function () {
    D.abrirJanela('janela-zerar');
  });
  document.getElementById('btn-confirmar-zerar').addEventListener('click', async function () {
    var botao = this;
    botao.disabled = true;
    try {
      var dados = await D.api('POST', '/api/zerar', {}, 'Zerando');
      D.fecharJanela();
      desenharJogadores(dados.jogadores);
      desenharSorteio(dados.sorteio);
      D.aviso(avisoSorteio, '');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      D.toast('Tudo zerado. Digite os nomes de quem vai jogar.');
    } catch (e) {
      D.toast(e.message, 'erro');
    } finally {
      botao.disabled = false;
    }
  });

  carregar();
})();
