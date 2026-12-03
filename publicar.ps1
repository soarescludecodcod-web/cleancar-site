# Publica o site no Cloudflare Pages (projeto cleancar-site)
$ErrorActionPreference = 'Stop'

$nodeDir = Join-Path $env:LOCALAPPDATA 'Programs\nodejs-portable\node-v26.14.0-win-x64'
$wrangler = Join-Path $nodeDir 'wrangler.cmd'
if (-not (Test-Path -LiteralPath $wrangler)) {
  throw "Wrangler nao encontrado em $nodeDir. Rode: npm install -g wrangler"
}

$root = $PSScriptRoot
$dist = Join-Path $env:TEMP 'cleancar-dist'
if (Test-Path -LiteralPath $dist) { Remove-Item -LiteralPath $dist -Recurse -Force }
New-Item -ItemType Directory -Path $dist -Force | Out-Null
Copy-Item -LiteralPath (Join-Path $root 'index.html') -Destination $dist
Copy-Item -LiteralPath (Join-Path $root 'servicos.html') -Destination $dist
Copy-Item -LiteralPath (Join-Path $root 'assets') -Destination $dist -Recurse

Write-Host "Publicando em https://cleancar-site.pages.dev ..." -ForegroundColor Cyan
& $wrangler pages deploy $dist --project-name cleancar-site --branch main --commit-dirty=true
