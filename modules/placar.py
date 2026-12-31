"""Partidas, pontos e saidor da rodada. Totais sempre calculados aqui, a partir dos pontos ativos.

Cada ponto lançado fecha uma rodada (alguém bateu). Por isso o saidor da rodada atual
sai da conta: ordem da mesa + quantos pontos ativos a partida tem. Apagou um ponto,
o saidor volta sozinho."""
import json

from flask import Blueprint, jsonify, render_template

from core import db
from core.security import log_evento
from modules.comum import corpo_json, erro
from modules.sorteio import ultimo_sorteio

bp = Blueprint("placar", __name__)

METAS = (100, 150, 200)
LADOS = ("A", "B")


def _vencedora(total_a, total_b, meta):
    if max(total_a, total_b) < meta or total_a == total_b:
        return None
    return "A" if total_a > total_b else "B"


def partida_aberta():
    partida = db.query_one(
        "SELECT id, a1, a2, b1, b2, meta, ordem_json, saidor_idx, status FROM partidas "
        "WHERE D_E_L_E_T = 0 AND status IN ('em_jogo', 'corrigindo') ORDER BY id DESC LIMIT 1"
    )
    if not partida:
        return None
    partida["corrigindo"] = partida.pop("status") == "corrigindo"
    pontos = db.query(
        "SELECT id, lado, valor FROM pontos WHERE D_E_L_E_T = 0 AND partida_id = %s ORDER BY id",
        (partida["id"],),
    )
    partida["pontos"] = pontos
    partida["rodada"] = len(pontos) + 1
    ordem = json.loads(partida.pop("ordem_json")) if partida.get("ordem_json") else None
    partida["ordem"] = ordem
    if ordem:
        idx = (partida["saidor_idx"] + len(pontos)) % len(ordem)
        partida["saidor"] = ordem[idx]
        partida["proximo_saidor"] = ordem[(idx + 1) % len(ordem)]
    else:
        partida["saidor"] = None
        partida["proximo_saidor"] = None
    partida["total_a"] = sum(p["valor"] for p in pontos if p["lado"] == "A")
    partida["total_b"] = sum(p["valor"] for p in pontos if p["lado"] == "B")
    partida["vencedora"] = _vencedora(partida["total_a"], partida["total_b"], partida["meta"])
    return partida


def _valor_ponto(bruto):
    if isinstance(bruto, bool):
        return None
    if isinstance(bruto, int):
        numero = bruto
    elif isinstance(bruto, str) and bruto.strip().isdigit():
        numero = int(bruto.strip())
    else:
        return None
    return numero if 1 <= numero <= 999 else None


def fechar_partida_aberta():
    """Fecha a partida em jogo. Se alguém já bateu a meta, a vitória vai para o placar."""
    aberta = partida_aberta()
    if aberta:
        db.execute(
            "UPDATE partidas SET status = %s, vencedora = %s, "
            "datestamp_update = CURRENT_TIMESTAMP WHERE id = %s",
            ("encerrada" if aberta["vencedora"] else "abandonada", aberta["vencedora"], aberta["id"]),
        )
    db.execute(
        "UPDATE partidas SET status = 'abandonada', datestamp_update = CURRENT_TIMESTAMP "
        "WHERE status IN ('em_jogo', 'corrigindo') AND D_E_L_E_T = 0"
    )


def _abrir_partida(a1, a2, b1, b2, meta):
    fechar_partida_aberta()
    novo_id = db.execute(
        "INSERT INTO partidas (a1, a2, b1, b2, meta) VALUES (%s, %s, %s, %s, %s)",
        (a1, a2, b1, b2, meta),
    )
    log_evento("CRIACAO_REGISTRO_CRITICO", tabela="partidas", id=novo_id)


def _resposta(codigo=200):
    return jsonify(partida=partida_aberta()), codigo


def _ponto_da_partida_aberta(ponto_id):
    partida = partida_aberta()
    if not partida:
        return None, None
    ponto = next((p for p in partida["pontos"] if p["id"] == ponto_id), None)
    return partida, ponto


@bp.get("/partida")
def tela():
    return render_template("partida.html", aba="partida")


@bp.get("/placar")
def tela_placar():
    return render_template("placar.html", aba="placar")


def _dupla(n1, n2):
    return " e ".join(sorted((n1, n2), key=str.lower))


