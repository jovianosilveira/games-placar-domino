-- Dominó: schema SQLite. Roda no boot (CREATE IF NOT EXISTS).

CREATE TABLE IF NOT EXISTS jogadores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    vai_jogar SMALLINT NOT NULL DEFAULT 1,
    D_E_L_E_T SMALLINT DEFAULT 0,
    usuario_insert INTEGER,
    usuario_update INTEGER,
    datestamp_insert TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    datestamp_update TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sorteios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    duplas_json TEXT NOT NULL,
    sobra_json TEXT NOT NULL,
    D_E_L_E_T SMALLINT DEFAULT 0,
    usuario_insert INTEGER,
    usuario_update INTEGER,
    datestamp_insert TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    datestamp_update TIMESTAMP
);

CREATE TABLE IF NOT EXISTS partidas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    a1 TEXT NOT NULL,
    a2 TEXT NOT NULL,
    b1 TEXT NOT NULL,
    b2 TEXT NOT NULL,
    meta INTEGER NOT NULL DEFAULT 100,
    status TEXT NOT NULL DEFAULT 'em_jogo',
    vencedora TEXT,
    ordem_json TEXT,
    saidor_idx INTEGER NOT NULL DEFAULT 0,
    rodada INTEGER NOT NULL DEFAULT 1,
    D_E_L_E_T SMALLINT DEFAULT 0,
    usuario_insert INTEGER,
    usuario_update INTEGER,
    datestamp_insert TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    datestamp_update TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pontos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    partida_id INTEGER NOT NULL REFERENCES partidas(id),
    lado TEXT NOT NULL CHECK (lado IN ('A', 'B')),
    valor INTEGER NOT NULL,
    D_E_L_E_T SMALLINT DEFAULT 0,
    usuario_insert INTEGER,
    usuario_update INTEGER,
    datestamp_insert TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    datestamp_update TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_pontos_partida ON pontos(partida_id);
CREATE INDEX IF NOT EXISTS idx_partidas_status ON partidas(status);
