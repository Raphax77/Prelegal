$ErrorActionPreference = 'Stop'
if (-not $env:OPENAI_API_KEY) {
    throw 'Set OPENAI_API_KEY in your environment before starting the adapter.'
}

$adapterDirectory = Join-Path $env:LOCALAPPDATA 'Prelegal'
$keyFile = Join-Path $adapterDirectory 'adapter.key'
[void][System.IO.Directory]::CreateDirectory($adapterDirectory)
if (-not (Test-Path -LiteralPath $keyFile)) {
    [System.IO.File]::WriteAllText($keyFile, "sk-$([guid]::NewGuid().ToString('N'))")
}

$env:PRELEGAL_ADAPTER_KEY = [System.IO.File]::ReadAllText($keyFile).Trim()
$env:PYTHONIOENCODING = 'utf-8'
& litellm --config (Join-Path $PSScriptRoot 'litellm.yaml') --host 127.0.0.1 --port 41463
exit $LASTEXITCODE
