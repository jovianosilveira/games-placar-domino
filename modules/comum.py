"""Ajudantes das rotas: leitura de JSON e resposta de erro."""
from flask import jsonify, request


def corpo_json():
    """Devolve o corpo como dict, ou None se não veio JSON válido."""
    if not request.is_json:
        return None
    dados = request.get_json(silent=True)
    return dados if isinstance(dados, dict) else None


def erro(mensagem, codigo=400):
    return jsonify(erro=mensagem), codigo