def _placar_vitorias():
    """Partidas fechadas com vencedora: contagem por dupla e a lista, da mais nova para a mais velha."""
    linhas = db.query(
        "SELECT p.id, p.a1, p.a2, p.b1, p.b2, p.vencedora, p.meta, p.datestamp_update AS quando, "
        "COALESCE(SUM(CASE WHEN pt.lado = 'A' THEN pt.valor END), 0) AS total_a, "
        "COALESCE(SUM(CASE WHEN pt.lado = 'B' THEN pt.valor END), 0) AS total_b "
        "FROM partidas p LEFT JOIN pontos pt ON pt.partida_id = p.id AND pt.D_E_L_E_T = 0 "
        "WHERE p.D_E_L_E_T = 0 AND p.status = 'encerrada' AND p.vencedora IN ('A', 'B') "
        "GROUP BY p.id ORDER BY p.id DESC"
    )
    contagem = {}
    partidas = []
    for linha in linhas:
        a_venceu = linha["vencedora"] == "A"
        vencedores = _dupla(linha["a1"], linha["a2"]) if a_venceu else _dupla(linha["b1"], linha["b2"])
        perdedores = _dupla(linha["b1"], linha["b2"]) if a_venceu else _dupla(linha["a1"], linha["a2"])
        contagem[vencedores] = contagem.get(vencedores, 0) + 1
        contagem.setdefault(perdedores, 0)
        partidas.append({
            "id": linha["id"],
            "vencedores": vencedores,
            "perdedores": perdedores,
            "pontos_vencedores": linha["total_a"] if a_venceu else linha["total_b"],
            "pontos_perdedores": linha["total_b"] if a_venceu else linha["total_a"],
            "meta": linha["meta"],
            "quando": linha["quando"],
        })
    duplas = sorted(contagem.items(), key=lambda par: (-par[1], par[0].lower()))
    return {
        "duplas": [{"dupla": nome, "vitorias": n} for nome, n in duplas],
        "partidas": partidas,
    }


@bp.get("/api/placar")
def placar_vitorias():
    return jsonify(_placar_vitorias())


@bp.post("/api/placar/zerar")
def zerar_placar():
    db.execute(
        "UPDATE partidas SET D_E_L_E_T = 1, datestamp_update = CURRENT_TIMESTAMP "
        "WHERE status = 'encerrada' AND D_E_L_E_T = 0"
    )
    log_evento("EXCLUSAO_REGISTRO_CRITICO", tabela="partidas", acao="zerar_placar")
    return jsonify(_placar_vitorias())


@bp.get("/api/partidas/atual")
def atual():
    return _resposta()


@bp.post("/api/partidas")
def comecar():
    dados = corpo_json()
    if dados is None:
        return erro("Envie os dados no formato certo.")
    meta = dados.get("meta")
    if isinstance(meta, bool) or meta not in METAS:
        return erro("Escolha a meta: 100, 150 ou 200.")
    sorteio = ultimo_sorteio()
    if not sorteio or len(sorteio["duplas"]) < 2:
        return erro("Sorteie as duplas antes de começar.")
    (a1, a2), (b1, b2) = sorteio["duplas"][0], sorteio["duplas"][1]
    _abrir_partida(a1, a2, b1, b2, meta)
    return _resposta(201)


@bp.post("/api/partidas/revanche")
def revanche():
    ultima = db.query_one(
        "SELECT id, a1, a2, b1, b2, meta, status FROM partidas WHERE D_E_L_E_T = 0 "
        "ORDER BY id DESC LIMIT 1"
    )
    if not ultima:
        return erro("Ainda não houve partida. Sorteie as duplas.")
    _abrir_partida(ultima["a1"], ultima["a2"], ultima["b1"], ultima["b2"], ultima["meta"])
    return _resposta(201)


@bp.post("/api/partidas/<int:partida_id>/encerrar")
def encerrar(partida_id):
    aberta = partida_aberta()
    if not aberta or aberta["id"] != partida_id:
        return erro("Essa partida já foi fechada. Recarregue a página.", 404)
    if aberta["corrigindo"] and not aberta["vencedora"]:
        return erro(f"Nenhuma dupla chegou em {aberta['meta']}. Confira os pontos antes de salvar.")
    db.execute(
        "UPDATE partidas SET status = 'encerrada', vencedora = %s, "
        "datestamp_update = CURRENT_TIMESTAMP WHERE id = %s",
        (aberta["vencedora"], partida_id),
    )
    log_evento("EDICAO_REGISTRO_CRITICO", tabela="partidas", id=partida_id)
    return _resposta()


@bp.post("/api/partidas/<int:partida_id>/corrigir")
def corrigir(partida_id):
    """Reabre uma partida do placar para corrigir pontos. Salvar correção fecha de novo."""
    alvo = db.query_one(
        "SELECT id FROM partidas WHERE id = %s AND D_E_L_E_T = 0 AND status = 'encerrada'",
        (partida_id,),
    )
    if not alvo:
        return erro("Essa partida não está mais no placar. Recarregue a página.", 404)
    aberta = partida_aberta()
    if aberta and aberta["id"] != partida_id:
        if aberta["pontos"]:
            return erro(
                "Tem uma partida em andamento com pontos. Termine ela antes de corrigir outra.", 409
            )
        db.execute(
            "UPDATE partidas SET status = 'abandonada', datestamp_update = CURRENT_TIMESTAMP "
            "WHERE id = %s",
            (aberta["id"],),
        )
    db.execute(
        "UPDATE partidas SET status = 'corrigindo', vencedora = NULL, "
        "datestamp_update = CURRENT_TIMESTAMP WHERE id = %s",
        (partida_id,),
    )
    log_evento("EDICAO_REGISTRO_CRITICO", tabela="partidas", id=partida_id, acao="corrigir")
    return _resposta()


