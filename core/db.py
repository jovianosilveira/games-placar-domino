"""SQLite com a mesma interface da versão Postgres: query, query_one, execute, transaction.

SQL escrito com %s; aqui vira ?. Nunca f-string com dado de fora.
"""
import os
import sqlite3
from contextlib import contextmanager

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAMINHO = os.environ.get("DB_PATH") or os.path.join(BASE, "dados", "app.db")


def _conectar():
    os.makedirs(os.path.dirname(CAMINHO), exist_ok=True)
    con = sqlite3.connect(CAMINHO, timeout=10)
    con.row_factory = sqlite3.Row
    con.execute("PRAGMA foreign_keys = ON")
    return con


def _sql(texto):
    return texto.replace("%s", "?")


def query(sql, params=()):
    con = _conectar()
    try:
        return [dict(linha) for linha in con.execute(_sql(sql), params).fetchall()]
    finally:
        con.close()


def query_one(sql, params=()):
    linhas = query(sql, params)
    return linhas[0] if linhas else None


def execute(sql, params=()):
    con = _conectar()
    try:
        cur = con.execute(_sql(sql), params)
        con.commit()
        return cur.lastrowid
    finally:
        con.close()


class _Transacao:
    def __init__(self, con):
        self.con = con

    def execute(self, sql, params=()):
        return self.con.execute(_sql(sql), params).lastrowid

    def query(self, sql, params=()):
        return [dict(linha) for linha in self.con.execute(_sql(sql), params).fetchall()]


@contextmanager
def transaction():
    con = _conectar()
    try:
        yield _Transacao(con)
        con.commit()
    except Exception:
        con.rollback()
        raise
    finally:
        con.close()


def init_db():
    with open(os.path.join(BASE, "scripts", "schema.sql"), encoding="utf-8") as arquivo:
        ddl = arquivo.read()
    con = _conectar()
    try:
        con.execute("PRAGMA journal_mode = WAL")
        con.executescript(ddl)
        con.commit()
    finally:
        con.close()
