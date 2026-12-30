# Placar de Dominó

Aplicativo web para a mesa de dominó em duplas: **sorteia as duplas**, **marca os pontos** da partida, mostra **quem sai em cada rodada** e guarda o **placar de vitórias** da noite.

Foi feito para o celular, com cara de aplicativo, letra grande e botões grandes, pensando em quem tem 50 ou 60 anos e não quer se perder em menu. Tudo fica salvo no servidor: fechou o navegador ou acabou a bateria, o placar continua lá.

<p align="center">
  <img src="docs/telas/sorteio.jpg" width="230" alt="Tela Sorteio: lista de jogadores com Joga ligado e botão Sortear duplas">
  <img src="docs/telas/partida.jpg" width="230" alt="Tela Partida: duas colunas com o total de cada dupla, botões + Ponto e a faixa do saidor da rodada">
  <img src="docs/telas/placar.jpg" width="230" alt="Tela Placar: vitórias por dupla e lista das partidas">
</p>

<p align="center">
  <img src="docs/telas/partida-escuro.jpg" width="230" alt="Tela Partida no tema escuro">
  <img src="docs/telas/entrar.jpg" width="230" alt="Tela de senha para entrar no app">
</p>

## O que ele faz

**Sorteio**
- Digite o nome de quem está na mesa. A chave **Joga** liga e desliga quem entra no sorteio.
- **Sortear duplas** forma as duplas ao acaso. Com número ímpar, alguém fica de fora e o app avisa quem.
- **Começar partida** com meta de 100 (já marcada), 150 ou 200 pontos.
- **Zerar** apaga os nomes, as duplas e a partida em andamento, para começar do zero.

**Partida**
- **+ Ponto** em cada dupla, com atalhos de 5, 10, 15, 20, 25, 30, 40 e 50.
- **Lápis** ao lado de cada ponto para corrigir o valor, passar para a outra dupla ou apagar.
- **Arrastar** o ponto de uma coluna para a outra também troca de dupla.
- **Saidor da rodada:** depois do primeiro ponto, o app pergunta quem saiu na primeira rodada e quem é o próximo da mesa. A partir daí, a faixa acima do menu mostra *quem sai agora* e *quem sai depois*. Cada ponto lançado fecha uma rodada e passa a vez. Apagou um ponto, o saidor volta sozinho. Tocar na faixa corrige a ordem.
- Quando uma dupla chega na meta: **Revanche** (mesmas duplas, placar zerado) ou **Novo sorteio**.

**Placar**
- Vitórias por dupla, da que mais ganhou para a que menos ganhou.
- Lista das partidas: quem venceu, o placar final, contra quem, dia e hora.
- **Zerar placar** começa a contagem de novo.

**Em todas as telas**
- Tema **Claro** ou **Escuro**, guardado no celular.
- Instala como aplicativo: no Chrome do celular, menu ⋮ e depois **Adicionar à tela inicial**.
- **Senha master** opcional: cada celular digita uma vez e fica lembrado por 1 ano.

## Rodar no seu computador

