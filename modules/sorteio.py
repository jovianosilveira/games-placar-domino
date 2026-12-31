"""Jogadores e sorteio das duplas."""
import json
import random

from flask import Blueprint, jsonify, render_template

from core import db
from core.security import log_evento
from modules.comum import corpo_json, erro

bp = Blueprint("sorteio", __name__)
_sorte = random.SystemRandom()
MAX_JOGADORES = 4


def listar_jogadores():
    return db.query(
        "SELECT id, nome, vai_jogar FROM jogadores WHERE D_E_L_E_T = 0 "
        "ORDER BY nome COLLATE NOCASE"
    )


def ultimo_sorteio():
    linha = db.query_one(
        "SELECT id, duplas_json, sobra_json FROM sorteios WHERE D_E_L_E_T = 0 "
        "ORDER BY id DESC LIMIT 1"
    )
    if not linha:
        return None
    return {
        "id": linha["id"],
        "duplas": json.loads(linha["duplas_json"]),
        "sobra": json.loads(linha["sobra_json"]),
    }


def _jogador_ativo(jogador_id):
    return db.query_one(
        "SELECT id, nome FROM jogadores WHERE id = %s AND D_E_L_E_T = 0", (jogador_id,)
    )


@bp.get("/sorteio")
def tela():
    return render_template("sorteio.html", aba="sorteio")


@bp.get("/api/sorteio/estado")
def estado():
    return jsonify(jogadores=listar_jogadores(), sorteio=ultimo_sorteio())


@bp.post("/api/jogadores")
def criar_jogador():
    dados = corpo_json()
    if dados is None:
        return erro("Envie os dados no formato certo.")
    nome = " ".join(str(dados.get("nome") or "").split())
    if not nome or len(nome) > 40:
        return erro("Digite um nome com até 40 letras.")
    if len(listar_jogadores()) >= MAX_JOGADORES:
        return erro("A mesa já tem 4 jogadores. Para trocar alguém, toque no nome e corrija.")
    repetido = db.query_one(
        "SELECT id FROM jogadores WHERE D_E_L_E_T = 0 AND lower(nome) = lower(%s)", (nome,)
    )
    if repetido:
        return erro("Esse nome já está na lista.")
    novo_id = db.execute("INSERT INTO jogadores (nome, vai_jogar) VALUES (%s, 1)", (nome,))
    log_evento("CRIACAO_REGISTRO_CRITICO", tabela="jogadores", id=novo_id)
    return jsonify(jogadores=listar_jogadores()), 201


def _trocar_na_lista(lista, antigo, novo):
    """Troca o nome nas listas guardadas em JSON (duplas, sobra, ordem da mesa)."""
    if isinstance(lista, list):
        return [_trocar_na_lista(item, antigo, novo) for item in lista]
    return novo if lista == antigo else lista


def _renomear_em_tudo(t, jogador_id, antigo, novo):
    """O nome corrigido vale na lista, nas duplas sorteadas, na partida e no placar."""
    t.execute(
        "UPDATE jogadores SET nome = %s, datestamp_update = CURRENT_TIMESTAMP WHERE id = %s",
        (novo, jogador_id),
    )
    for linha in t.query(
        "SELECT id, duplas_json, sobra_json FROM sorteios WHERE D_E_L_E_T = 0"
    ):
        duplas = _trocar_na_lista(json.loads(linha["duplas_json"]), antigo, novo)
        sobra = _trocar_na_lista(json.loads(linha["sobra_json"]), antigo, novo)
        t.execute(
            "UPDATE sorteios SET duplas_json = %s, sobra_json = %s, "
            "datestamp_update = CURRENT_TIMESTAMP WHERE id = %s",
            (json.dumps(duplas, ensure_ascii=False), json.dumps(sobra, ensure_ascii=False), linha["id"]),
        )
    for linha in t.query(
        "SELECT id, a1, a2, b1, b2, ordem_json FROM partidas WHERE D_E_L_E_T = 0 "
        "AND (a1 = %s OR a2 = %s OR b1 = %s OR b2 = %s)",
        (antigo, antigo, antigo, antigo),
    ):
        nomes = [novo if linha[c] == antigo else linha[c] for c in ("a1", "a2", "b1", "b2")]
        ordem = linha["ordem_json"]
        if ordem:
            ordem = json.dumps(_trocar_na_lista(json.loads(ordem), antigo, novo), ensure_ascii=False)
        t.execute(
            "UPDATE partidas SET a1 = %s, a2 = %s, b1 = %s, b2 = %s, ordem_json = %s WHERE id = %s",
            (*nomes, ordem, linha["id"]),
        )


