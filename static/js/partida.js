// Tela Partida: pontos, lápis, arrastar de uma dupla para a outra, saidor da rodada e fim de partida.
(function () {
  var D = window.Domino;
  var semPartida = document.getElementById('sem-partida');
  var comPartida = document.getElementById('com-partida');
  var tplPonto = document.getElementById('tpl-ponto');
  var partida = null;
  var vitoriaMostrada = null;
  var ladoNovo = 'A';
  var pontoEditando = null;

  function nomesDupla(p, lado) {
    return lado === 'A' ? p.a1 + ' e ' + p.a2 : p.b1 + ' e ' + p.b2;
  }

  function ladoDoJogador(p, nome) {
    return (nome === p.a1 || nome === p.a2) ? 'A' : 'B';
  }

  // ---------- Desenho ----------
  function desenhar(p) {
    partida = p;
    if (!p) {
      semPartida.hidden = false;
      comPartida.hidden = true;
      faixa.hidden = true;
      document.body.classList.remove('com-faixa');
      return;
    }
    semPartida.hidden = true;
    comPartida.hidden = false;
    document.getElementById('nomes-A').textContent = nomesDupla(p, 'A');
    document.getElementById('nomes-B').textContent = nomesDupla(p, 'B');
    document.getElementById('total-A').textContent = p.total_a;
    document.getElementById('total-B').textContent = p.total_b;
    document.getElementById('meta').textContent = p.meta;
    desenharPontos('A');
    desenharPontos('B');
    desenharCorrecao();
    desenharSaidor();
    conferirVitoria();
  }

  // ---------- Correção de partida reaberta pelo placar ----------
  var avisoCorrigindo = document.getElementById('aviso-corrigindo');

  function desenharCorrecao() {
    avisoCorrigindo.hidden = !partida.corrigindo;
    if (!partida.corrigindo) return;
    document.getElementById('corrigindo-situacao').textContent = partida.vencedora
      ? 'Assim fica vitória de ' + nomesDupla(partida, partida.vencedora) + ', ' +
        partida.total_a + ' a ' + partida.total_b + '.'
      : 'Nenhuma dupla chegou em ' + partida.meta + ' ainda.';
  }

  document.getElementById('btn-salvar-correcao').addEventListener('click', async function () {
    if (!partida.vencedora) {
      D.toast('Nenhuma dupla chegou em ' + partida.meta + '. Confira os pontos.', 'erro');
      return;
    }
    var botao = this;
    botao.disabled = true;
    try {
      await D.api('POST', '/api/partidas/' + partida.id + '/encerrar', {}, 'Salvando a correção');
      window.location.href = '/placar';
    } catch (e) {
      D.toast(e.message, 'erro');
      botao.disabled = false;
    }
  });

  document.getElementById('btn-ajuda-ponto').addEventListener('click', function () {
    D.abrirJanela('janela-ajuda-ponto');
  });

  function desenharPontos(lado) {
    var ul = document.getElementById('pontos-' + lado);
    ul.textContent = '';
    partida.pontos.filter(function (pt) { return pt.lado === lado; }).forEach(function (pt) {
      var li = tplPonto.content.firstElementChild.cloneNode(true);
      li.dataset.id = pt.id;
      li.dataset.lado = pt.lado;
      li.querySelector('.ponto-valor').textContent = pt.valor;
      var lapis = li.querySelector('.btn-lapis');
      lapis.setAttribute('aria-label', 'Editar ponto de ' + pt.valor);
      lapis.addEventListener('click', function () { abrirEditar(pt); });
      ligarArrasto(li, pt);
      ul.appendChild(li);
    });
  }

  // ---------- Saidor da rodada ----------
  // Cada ponto lançado fecha uma rodada. Depois do 1º ponto o app pergunta quem saiu
  // e quem é o próximo da mesa; daí em diante o servidor calcula o saidor de cada rodada.
  var faixa = document.getElementById('faixa-saidor');
  var faixaAvatar = document.getElementById('faixa-avatar');
  var faixaNome = document.getElementById('faixa-nome');
  var faixaDepois = document.getElementById('faixa-depois');
  var nomesSaidor = document.getElementById('saidor-nomes');
  var tituloSaidor = document.getElementById('titulo-saidor');
  var ajudaSaidor = document.getElementById('saidor-ajuda');
  var btnSaidorVoltar = document.getElementById('btn-saidor-voltar');
  var modoSaidor = 'primeira';

  function desenharSaidor() {
    var temPonto = partida.pontos.length > 0;
    var mostrar = !partida.corrigindo && (!!partida.ordem || temPonto);
    faixa.hidden = !mostrar;
    document.body.classList.toggle('com-faixa', mostrar);
    if (!mostrar) return;
    if (partida.ordem) {
      var ladoB = ladoDoJogador(partida, partida.saidor) === 'B';
      faixaAvatar.textContent = partida.saidor.charAt(0).toUpperCase();
      faixaAvatar.classList.toggle('lado-b', ladoB);
      faixaNome.textContent = partida.saidor;
      faixaNome.classList.toggle('lado-b', ladoB);
      document.getElementById('faixa-proximo').textContent = partida.proximo_saidor;
      faixaDepois.hidden = false;
      faixa.setAttribute('aria-label', 'Saidor desta rodada: ' + partida.saidor +
        '. Depois: ' + partida.proximo_saidor + '. Toque para corrigir.');
    } else {
      faixaAvatar.textContent = '?';
      faixaAvatar.classList.remove('lado-b');
      faixaNome.textContent = 'Toque para marcar';
      faixaNome.classList.remove('lado-b');
      faixaDepois.hidden = true;
      faixa.setAttribute('aria-label', 'Marcar quem sai nesta rodada');
    }
  }

  function botaoNome(nome, aoTocar) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn btn-secundario ' + (ladoDoJogador(partida, nome) === 'A' ? 'lado-a' : 'lado-b');
    b.textContent = nome;
    b.addEventListener('click', aoTocar);
    return b;
  }

  function perguntarSaidor() {
    btnSaidorVoltar.hidden = true;
    tituloSaidor.textContent = modoSaidor === 'primeira'
      ? 'Quem foi o saidor da primeira rodada?'
      : 'Quem sai nesta rodada?';
    ajudaSaidor.textContent = 'Com isso o app mostra quem sai em cada rodada.';
    nomesSaidor.textContent = '';
    [partida.a1, partida.a2, partida.b1, partida.b2].forEach(function (nome) {
      nomesSaidor.appendChild(botaoNome(nome, function () { perguntarProximo(nome); }));
    });
  }

  function perguntarProximo(primeiro) {
    btnSaidorVoltar.hidden = false;
    tituloSaidor.textContent = 'Quem é o próximo da mesa?';
    ajudaSaidor.textContent = 'Quem joga logo depois de ' + primeiro + '.';
    nomesSaidor.textContent = '';
    var outra = ladoDoJogador(partida, primeiro) === 'A' ? [partida.b1, partida.b2] : [partida.a1, partida.a2];
    outra.forEach(function (nome) {
      nomesSaidor.appendChild(botaoNome(nome, async function () {
        try {
          var dados = await D.api('POST', '/api/partidas/' + partida.id + '/ordem',
            { primeiro: primeiro, segundo: nome, quando: modoSaidor }, 'Salvando a ordem da mesa');
          D.fecharJanela();
          desenhar(dados.partida);
          D.toast('Agora sai ' + dados.partida.saidor + '.');
        } catch (e) { D.toast(e.message, 'erro'); }
      }));
    });
  }

  function abrirPerguntaSaidor(modo) {
    modoSaidor = modo;
    perguntarSaidor();
    D.abrirJanela('janela-saidor');
  }

  btnSaidorVoltar.addEventListener('click', perguntarSaidor);
  faixa.addEventListener('click', function () {
    abrirPerguntaSaidor(partida.ordem ? 'atual' : (partida.pontos.length === 1 ? 'primeira' : 'atual'));
  });

  function avisoSaidor(texto) {
    if (partida && partida.ordem && !partida.vencedora) texto += ' Agora sai ' + partida.saidor + '.';
    D.toast(texto);
  }

  // ---------- Lançar ponto ----------
  var inputPonto = document.getElementById('valor-ponto');
  var avisoPonto = document.getElementById('aviso-ponto');

  document.querySelectorAll('.btn-ponto').forEach(function (b) {
    b.addEventListener('click', function () {
      ladoNovo = b.getAttribute('data-lado');
      document.getElementById('titulo-ponto').textContent = 'Ponto para ' + nomesDupla(partida, ladoNovo);
      inputPonto.value = '';
      inputPonto.classList.remove('campo-invalido');
      D.aviso(avisoPonto, '');
      document.querySelectorAll('.rapido').forEach(function (r) { r.classList.remove('on'); });
      D.abrirJanela('janela-ponto');
    });
  });

  document.querySelectorAll('.rapido').forEach(function (r) {
    r.addEventListener('click', function () {
      inputPonto.value = r.getAttribute('data-valor');
      document.querySelectorAll('.rapido').forEach(function (o) { o.classList.toggle('on', o === r); });
      inputPonto.classList.remove('campo-invalido');
      D.aviso(avisoPonto, '');
    });
  });

  inputPonto.addEventListener('input', function () {
    inputPonto.value = inputPonto.value.replace(/\D/g, '').slice(0, 3);
    document.querySelectorAll('.rapido').forEach(function (o) { o.classList.remove('on'); });
  });

  function valorValido(texto) {
    var n = parseInt(texto, 10);
    return (/^\d{1,3}$/.test(texto) && n >= 1 && n <= 999) ? n : null;
  }

  document.getElementById('form-ponto').addEventListener('submit', async function (e) {
    e.preventDefault();
    var valor = valorValido(inputPonto.value.trim());
    if (valor === null) {
      D.aviso(avisoPonto, 'Digite um ponto de 1 a 999.');
      inputPonto.classList.add('campo-invalido');
      inputPonto.focus();
      return;
    }
    var botao = document.querySelector('#janela-ponto .btn-primario');
    botao.disabled = true;
    try {
      var dados = await D.api('POST', '/api/partidas/' + partida.id + '/pontos',
        { lado: ladoNovo, valor: valor }, 'Salvando ponto');
      D.fecharJanela();
      desenhar(dados.partida);
      var p = dados.partida;
      if (!p.vencedora) {
        if (!p.ordem && p.pontos.length === 1) setTimeout(function () { abrirPerguntaSaidor('primeira'); }, 250);
        else avisoSaidor('Ponto salvo.');
      }
    } catch (err) {
      D.aviso(avisoPonto, err.message);
    } finally {
      botao.disabled = false;
    }
  });

  // ---------- Editar ponto (lápis) ----------
  var inputEditar = document.getElementById('valor-editar');
  var avisoEditar = document.getElementById('aviso-editar');
  var btnApagar = document.getElementById('btn-apagar');
  var apagarConfirmando = false;

  function abrirEditar(pt) {
    pontoEditando = pt;
    apagarConfirmando = false;
    btnApagar.classList.remove('confirmar');
    document.getElementById('btn-apagar-texto').textContent = 'Apagar ponto';
    document.getElementById('editar-dupla').textContent = nomesDupla(partida, pt.lado);
    var outro = pt.lado === 'A' ? 'B' : 'A';
    document.getElementById('btn-passar-texto').textContent = 'Passar para ' + nomesDupla(partida, outro);
    inputEditar.value = pt.valor;
    inputEditar.classList.remove('campo-invalido');
    D.aviso(avisoEditar, '');
    D.abrirJanela('janela-editar');
  }

  inputEditar.addEventListener('input', function () {
    inputEditar.value = inputEditar.value.replace(/\D/g, '').slice(0, 3);
  });

  document.getElementById('form-editar').addEventListener('submit', async function (e) {
    e.preventDefault();
    var valor = valorValido(inputEditar.value.trim());
    if (valor === null) {
      D.aviso(avisoEditar, 'Digite um ponto de 1 a 999.');
      inputEditar.classList.add('campo-invalido');
      inputEditar.focus();
      return;
    }
    try {
      var dados = await D.api('PATCH', '/api/pontos/' + pontoEditando.id, { valor: valor }, 'Salvando ponto');
      D.fecharJanela();
      desenhar(dados.partida);
    } catch (err) { D.aviso(avisoEditar, err.message); }
  });

  document.getElementById('btn-passar').addEventListener('click', async function () {
    var outro = pontoEditando.lado === 'A' ? 'B' : 'A';
    try {
      var dados = await D.api('PATCH', '/api/pontos/' + pontoEditando.id, { lado: outro }, 'Passando o ponto');
      D.fecharJanela();
      desenhar(dados.partida);
      D.toast('Ponto passado para ' + nomesDupla(partida, outro) + '.');
    } catch (err) { D.aviso(avisoEditar, err.message); }
  });

  btnApagar.addEventListener('click', async function () {
    if (!apagarConfirmando) {
      apagarConfirmando = true;
      btnApagar.classList.add('confirmar');
      document.getElementById('btn-apagar-texto').textContent = 'Toque de novo para apagar';
      return;
    }
    try {
      var dados = await D.api('DELETE', '/api/pontos/' + pontoEditando.id, undefined, 'Apagando ponto');
      D.fecharJanela();
      desenhar(dados.partida);
      avisoSaidor('Ponto apagado.');
    } catch (err) { D.aviso(avisoEditar, err.message); }
  });

  // ---------- Arrastar de uma dupla para a outra ----------
  // Alvo pelo lado da tela: metade esquerda é a dupla A, direita a B.
  // Generoso de propósito: não exige soltar exatamente dentro da coluna.
  function colunaSob(x, y) {
    var grade = document.getElementById('colunas').getBoundingClientRect();
    if (y < grade.top - 60 || y > grade.bottom + 120) return null;
    var lado = x < grade.left + grade.width / 2 ? 'A' : 'B';
    return document.querySelector('.coluna[data-lado="' + lado + '"]');
  }

  function ligarArrasto(li, pt) {
    var inicioX = 0, inicioY = 0, arrastando = false, idPonteiro = null, alvo = null;

    li.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.btn-lapis')) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      inicioX = e.clientX;
      inicioY = e.clientY;
      arrastando = false;
      idPonteiro = e.pointerId;
    });

    li.addEventListener('pointermove', function (e) {
      if (idPonteiro !== e.pointerId) return;
      var dx = e.clientX - inicioX;
      var dy = e.clientY - inicioY;
      if (!arrastando) {
        if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy)) return;
        arrastando = true;
        try { li.setPointerCapture(e.pointerId); } catch (err) { /* sem captura */ }
        li.classList.add('arrastando');
      }
      e.preventDefault();
      li.style.transform = 'translate(' + dx + 'px, ' + dy + 'px) rotate(' + (dx > 0 ? 2 : -2) + 'deg)';
      var col = colunaSob(e.clientX, e.clientY);
      var novoAlvo = (col && col.dataset.lado !== pt.lado) ? col : null;
      if (alvo !== novoAlvo) {
        if (alvo) alvo.classList.remove('alvo');
        if (novoAlvo) novoAlvo.classList.add('alvo');
        alvo = novoAlvo;
      }
    });

    async function soltar(e, cancelado) {
      if (idPonteiro !== e.pointerId) return;
      idPonteiro = null;
      if (!arrastando) return;
      arrastando = false;
      var destino = cancelado ? null : alvo;
      if (alvo) alvo.classList.remove('alvo');
      alvo = null;
      if (destino) {
        try {
          var dados = await D.api('PATCH', '/api/pontos/' + pt.id, { lado: destino.dataset.lado }, 'Passando o ponto');
          desenhar(dados.partida);
          D.toast('Ponto passado para ' + nomesDupla(partida, destino.dataset.lado) + '.');
          return;
        } catch (err) { D.toast(err.message, 'erro'); }
      }
      li.classList.add('voltando');
      li.style.transform = '';
      setTimeout(function () { li.classList.remove('arrastando', 'voltando'); }, 200);
    }

    li.addEventListener('pointerup', function (e) { soltar(e, false); });
    li.addEventListener('pointercancel', function (e) { soltar(e, true); });
  }

  // ---------- Fim de partida ----------
  function conferirVitoria() {
    if (partida.corrigindo) return; // na correção quem fecha é o Salvar correção
    if (!partida.vencedora) { vitoriaMostrada = null; return; }
    var chave = partida.id + '-' + partida.vencedora + '-' + partida.total_a + '-' + partida.total_b;
    if (vitoriaMostrada === chave) return;
    vitoriaMostrada = chave;
    document.getElementById('venceu-nomes').textContent = nomesDupla(partida, partida.vencedora) + ' venceram';
    document.getElementById('venceu-placar').textContent = partida.total_a + ' a ' + partida.total_b;
    D.abrirJanela('janela-venceu');
  }

  document.getElementById('btn-revanche').addEventListener('click', async function () {
    try {
      var dados = await D.api('POST', '/api/partidas/revanche', {}, 'Abrindo a revanche');
      D.fecharJanela();
      desenhar(dados.partida);
    } catch (e) { D.toast(e.message, 'erro'); }
  });

  document.getElementById('btn-novo-sorteio').addEventListener('click', async function () {
    try {
      await D.api('POST', '/api/partidas/' + partida.id + '/encerrar', {}, 'Fechando a partida');
      window.location.href = '/sorteio';
    } catch (e) { D.toast(e.message, 'erro'); }
  });

  // ---------- Início ----------
  async function carregar() {
    try {
      var dados = await D.api('GET', '/api/partidas/atual');
      desenhar(dados.partida);
    } catch (e) { D.toast(e.message, 'erro'); }
  }

  // Volta para a tela (celular desbloqueado, aba trocada): relê do servidor.
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && !document.body.classList.contains('janela-aberta')) carregar();
  });

  carregar();
})();
