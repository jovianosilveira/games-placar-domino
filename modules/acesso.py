"""Senha master. Com SENHA_MASTER no ambiente, cada aparelho digita a senha uma vez
e fica lembrado (cookie de sessão de 1 ano). Trocou a senha, todo mundo digita de novo.
Sem SENHA_MASTER, o app abre direto."""
import hashlib
import hmac
import math
import os
import secrets
import time

from flask import Blueprint, current_app, jsonify, redirect, render_template, request, session

from core.security import log_evento
from modules.comum import corpo_json, erro

bp = Blueprint("acesso", __name__)

LIVRES = ("/entrar", "/api/entrar", "/health", "/manifest.webmanifest", "/sw.js", "/static/", "/favicon.ico")
MAX_ERROS = 5
BLOQUEIO_SEG = 600
_erros = {}  # ip -> [senhas erradas seguidas, bloqueado até (monotonic)]


def _senha():
    return current_app.config.get("SENHA_MASTER", "")


def _marca():
    """Selo da senha atual, guardado na sessão. Muda quando a senha muda."""
    chave = current_app.config["SECRET_KEY"].encode()
    return hmac.new(chave, _senha().encode(), hashlib.sha256).hexdigest()[:32]


def liberado():
    if not _senha():
        return True
    selo = session.get("entrou")
    return isinstance(selo, str) and hmac.compare_digest(selo, _marca())


def init_acesso(app):
    app.config["SENHA_MASTER"] = os.environ.get("SENHA_MASTER", "").strip()

    @app.before_request
    def _exigir_senha():
        if request.path.startswith(LIVRES) or liberado():
            return None
        if request.path.startswith("/api/"):
            return jsonify(erro="Digite a senha para entrar."), 401
        return redirect("/entrar")


@bp.get("/entrar")
def tela():
    if liberado():
        return redirect("/")
    return render_template("entrar.html", aba=None)


@bp.post("/api/entrar")
def entrar():
    dados = corpo_json()
    if dados is None:
        return erro("Envie os dados no formato certo.")
    if not _senha():
        return jsonify(ok=True)

    ip = request.remote_addr or "?"
    agora = time.monotonic()
    if len(_erros) > 5000:
        for chave in [k for k, v in _erros.items() if v[1] < agora]:
            _erros.pop(chave, None)
    conta = _erros.setdefault(ip, [0, 0.0])
    if conta[1] > agora:
        minutos = math.ceil((conta[1] - agora) / 60)
        return erro(f"Muitas senhas erradas. Espere {minutos} min e tente de novo.", 429)

    senha = dados.get("senha")
    if not isinstance(senha, str) or not hmac.compare_digest(senha.encode(), _senha().encode()):
        conta[0] += 1
        if conta[0] >= MAX_ERROS:
            conta[0], conta[1] = 0, agora + BLOQUEIO_SEG
            log_evento("LOGIN_BLOQUEADO", "WARNING")
        else:
            log_evento("LOGIN_FALHOU", "WARNING")
        return erro("Senha errada. Confira e tente de novo.", 401)

    _erros.pop(ip, None)
    session.clear()
    session["csrf_token"] = secrets.token_hex(32)
    session["entrou"] = _marca()
    session.permanent = True
    log_evento("LOGIN_OK")
    return jsonify(ok=True)
