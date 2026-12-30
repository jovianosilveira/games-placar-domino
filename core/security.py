"""Segurança do app (modo public): cookies, CSRF, cabeçalhos, limite de POST e log JSON."""
import json
import logging
import os
import secrets
import sys
import time
from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone

from flask import jsonify, request, session
from werkzeug.middleware.proxy_fix import ProxyFix

PATHS_LIBERADOS = ("/static/", "/health", "/manifest.webmanifest", "/favicon.ico")
METODOS_QUE_MUDAM = ("POST", "PUT", "PATCH", "DELETE")

_log = logging.getLogger("domino")
if not _log.handlers:
    _handler = logging.StreamHandler(sys.stdout)
    _handler.setFormatter(logging.Formatter("%(message)s"))
    _log.addHandler(_handler)
    _log.setLevel(logging.INFO)
    _log.propagate = False


def log_evento(event, level="INFO", **extra):
    linha = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "level": level,
        "event": event,
        "ip": request.remote_addr,
        "path": request.path,
        "method": request.method,
    }
    linha.update(extra)
    _log.log(getattr(logging, level, logging.INFO), json.dumps(linha, ensure_ascii=False))


def init_security(app):
    app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1)
    app.config.update(
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SECURE=os.environ.get("COOKIE_SEGURO", "1") != "0",
        SESSION_COOKIE_SAMESITE="Lax",
        PERMANENT_SESSION_LIFETIME=timedelta(days=365),
    )
    limite = int(os.environ.get("RATE_LIMIT_FORM_POR_MIN", "60"))
    janelas = defaultdict(deque)

    @app.before_request
    def _antes():
        if request.path.startswith(PATHS_LIBERADOS):
            return None
        if "csrf_token" not in session:
            session["csrf_token"] = secrets.token_hex(32)
            session.permanent = True
        if request.method not in METODOS_QUE_MUDAM:
            return None

        ip = request.remote_addr or "?"
        agora = time.monotonic()
        fila = janelas[ip]
        while fila and agora - fila[0] > 60:
            fila.popleft()
        if len(fila) >= limite:
            log_evento("RATE_LIMIT_HIT", "WARNING")
            return jsonify(erro="Muitos toques seguidos. Espere um minuto e tente de novo."), 429
        fila.append(agora)

        enviado = request.headers.get("X-CSRF-Token") or request.form.get("csrf_token") or ""
        esperado = session.get("csrf_token", "")
        if not enviado or not secrets.compare_digest(enviado, esperado):
            log_evento("CSRF_INVALIDO", "WARNING")
            return jsonify(erro="Token CSRF invalido. Recarregue a página e tente de novo."), 400
        return None

    @app.context_processor
    def _contexto():
        return {"csrf_token": session.get("csrf_token", "")}

    @app.after_request
    def _cabecalhos(resp):
        resp.headers["X-Content-Type-Options"] = "nosniff"
        resp.headers["X-Frame-Options"] = "SAMEORIGIN"
        resp.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        resp.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        resp.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
        resp.headers["Content-Security-Policy"] = (
            "default-src 'self'; "
            "img-src 'self' data:; "
            "style-src 'self' 'unsafe-inline'; "
            "font-src 'self'; "
            "script-src 'self'; "
            "manifest-src 'self'; "
            "frame-ancestors 'self'"
        )
        if request.path.startswith("/api/"):
            resp.headers["Cache-Control"] = "no-store"
        return resp
