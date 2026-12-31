#!/usr/bin/env bash
# Placar de Dominó: instala e abre no macOS ou no Linux.
# Uso, no Terminal:
#   curl -fsSL https://raw.githubusercontent.com/jovianosilveira/games-placar-domino/main/instalar.sh | bash
# Confere o Python 3.10 ou mais novo, baixa o app, instala o que ele precisa
# e abre http://127.0.0.1:5000 no navegador.
set -e

tem_python() { command -v "$1" >/dev/null 2>&1 && "$1" -c "import sys; sys.exit(0 if sys.version_info >= (3, 10) else 1)" 2>/dev/null; }

echo "1/4 Conferindo o Python..."
PY=""
for c in python3 python; do if tem_python "$c"; then PY="$c"; break; fi; done
if [ -z "$PY" ]; then
  if [ "$(uname)" = "Darwin" ] && command -v brew >/dev/null 2>&1; then
    echo "    Instalando o Python pelo Homebrew..."; brew install python
  elif command -v apt-get >/dev/null 2>&1; then
    echo "    Instalando o Python pelo apt (vai pedir a sua senha)..."; sudo apt-get update && sudo apt-get install -y python3 python3-venv python3-pip
  else
    echo "Falta o Python 3.10 ou mais novo. Baixe em https://www.python.org/downloads/ e rode este comando de novo."; exit 1
  fi
  for c in python3 python; do if tem_python "$c"; then PY="$c"; break; fi; done
  [ -n "$PY" ] || { echo "Não achei o Python 3.10 depois de instalar. Abra outro Terminal e rode de novo."; exit 1; }
fi

echo "2/4 Baixando o app..."
DESTINO="${PLACAR_DESTINO:-$HOME}"
ZIP="$(mktemp -d)/placar-domino.zip"
curl -fsSL https://github.com/jovianosilveira/games-placar-domino/archive/refs/heads/main.zip -o "$ZIP"
"$PY" -m zipfile -e "$ZIP" "$DESTINO"
cd "$DESTINO/games-placar-domino-main"

echo "3/4 Instalando o que o app precisa..."
[ -x .venv/bin/python ] || "$PY" -m venv .venv
.venv/bin/python -m pip install --quiet --disable-pip-version-check -r requirements.txt

echo "4/4 Abrindo o app em http://127.0.0.1:5000 (para fechar, Ctrl+C neste Terminal)"
export SECRET_KEY="$(.venv/bin/python -c 'import secrets; print(secrets.token_hex(32))')"
export COOKIE_SEGURO=0
( sleep 4; if command -v open >/dev/null 2>&1; then open http://127.0.0.1:5000; elif command -v xdg-open >/dev/null 2>&1; then xdg-open http://127.0.0.1:5000; fi ) >/dev/null 2>&1 &
exec .venv/bin/python app.py
