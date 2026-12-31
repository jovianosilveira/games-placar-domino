"""Dominó: sorteio de duplas, partida e placar de vitórias. Ponto de entrada Flask."""
import os
import sys

from flask import Flask, jsonify, redirect, request, send_from_directory

from core import db
from core.security import init_security
from modules.acesso import bp as acesso_bp
from modules.acesso import init_acesso
from modules.placar import bp as placar_bp
from modules.sorteio import bp as sorteio_bp


def criar_app():
    chave = os.environ.get("SECRET_KEY", "")
    if len(chave) < 32:
        sys.exit(
            "SECRET_KEY ausente ou curta. Gere uma com: "
            "python -c \"import secrets; print(secrets.token_hex(32))\""
        )

    app = Flask(__name__)
    app.config["SECRET_KEY"] = chave
    app.json.ensure_ascii = False

    init_security(app)
    init_acesso(app)
    db.init_db()

    app.register_blueprint(acesso_bp)
    app.register_blueprint(sorteio_bp)
    app.register_blueprint(placar_bp)

    @app.get("/")
    def inicio():
        return redirect("/partida" if placar_bp_tem_partida() else "/sorteio")

    @app.get("/health")
    def saude():
        return jsonify(ok=True)

    @app.get("/manifest.webmanifest")
    def manifesto():
        return send_from_directory(
            app.static_folder, "manifest.webmanifest", mimetype="application/manifest+json"
        )

    @app.get("/sw.js")
    def service_worker():
        resp = send_from_directory(app.static_folder, "sw.js", mimetype="application/javascript")
        resp.headers["Cache-Control"] = "no-cache"
        return resp

    @app.errorhandler(404)
    def nao_achou(_erro):
        if request.path.startswith("/api/"):
            return jsonify(erro="Não encontrado. Recarregue a página."), 404
        return redirect("/")

    @app.errorhandler(405)
    def metodo(_erro):
        return jsonify(erro="Ação não permitida."), 405

    @app.errorhandler(500)
    def falhou(_erro):
        return jsonify(erro="Algo deu errado. Tente de novo."), 500

    return app


def placar_bp_tem_partida():
    from modules.placar import partida_aberta

    return partida_aberta() is not None


app = criar_app()

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.environ.get("PORT", "5000")), debug=False)