@bp.patch("/api/jogadores/<int:jogador_id>")
def alterar_jogador(jogador_id):
    dados = corpo_json()
    if dados is None:
        return erro("Envie os dados no formato certo.")
    jogador = _jogador_ativo(jogador_id)
    if not jogador:
        return erro("Jogador não encontrado. Recarregue a página.", 404)

    if "nome" in dados:
        nome = " ".join(str(dados.get("nome") or "").split())
        if not nome or len(nome) > 40:
            return erro("Digite um nome com até 40 letras.")
        repetido = db.query_one(
            "SELECT id FROM jogadores WHERE D_E_L_E_T = 0 AND lower(nome) = lower(%s) AND id <> %s",
            (nome, jogador_id),
        )
        if repetido:
            return erro("Esse nome já está na lista.")
        if nome != jogador["nome"]:
            with db.transaction() as t:
                _renomear_em_tudo(t, jogador_id, jogador["nome"], nome)
            log_evento("EDICAO_REGISTRO_CRITICO", tabela="jogadores", id=jogador_id, campo="nome")
        return jsonify(jogadores=listar_jogadores(), sorteio=ultimo_sorteio())

    if not isinstance(dados.get("vai_jogar"), bool):
        return erro("Envie se o jogador vai jogar ou não.")
    db.execute(
        "UPDATE jogadores SET vai_jogar = %s, datestamp_update = CURRENT_TIMESTAMP WHERE id = %s",
        (1 if dados["vai_jogar"] else 0, jogador_id),
    )
    log_evento("EDICAO_REGISTRO_CRITICO", tabela="jogadores", id=jogador_id)
    return jsonify(jogadores=listar_jogadores())


@bp.delete("/api/jogadores/<int:jogador_id>")
def remover_jogador(jogador_id):
    if not _jogador_ativo(jogador_id):
        return erro("Jogador não encontrado. Recarregue a página.", 404)
    db.execute(
        "UPDATE jogadores SET D_E_L_E_T = 1, datestamp_update = CURRENT_TIMESTAMP WHERE id = %s",
        (jogador_id,),
    )
    log_evento("EXCLUSAO_REGISTRO_CRITICO", tabela="jogadores", id=jogador_id)
    return jsonify(jogadores=listar_jogadores())


@bp.post("/api/zerar")
def zerar():
    """Começar do zero: tira os nomes, as duplas sorteadas e fecha a partida aberta (lógico).
    O placar de vitórias fica: ele tem o próprio botão de zerar."""
    from modules.placar import fechar_partida_aberta

    fechar_partida_aberta()
    with db.transaction() as t:
        t.execute(
            "UPDATE jogadores SET D_E_L_E_T = 1, datestamp_update = CURRENT_TIMESTAMP "
            "WHERE D_E_L_E_T = 0"
        )
        t.execute(
            "UPDATE sorteios SET D_E_L_E_T = 1, datestamp_update = CURRENT_TIMESTAMP "
            "WHERE D_E_L_E_T = 0"
        )
    log_evento("EXCLUSAO_REGISTRO_CRITICO", tabela="jogadores,sorteios", acao="zerar")
    return jsonify(jogadores=listar_jogadores(), sorteio=ultimo_sorteio())


@bp.post("/api/sorteios")
def sortear():
    nomes = [j["nome"] for j in listar_jogadores() if j["vai_jogar"]]
    if len(nomes) < 4:
        faltam = 4 - len(nomes)
        texto = "Falta 1 jogador" if faltam == 1 else f"Faltam {faltam} jogadores"
        return erro(f"{texto} para formar duas duplas. Ligue \"Joga\" em mais gente.")
    _sorte.shuffle(nomes)
    duplas = [nomes[i:i + 2] for i in range(0, len(nomes) - 1, 2)]
    sobra = nomes[len(duplas) * 2:]
    novo_id = db.execute(
        "INSERT INTO sorteios (duplas_json, sobra_json) VALUES (%s, %s)",
        (json.dumps(duplas, ensure_ascii=False), json.dumps(sobra, ensure_ascii=False)),
    )
    log_evento("CRIACAO_REGISTRO_CRITICO", tabela="sorteios", id=novo_id)
    return jsonify(sorteio=ultimo_sorteio()), 201


@bp.post("/api/sorteios/manual")
def escolher_duplas():
    """Duplas escolhidas na mão. Quem não entrou em dupla fica de fora."""
    dados = corpo_json()
    if dados is None or not isinstance(dados.get("duplas"), list):
        return erro("Envie as duplas no formato certo.")
    na_mesa = [j["nome"] for j in listar_jogadores() if j["vai_jogar"]]
    duplas = []
    usados = set()
    for dupla in dados["duplas"]:
        if (not isinstance(dupla, list) or len(dupla) != 2
                or not all(isinstance(n, str) for n in dupla)):
            return erro("Cada dupla tem que ter duas pessoas.")
        for nome in dupla:
            if nome not in na_mesa:
                return erro("Um dos nomes não está mais na mesa. Recarregue a página.")
            if nome in usados:
                return erro("Uma pessoa não pode estar em duas duplas.")
            usados.add(nome)
        duplas.append(list(dupla))
    if len(duplas) < 2:
        return erro("Forme as duas duplas antes de salvar.")
    sobra = [n for n in na_mesa if n not in usados]
    novo_id = db.execute(
        "INSERT INTO sorteios (duplas_json, sobra_json) VALUES (%s, %s)",
        (json.dumps(duplas, ensure_ascii=False), json.dumps(sobra, ensure_ascii=False)),
    )
    log_evento("CRIACAO_REGISTRO_CRITICO", tabela="sorteios", id=novo_id, modo="manual")
    return jsonify(sorteio=ultimo_sorteio()), 201
