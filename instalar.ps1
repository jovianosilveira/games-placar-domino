# Placar de Dominó: instala e abre no Windows.
# Uso, no PowerShell:
#   irm https://raw.githubusercontent.com/jovianosilveira/games-placar-domino/main/instalar.ps1 | iex
# Confere o Python 3.10 ou mais novo (instala pelo winget se faltar), baixa o app,
# instala o que ele precisa e abre http://127.0.0.1:5000 no navegador.

$ErrorActionPreference = 'Stop'

function Test-Python($cmd) {
    try { return ((& $cmd -c "import sys; print(sys.version_info >= (3, 10))" 2>$null) -eq 'True') }
    catch { return $false }
}

Write-Host "1/4 Conferindo o Python..." -ForegroundColor Cyan
$py = $null
foreach ($c in 'py', 'python') {
    if ((Get-Command $c -ErrorAction SilentlyContinue) -and (Test-Python $c)) { $py = $c; break }
}
if (-not $py) {
    if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
        throw "Falta o Python 3.10 ou mais novo. Baixe em https://www.python.org/downloads/ e rode este comando de novo."
    }
    Write-Host "    Python não encontrado. Instalando o Python 3.12 pelo winget..." -ForegroundColor Yellow
    winget install -e --id Python.Python.3.12 --accept-package-agreements --accept-source-agreements
    $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
    foreach ($c in 'py', 'python', "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe") {
        if ((Get-Command $c -ErrorAction SilentlyContinue) -and (Test-Python $c)) { $py = $c; break }
    }
    if (-not $py) { throw "O Python foi instalado, mas esta janela ainda não o enxerga. Feche o PowerShell, abra de novo e rode o mesmo comando." }
}

Write-Host "2/4 Baixando o app..." -ForegroundColor Cyan
$destino = if ($env:PLACAR_DESTINO) { $env:PLACAR_DESTINO } else { $HOME }
$zip = Join-Path $env:TEMP 'placar-domino.zip'
Invoke-WebRequest 'https://github.com/jovianosilveira/games-placar-domino/archive/refs/heads/main.zip' -OutFile $zip -UseBasicParsing
Expand-Archive $zip $destino -Force
$pasta = Join-Path $destino 'games-placar-domino-main'
Set-Location $pasta

Write-Host "3/4 Instalando o que o app precisa..." -ForegroundColor Cyan
if (-not (Test-Path '.venv\Scripts\python.exe')) { & $py -m venv .venv }
$venv = Join-Path $pasta '.venv\Scripts\python.exe'
& $venv -m pip install --quiet --disable-pip-version-check -r requirements.txt

Write-Host "4/4 Abrindo o app em http://127.0.0.1:5000 (para fechar, Ctrl+C nesta janela)" -ForegroundColor Green
$env:SECRET_KEY = & $venv -c "import secrets; print(secrets.token_hex(32))"
$env:COOKIE_SEGURO = '0'
Start-Job { Start-Sleep 4; Start-Process 'http://127.0.0.1:5000' } | Out-Null
& $venv app.py
