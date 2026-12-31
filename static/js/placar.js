// Tela Placar: vitórias por dupla e a lista das partidas fechadas.
(function () {
  var D = window.Domino;
  var vazio = document.getElementById('placar-vazio');
  var boxDuplas = document.getElementById('placar-duplas');
  var boxPartidas = document.getElementById('placar-partidas');
  var listaDuplas = document.getElementById('lista-duplas');
  var listaPartidas = document.getElementById('lista-partidas');
  var btnZerar = document.getElementById('btn-zerar-placar');
  var tplDupla = document.getElementById('tpl-dupla-placar');
  var tplPartida = document.getElementById('tpl-partida-placar');
  var corrigirId = null;

  // O servidor grava em UTC ("AAAA-MM-DD HH:MM:SS"); mostra no horário do celular.
  function quando(texto) {
    var data = new Date(String(texto).replace(' ', 'T') + 'Z');
    if (isNaN(data)) return '';
    var dia = data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
    var hora = data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    return dia + ' às ' + hora;
  }

  function desenhar(dados) {
    var temAlgo = dados.partidas.length > 0;
    vazio.hidden = temAlgo;
    boxDuplas.hidden = !temAlgo;
    boxPartidas.hidden = !temAlgo;
    btnZerar.hidden = !temAlgo;

    listaDuplas.textContent = '';
    var topo = dados.duplas.length ? dados.duplas[0].vitorias : 0;
    dados.duplas.forEach(function (d, i) {
      var li = tplDupla.content.firstElementChild.cloneNode(true);
      li.querySelector('.ranking-pos').textContent = (i + 1) + 'º';
      li.querySelector('.ranking-nome').textContent = d.dupla;
      li.querySelector('.ranking-num').textContent = d.vitorias;
      li.setAttribute('aria-label', d.dupla + ': ' + d.vitorias + (d.vitorias === 1 ? ' vitória' : ' vitórias'));
      if (d.vitorias > 0 && d.vitorias === topo) li.classList.add('lider');
      listaDuplas.appendChild(li);
    });

    listaPartidas.textContent = '';
    dados.partidas.forEach(function (p) {
      var li = tplPartida.content.firstElementChild.cloneNode(true);
      li.querySelector('.historico-nomes').textContent = p.vencedores;
      li.querySelector('.historico-pontos').textContent = p.pontos_vencedores + ' a ' + p.pontos_perdedores;
      li.querySelector('.historico-perd').textContent = 'Contra ' + p.perdedores;
      li.querySelector('.historico-quando').textContent = quando(p.quando) + ' · meta ' + p.meta;
      var lapis = li.querySelector('.btn-corrigir');
      lapis.setAttribute('aria-label', 'Corrigir a partida de ' + p.vencedores + ' contra ' + p.perdedores);
      lapis.addEventListener('click', function () {
        corrigirId = p.id;
        document.getElementById('corrigir-venc').textContent = p.vencedores;
        document.getElementById('corrigir-perd').textContent = p.perdedores;
        D.aviso(document.getElementById('aviso-corrigir'), '');
        D.abrirJanela('janela-corrigir');
      });
      listaPartidas.appendChild(li);
    });
  }

  async function carregar() {
    try {
      desenhar(await D.api('GET', '/api/placar'));
    } catch (e) { D.toast(e.message, 'erro'); }
  }

  document.getElementById('btn-confirmar-corrigir').addEventListener('click', async function () {
    var botao = this;
    botao.disabled = true;
    try {
      await D.api('POST', '/api/partidas/' + corrigirId + '/corrigir', {}, 'Abrindo a partida');
      window.location.href = '/partida';
    } catch (e) {
      D.aviso(document.getElementById('aviso-corrigir'), e.message);
      botao.disabled = false;
    }
  });

  btnZerar.addEventListener('click', function () { D.abrirJanela('janela-zerar-placar'); });
  document.getElementById('btn-confirmar-zerar-placar').addEventListener('click', async function () {
    var botao = this;
    botao.disabled = true;
    try {
      var dados = await D.api('POST', '/api/placar/zerar', {}, 'Zerando o placar');
      D.fecharJanela();
      desenhar(dados);
      D.toast('Placar zerado.');
    } catch (e) {
      D.toast(e.message, 'erro');
    } finally {
      botao.disabled = false;
    }
  });

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && !document.body.classList.contains('janela-aberta')) carregar();
  });

  carregar();
})();