@bp.post("/api/partidas/<int:partida_id>/ordem")
def definir_ordem(partida_id):
    """Quem saiu e quem é o próximo da mesa. Parceiros sentam de frente.

    quando = "primeira": o primeiro foi o saidor da rodada 1 (pergunta depois do 1º ponto).
    quando = "atual": o primeiro é o saidor da rodada de agora (correção no meio do jogo)."""
    dados = corpo_json()
    if dados is None:
        return erro("Envie os dados no formato certo.")
    aberta = partida_aberta()
    if not aberta or aberta["id"] != partida_id:
        return erro("Essa partida já foi fechada. Recarregue a página.", 404)
    dupla_a = [aberta["a1"], aberta["a2"]]
    dupla_b = [aberta["b1"], aberta["b2"]]
    primeiro = dados.get("primeiro")
    segundo = dados.get("segundo")
    quando = dados.get("quando", "primeira")
    if quando not in ("primeira", "atual"):
        return erro("Envie se é a primeira rodada ou a rodada de agora.")
    if primeiro in dupla_a:
        minha, outra = dupla_a, dupla_b
    elif primeiro in dupla_b:
        minha, outra = dupla_b, dupla_a
    else:
        return erro("Toque em quem sai primeiro.")
    if segundo not in outra:
        return erro("Quem joga depois tem que ser da outra dupla.")
    parceiro = minha[1] if minha[0] == primeiro else minha[0]
    parceiro_segundo = outra[1] if outra[0] == segundo else outra[0]
    ordem = [primeiro, segundo, parceiro, parceiro_segundo]
    base = 0 if quando == "primeira" else (-len(aberta["pontos"])) % 4
    db.execute(
        "UPDATE partidas SET ordem_json = %s, saidor_idx = %s, "
        "datestamp_update = CURRENT_TIMESTAMP WHERE id = %s",
        (json.dumps(ordem, ensure_ascii=False), base, partida_id),
    )
    log_evento("EDICAO_REGISTRO_CRITICO", tabela="partidas", id=partida_id, campo="ordem")
    return _resposta()


@bp.post("/api/partidas/<int:partida_id>/pontos")
def lancar_ponto(partida_id):
    dados = corpo_json()
    if dados is None:
        return erro("Envie os dados no formato certo.")
    aberta = partida_aberta()
    if not aberta or aberta["id"] != partida_id:
        return erro("Essa partida já foi fechada. Recarregue a página.", 404)
    lado = dados.get("lado")
    valor = _valor_ponto(dados.get("valor"))
    if lado not in LADOS:
        return erro("Escolha a dupla do ponto.")
    if valor is None:
        return erro("Digite um ponto de 1 a 999.")
    novo_id = db.execute(
        "INSERT INTO pontos (partida_id, lado, valor) VALUES (%s, %s, %s)",
        (partida_id, lado, valor),
    )
    log_evento("CRIACAO_REGISTRO_CRITICO", tabela="pontos", id=novo_id)
    return _resposta(201)


@bp.patch("/api/pontos/<int:ponto_id>")
def alterar_ponto(ponto_id):
    dados = corpo_json()
    if dados is None:
        return erro("Envie os dados no formato certo.")
    _partida, ponto = _ponto_da_partida_aberta(ponto_id)
    if not ponto:
        return erro("Ponto não encontrado. Recarregue a página.", 404)

    novo_valor = ponto["valor"]
    novo_lado = ponto["lado"]
    if "valor" in dados:
        novo_valor = _valor_ponto(dados["valor"])
        if novo_valor is None:
            return erro("Digite um ponto de 1 a 999.")
    if "lado" in dados:
        if dados["lado"] not in LADOS:
            return erro("Escolha a dupla do ponto.")
        novo_lado = dados["lado"]

    db.execute(
        "UPDATE pontos SET valor = %s, lado = %s, datestamp_update = CURRENT_TIMESTAMP "
        "WHERE id = %s",
        (novo_valor, novo_lado, ponto_id),
    )
    log_evento("EDICAO_REGISTRO_CRITICO", tabela="pontos", id=ponto_id)
    return _resposta()


@bp.delete("/api/pontos/<int:ponto_id>")
def apagar_ponto(ponto_id):
    _partida, ponto = _ponto_da_partida_aberta(ponto_id)
    if not ponto:
        return erro("Ponto não encontrado. Recarregue a página.", 404)
    db.execute(
        "UPDATE pontos SET D_E_L_E_T = 1, datestamp_update = CURRENT_TIMESTAMP WHERE id = %s",
        (ponto_id,),
    )
    log_evento("EXCLUSAO_REGISTRO_CRITICO", tabela="pontos", id=ponto_id)
    return _resposta()
