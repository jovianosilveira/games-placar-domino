"""Jogadores e sorteio das duplas."""
import json
import random

from flask import Blueprint, jsonify, render_template

from core import db
from core.security import log_evento
from modules.comum import corpo_json, erro

bp = Blueprint("sorteio", __name__)
_sorte = random.SystemRandom()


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
    repetido = db.query_one(
        "SELECT id FROM jogadores WHERE D_E_L_E_T = 0 AND lower(nome) = lower(%s)", (nome,)
    )
    if repetido:
        return erro("Esse nome já está na lista.")
    novo_id = db.execute("INSERT INTO jogadores (nome, vai_jogar) VALUES (%s, 1)", (nome,))
    log_evento("CRIACAO_REGISTRO_CRITICO", tabela="jogadores", id=novo_id)
    return jsonify(jogadores=listar_jogadores()), 201


@bp.patch("/api/jogadores/<int:jogador_id>")
def alterar_jogador(jogador_id):
    dados = corpo_json()
    if dados is None or not isinstance(dados.get("vai_jogar"), bool):
        return erro("Envie se o jogador vai jogar ou não.")
    if not _jogador_ativo(jogador_id):
        return erro("Jogador não encontrado. Recarregue a página.", 404)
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