Precisa do [Python](https://www.python.org/downloads/) 3.10 ou mais novo. No Linux e no macOS, troque `python` por `python3` se o comando não existir.

```bash
git clone https://github.com/jovianosilveira/games-placar-domino.git
cd games-placar-domino
python -m venv .venv
```

Windows (PowerShell):

```powershell
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
$env:SECRET_KEY = python -c "import secrets; print(secrets.token_hex(32))"
$env:COOKIE_SEGURO = "0"
python app.py
```

Linux ou macOS:

```bash
source .venv/bin/activate
pip install -r requirements.txt
export SECRET_KEY=$(python -c "import secrets; print(secrets.token_hex(32))")
export COOKIE_SEGURO=0
python app.py
```

Abra `http://127.0.0.1:5000`. O banco SQLite é criado sozinho em `dados/app.db`.

`COOKIE_SEGURO=0` serve só para rodar sem HTTPS no próprio computador. Na internet, deixe sem definir.

## Publicar na internet (Docker)

O projeto já vem com `Dockerfile` (Python 3.12, gunicorn com 1 worker, usuário sem root e teste de saúde em `/health`).

```bash
docker build -t placar-domino .
docker run -d --name placar-domino -p 5000:5000 \
  -e SECRET_KEY="cole_aqui_64_caracteres_hex" \
  -e SENHA_MASTER="uma_senha_para_a_turma" \
  -v placar-domino-dados:/app/dados \
  placar-domino
```

Três cuidados:

1. **Volume em `/app/dados`.** É onde mora o banco. Sem volume, o placar some quando o container é recriado.
2. **HTTPS na frente.** O cookie de sessão sai marcado como seguro. Use um proxy com HTTPS (Caddy, Traefik, Nginx, EasyPanel, Coolify).
3. **Um worker só.** O SQLite e o limite de tentativas ficam num processo. Para mais acessos, aumente as threads, não os workers.

### No EasyPanel

1. Crie um serviço **App** e suba o código (pelo GitHub ou em ZIP). O EasyPanel usa o `Dockerfile` sozinho.
2. Em **Ambiente**, coloque `SECRET_KEY` e, se quiser senha, `SENHA_MASTER`.
3. Em **Armazenamento**, crie uma **Montagem de Volume** (não Bind) com o caminho `/app/dados`.
4. Em **Domínios**, aponte para a porta `5000` com HTTPS.
5. Clique em **Implantar**. A bolinha fica verde quando o `/health` responde.

## Variáveis de ambiente

| Variável | Obrigatória | O que faz |
|---|---|---|
| `SECRET_KEY` | sim | Assina a sessão. Mínimo de 32 caracteres. Gere com `python -c "import secrets; print(secrets.token_hex(32))"`. Sem ela, o app não sobe. |
| `SENHA_MASTER` | não | Senha para entrar no app. Cada celular digita uma vez e fica lembrado por 1 ano. Trocou a senha, todos digitam de novo. Vazia, o app abre sem senha. |
| `COOKIE_SEGURO` | não | `0` só para rodar local sem HTTPS. Padrão `1`. |
| `RATE_LIMIT_FORM_POR_MIN` | não | Quantas ações (POST) cada IP pode fazer por minuto. Padrão `60`. |
| `DB_PATH` | não | Caminho do banco SQLite. Padrão `dados/app.db`. |
| `PORT` | não | Porta do `python app.py` local. Padrão `5000`. |

## Segurança

- Proteção CSRF em toda ação que muda dado, cabeçalhos de segurança (CSP sem script inline, HSTS, `nosniff`, `frame-ancestors`) e limite de ações por minuto.
- Senha master comparada em tempo constante. Depois de 5 senhas erradas, o IP espera 10 minutos.
- SQL sempre com parâmetro, nunca texto montado. Nada é apagado de verdade: jogador, ponto e partida recebem marca de excluído.
- Sem CDN: a fonte, os ícones e os scripts saem do próprio servidor.
- Log em JSON no `stdout`, pronto para o painel do servidor.

## Como o código está organizado

```
app.py                 entrada do Flask, rotas /, /health e o manifesto
core/db.py             SQLite: query, query_one, execute, transaction
core/security.py       CSRF, cookies, cabeçalhos, limite de POST, log
modules/acesso.py      senha master (/entrar)
modules/sorteio.py     jogadores, sorteio das duplas e Zerar
modules/placar.py      partida, pontos, saidor da rodada e placar de vitórias
scripts/schema.sql     tabelas, criadas sozinhas na primeira vez
templates/             telas (Jinja)
static/                CSS, JavaScript puro, fonte, ícones e manifesto
```

Stack: Python, Flask 3.1, SQLite, gunicorn, HTML, CSS e JavaScript puros, sem framework de front e sem etapa de build.

## Licença

Código sob a [licença MIT](LICENSE): use, copie, mude e distribua à vontade.

A fonte [Poppins](https://github.com/itfoundry/Poppins), em `static/fonts`, segue a SIL Open Font License 1.1 ([static/fonts/OFL.txt](static/fonts/OFL.txt)).
