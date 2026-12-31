// Tela Sorteio: jogadores (até 4), corrigir nome, liga/desliga "Joga", sortear ou escolher as duplas e começar a partida.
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
  var montarDuplas = document.getElementById('montar-duplas');
  var mesaCheia = document.getElementById('mesa-cheia');
  var MAX_JOGADORES = 4;
  var jogadoresAtuais = [];
  var sorteioAtual = null;
  var removerId = null;
  var nomeId = null;
  var metaEscolhida = 100;

  function desenharJogadores(jogadores) {
    jogadoresAtuais = jogadores;
    lista.textContent = '';
    vazio.hidden = jogadores.length > 0;
    var cheia = jogadores.length >= MAX_JOGADORES;
    form.hidden = cheia;
    mesaCheia.hidden = !cheia;
    if (cheia) D.aviso(avisoJogador, '');
    jogadores.forEach(function (j) {
      var item = tplJogador.content.firstElementChild.cloneNode(true);
      var idSw = 'sw_' + j.id;
      item.querySelector('.jog-nome').textContent = j.nome;
      var btnNome = item.querySelector('.jog-nome-btn');
      btnNome.setAttribute('aria-label', 'Corrigir o nome ' + j.nome);
      btnNome.addEventListener('click', function () { abrirNome(j); });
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
    montarDuplas.hidden = !!sorteio; // depois do sorteio ficam só os botões de baixo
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

  // ---------- Corrigir nome ----------
  var inputNomeNovo = document.getElementById('nome-novo');
  var avisoNome = document.getElementById('aviso-nome');

  function abrirNome(j) {
    nomeId = j.id;
    inputNomeNovo.value = j.nome;
    inputNomeNovo.classList.remove('campo-invalido');
    D.aviso(avisoNome, '');
    D.abrirJanela('janela-nome');
  }

  inputNomeNovo.addEventListener('input', function () {
    inputNomeNovo.classList.remove('campo-invalido');
    D.aviso(avisoNome, '');
  });

  document.getElementById('form-nome').addEventListener('submit', async function (e) {
    e.preventDefault();
    var nome = inputNomeNovo.value.trim();
    if (!nome) {
      D.aviso(avisoNome, 'Digite o nome do jogador.');
      inputNomeNovo.classList.add('campo-invalido');
      inputNomeNovo.focus();
      return;
    }
    var botao = document.querySelector('#janela-nome .btn-primario');
    botao.disabled = true;
    try {
      var dados = await D.api('PATCH', '/api/jogadores/' + nomeId, { nome: nome }, 'Salvando nome');
      D.fecharJanela();
      desenharJogadores(dados.jogadores);
      desenharSorteio(dados.sorteio);
      D.toast('Nome corrigido.');
    } catch (err) {
      D.aviso(avisoNome, err.message);
      inputNomeNovo.classList.add('campo-invalido');
    } finally {
      botao.disabled = false;
    }
  });

  // ---------- Escolher duplas na mão ----------
  // Toque em duas pessoas e elas viram uma dupla. Quando sobram só duas, elas viram a outra dupla sozinhas.
  var escolherNomes = document.getElementById('escolher-nomes');
  var escolherDuplas = document.getElementById('escolher-duplas');
  var escolherAjuda = document.getElementById('escolher-ajuda');
  var avisoEscolher = document.getElementById('aviso-escolher');
  var btnSalvarDuplas = document.getElementById('btn-salvar-duplas');
  var naMesa = [];
  var paresEscolhidos = [];
  var primeiroEscolhido = null;

  function livres() {
    return naMesa.filter(function (n) {
      return !paresEscolhidos.some(function (par) { return par.indexOf(n) >= 0; });
    });
  }

  function desenharEscolha() {
    var sobra = livres();
    if (sobra.length === 2 && paresEscolhidos.length >= 1) {
      paresEscolhidos.push(sobra);
      sobra = [];
    }
    escolherNomes.textContent = '';
    sobra.forEach(function (nome) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn' + (nome === primeiroEscolhido ? ' on' : '');
      b.textContent = nome;
      b.setAttribute('aria-pressed', nome === primeiroEscolhido ? 'true' : 'false');
      b.addEventListener('click', function () {
        if (primeiroEscolhido === null) primeiroEscolhido = nome;
        else if (primeiroEscolhido === nome) primeiroEscolhido = null;
        else { paresEscolhidos.push([primeiroEscolhido, nome]); primeiroEscolhido = null; }
        D.aviso(avisoEscolher, '');
        desenharEscolha();
      });
      escolherNomes.appendChild(b);
    });
    escolherNomes.hidden = sobra.length === 0;

    escolherDuplas.textContent = '';
    paresEscolhidos.forEach(function (par, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'escolher-dupla' + (i === 1 ? ' dupla-b' : '');
      b.setAttribute('aria-label', 'Dupla ' + (i + 1) + ': ' + par.join(' e ') + '. Toque para desfazer.');
      var texto = document.createElement('span');
      texto.className = 'escolher-dupla-texto';
      var rotulo = document.createElement('strong');
      rotulo.textContent = 'Dupla ' + (i + 1);
      texto.appendChild(rotulo);
      texto.appendChild(document.createTextNode(par.join(' e ')));
      b.appendChild(texto);
      b.appendChild(document.getElementById('ic-fechar-modelo').content.firstElementChild.cloneNode(true));
      b.addEventListener('click', function () {
        paresEscolhidos = paresEscolhidos.slice(0, i);
        // Se só sobrarem duas pessoas, a dupla delas voltaria sozinha: desfaz também a anterior.
        while (paresEscolhidos.length && livres().length === 2) paresEscolhidos.pop();
        primeiroEscolhido = null;
        desenharEscolha();
      });
      escolherDuplas.appendChild(b);
    });

    if (sobra.length === 0) escolherAjuda.textContent = 'Duplas prontas. Toque numa dupla para desfazer.';
    else if (primeiroEscolhido) escolherAjuda.textContent = 'Agora toque em quem joga com ' + primeiroEscolhido + '.';
    else escolherAjuda.textContent = 'Toque em duas pessoas para formar a Dupla ' + (paresEscolhidos.length + 1) + '.';
    btnSalvarDuplas.disabled = paresEscolhidos.length < 2;
  }

  function abrirEscolha() {
    naMesa = jogadoresAtuais.filter(function (j) { return j.vai_jogar; }).map(function (j) { return j.nome; });
    if (naMesa.length < 4) {
      var faltam = 4 - naMesa.length;
      D.aviso(avisoSorteio, (faltam === 1 ? 'Falta 1 jogador' : 'Faltam ' + faltam + ' jogadores') +
        ' para formar duas duplas. Ligue "Joga" em mais gente.');
      return;
    }
    D.aviso(avisoSorteio, '');
    D.aviso(avisoEscolher, '');
    paresEscolhidos = [];
    primeiroEscolhido = null;
    desenharEscolha();
    D.abrirJanela('janela-escolher');
  }
  document.getElementById('btn-escolher').addEventListener('click', abrirEscolha);
  document.getElementById('btn-reescolher').addEventListener('click', abrirEscolha);

  btnSalvarDuplas.addEventListener('click', async function () {
    btnSalvarDuplas.disabled = true;
    try {
      var dados = await D.api('POST', '/api/sorteios/manual', { duplas: paresEscolhidos }, 'Salvando duplas');
      D.fecharJanela();
      desenharSorteio(dados.sorteio);
      resultado.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e) {
      D.aviso(avisoEscolher, e.message);
      btnSalvarDuplas.disabled = false;
    }
  });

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
