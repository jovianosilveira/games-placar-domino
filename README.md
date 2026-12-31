<p align="center">
  <img src="docs/capa.jpg" alt="Placar de Dominó: pedras de dominó caindo em fila numa mesa, à noite">
</p>

# Placar de Dominó

[![](https://img.shields.io/badge/Autor-Joviano_Silveira-red.svg)](https://www.joviano.com/)
[![](https://img.shields.io/badge/Feito_na-F%C3%A1brica_de_Apps-orange.svg)](https://link.joviano.com/gh-domino)
[![](https://img.shields.io/badge/Python-3.10+-blue.svg)](https://www.python.org/downloads/)
[![](https://img.shields.io/badge/Flask-3.1-black.svg)](https://flask.palletsprojects.com/)
[![](https://img.shields.io/badge/SQLite-banco_local-blueviolet.svg)](https://www.sqlite.org/)
[![](https://img.shields.io/badge/Licen%C3%A7a-MIT-green.svg)](LICENSE)
[![](https://img.shields.io/badge/Linkedin-blue.svg)](https://www.linkedin.com/in/jovianosilveira/)
[![](https://img.shields.io/badge/Youtube-red.svg)](https://www.youtube.com/jovianosilveira)
[![](https://img.shields.io/badge/Instagram-blueviolet.svg)](https://www.instagram.com/jovi.silveira/)
[![](https://img.shields.io/badge/TikTok-black.svg)](https://www.tiktok.com/@jovi.silveira)

Aplicativo web para a mesa de dominó em duplas: **sorteia as duplas**, **marca os pontos** da partida, mostra **quem sai em cada rodada** e guarda o **placar de vitórias** da noite.

Como ele nasceu, numa mesa de dominó em família, está no [artigo do blog](https://www.joviano.com/blog/app-placar-domino). Faz parte do [ia-projetos](https://github.com/jovianosilveira/ia-projetos), o índice dos projetos abertos do Joviano Silveira.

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
- Digite o nome de quem está na mesa, até 4 jogadores. A chave **Joga** liga e desliga quem entra no sorteio.
- **Lápis** ao lado do nome corrige um nome digitado errado. A correção vale também nas duplas, na partida e no placar.
- **Sortear duplas** forma as duplas ao acaso.
- **Escolher duplas** monta na mão: toque em duas pessoas e elas viram a Dupla 1; as outras duas viram a Dupla 2.
- **Começar partida** com meta de 100 (já marcada), 150 ou 200 pontos.
- **Zerar** apaga os nomes, as duplas e a partida em andamento, para começar do zero.

**Partida**
- **+ Ponto** em cada dupla, com atalhos de 5, 10, 15, 20, 25, 30, 40 e 50.
- **Lápis** ao lado de cada ponto para corrigir o valor, passar para a outra dupla ou apagar.
- **Arrastar** o ponto de uma coluna para a outra também troca de dupla. O ícone de informação ao lado da meta explica como.
- **Saidor da rodada:** depois do primeiro ponto, o app pergunta quem saiu na primeira rodada e quem é o próximo da mesa. A partir daí, a faixa acima do menu mostra *quem sai agora* e *quem sai depois*. Cada ponto lançado fecha uma rodada e passa a vez. Apagou um ponto, o saidor volta sozinho. Tocar na faixa corrige a ordem.
- Quando uma dupla chega na meta: **Revanche** (mesmas duplas, placar zerado) ou **Novo sorteio**.

**Placar**
- Vitórias por dupla, da que mais ganhou para a que menos ganhou.
- Lista das partidas: quem venceu, o placar final, contra quem, dia e hora.
- **Lápis** em cada partida reabre a partida para passar um ponto para a dupla certa. **Salvar correção** volta ao placar com a vitória certa.
- **Zerar placar** começa a contagem de novo.

**Em todas as telas**
- Tema **Claro** ou **Escuro**, guardado no celular.
- Instala como aplicativo e abre em tela cheia. Quem abre pelo navegador do celular vê uma janelinha **Instalar o app** com o caminho do seu aparelho. **Agora não** esconde por 3 dias.
  - **Android (Chrome):** toque em **Instalar** na janelinha. Sem o botão: menu ⋮ e depois **Instalar app** ou **Adicionar à tela inicial**.
  - **iPhone, no Chrome:** toque no quadrado com a seta para cima, **à esquerda do endereço**, depois em **Ver Mais** e em **Adicionar à Tela de Início**. Cuidado: o *Compartilhar o Chrome* do menu ⋯ compartilha o próprio Chrome, não a página.
  - **iPhone, no Safari:** toque em **Compartilhar**, depois em **Ver Mais** e em **Adicionar à Tela de Início**.
  - Depois, abra sempre pelo ícone na tela inicial: é assim que ele abre em tela cheia.
- **Senha master** opcional: cada celular digita uma vez e fica lembrado por 1 ano.

## Rodar no seu computador

### Windows: um comando só

Abra o **PowerShell** (aperte a tecla Windows, digite `PowerShell` e Enter), cole a linha abaixo e aperte Enter:

```powershell
irm https://raw.githubusercontent.com/jovianosilveira/games-placar-domino/main/instalar.ps1 | iex
```

Ele faz tudo sozinho, em 4 passos, e no fim o app abre no navegador:

1. **Confere o Python.** Precisa do 3.10 ou mais novo. Se não tiver, instala o Python 3.12 pelo winget, o instalador de programas do próprio Windows.
2. **Baixa o app** para a pasta `games-placar-domino-main`, dentro da sua pasta de usuário.
3. **Instala o que o app precisa.**
4. **Abre o app** em `http://127.0.0.1:5000`.

Para fechar, aperte `Ctrl+C` na janela do PowerShell. Para abrir de novo, rode o mesmo comando: ele pega a versão mais nova e não apaga o placar salvo.

> Quer ler antes de rodar? O comando executa o arquivo [instalar.ps1](instalar.ps1) deste repositório.
> Se o Python acabou de ser instalado e a janela pedir, feche o PowerShell, abra de novo e rode o mesmo comando.

### macOS ou Linux: um comando só

No Terminal:

```bash
curl -fsSL https://raw.githubusercontent.com/jovianosilveira/games-placar-domino/main/instalar.sh | bash
```

Faz os mesmos 4 passos com o arquivo [instalar.sh](instalar.sh). Sem o Python 3.10, ele instala pelo Homebrew no macOS ou pelo apt no Ubuntu e no Debian; fora disso, mostra onde baixar.

### Passo a passo, na mão

Precisa do [Python](https://www.python.org/downloads/) 3.10 ou mais novo. Para conferir, rode `python --version` (no Linux e no macOS, `python3 --version`). No Linux e no macOS, troque `python` por `python3` se o comando não existir.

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

## Publicar no EasyPanel pelo Git (o jeito fácil)

Sem baixar nada no computador: o EasyPanel puxa o código direto daqui do GitHub e monta tudo pelo `Dockerfile`.

**Antes de começar, gere a chave secreta** (uma vez só). Qualquer um destes comandos serve:

```bash
python -c "import secrets; print(secrets.token_hex(32))"
openssl rand -hex 32
```

Guarde o resultado: são 64 letras e números.

**No EasyPanel:**

1. **Crie o serviço.** Abra o seu projeto, clique em **+ Serviço** e escolha **App**. Dê um nome, por exemplo `domino`.
2. **Fonte.** Na aba **Git**, preencha:
   - **URL do Repositório:** `https://github.com/jovianosilveira/games-placar-domino.git` (ou o endereço da sua cópia, veja o passo 8)
   - **Ramo:** `main`
   - **Caminho de Compilação:** digite `/`. A barra cinza que aparece no campo é só a dica: sem digitar, dá "Erro de Validação".

   Clique em **Guardar**. Em **Construção**, deixe **Dockerfile** marcado.
3. **Ambiente.** Cole as variáveis e clique em **Guardar**:
   ```
   SECRET_KEY=a_chave_de_64_caracteres_que_voce_gerou
   SENHA_MASTER=a_senha_da_turma
   ```
   Sem `SENHA_MASTER`, o app abre sem senha.
4. **Armazenamento.** Clique em **Montagem de Volume** (não em Bind). **Nome:** `dados`. **Caminho de Montagem:** `/app/dados`. É onde mora o banco: sem isso, o placar some a cada atualização.
5. **Domínios.** No domínio do serviço, a porta tem que ser `5000`.
6. **Implantar.** Clique no botão verde **Implantar**. Quando a bolinha do serviço ficar verde, abra o domínio no celular.
7. **Conferir.** O endereço `/health` do seu domínio responde `{"ok":true}`.

**Atualizar:** clique em **Implantar** de novo. O EasyPanel baixa a versão mais nova do ramo `main`.

**8. Atualizar sozinho (opcional).** Funciona no repositório que é seu:

1. Aqui no GitHub, clique em **Fork** para ter a sua cópia e use o endereço dela no passo 2.
2. No EasyPanel, abra **Implantações** e copie o link de **Gatilho de Implantação**.
3. No GitHub, na sua cópia: **Settings > Webhooks > Add webhook**.
   - **Payload URL:** o link copiado
   - **Content type:** `application/json`
   - Deixe marcado **Just the push event** e clique em **Add webhook**.

Pronto: cada mudança enviada para o `main` publica sozinha. O link do gatilho funciona como uma senha: não publique ele.

## Publicar com Docker (outro servidor)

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
2. **HTTPS na frente.** O cookie de sessão sai marcado como seguro. Use um proxy com HTTPS (Caddy, Traefik, Nginx, Coolify).
3. **Um worker só.** O SQLite e o limite de tentativas ficam num processo. Para mais acessos, aumente as threads, não os workers.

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

## Feito na Fábrica de Apps

<p align="center">
  <a href="https://link.joviano.com/gh-domino"><img src="https://raw.githubusercontent.com/jovianosilveira/img/master/fabrica-de-apps/propaganda.jpg" alt="Fábrica de Apps, mentoria com Joviano Silveira: construa o seu app com IA, do problema real até o ar, com o método GENESIS"></a>
</p>

Este app foi feito com IA e com o **método GENESIS**, o mesmo que se usa na **Fábrica de Apps**, a mentoria do Joviano Silveira. Lá você constrói o seu próprio sistema, do problema real até o app no ar, com aulas ao vivo, Hot Seat, grupo e apoio individual. Não precisa saber programar: precisa querer construir.

**[Conheça a mentoria Fábrica de Apps](https://link.joviano.com/gh-domino)**

### Quem criou a Fábrica de Apps

<img src="https://raw.githubusercontent.com/jovianosilveira/img/master/fabrica-de-apps/joviano-redondo.png" alt="Joviano Silveira, o Jovi" width="140" align="left">

**Joviano Silveira, o Jovi** · educador, criador, sempre aprendiz

Trabalha com dados de contabilidade desde 2006, entre indústria, auditoria e controladoria. Fundou a Black Eagle, escola de Excel, Power Query, SQL, Power BI e Python, e é Microsoft MVP em Data Platform desde 2022. Em 2026 criou a Mentoria Fábrica de Apps e o método GENESIS, para construir sistemas com IA.

[![](https://img.shields.io/badge/Mentoria-F%C3%A1brica_de_Apps-orange.svg)](https://link.joviano.com/gh-domino)
[![](https://img.shields.io/badge/Nossa_hist%C3%B3ria-joviano.com-red.svg)](https://www.joviano.com/sobre)
[![](https://img.shields.io/badge/Linkedin-blue.svg)](https://www.linkedin.com/in/jovianosilveira/)
[![](https://img.shields.io/badge/Youtube-red.svg)](https://www.youtube.com/@jovianosilveira)
[![](https://img.shields.io/badge/Instagram-blueviolet.svg)](https://www.instagram.com/jovi.silveira/)
[![](https://img.shields.io/badge/TikTok-black.svg)](https://www.tiktok.com/@jovi.silveira)

<br clear="left">

## Licença

Código sob a [licença MIT](LICENSE): use, copie, mude e distribua à vontade.

A fonte [Poppins](https://github.com/itfoundry/Poppins), em `static/fonts`, segue a SIL Open Font License 1.1 ([static/fonts/OFL.txt](static/fonts/OFL.txt)).
