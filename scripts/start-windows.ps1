$containerName = 'prelegal-app'
$running = docker ps --filter 'name=^/prelegal-app$' --filter 'status=running' --format '{{.Names}}'
if ($LASTEXITCODE -ne 0) {
    Write-Error 'Docker could not query running containers. Start Docker Desktop and try again.'
    exit $LASTEXITCODE
}
if ($running -contains $containerName) {
    Write-Output 'Prelegal is already running at http://localhost:8000'
    exit 0
}

$existing = docker ps -aq --filter 'name=^/prelegal-app$'
if ($LASTEXITCODE -ne 0) {
    Write-Error 'Docker could not query existing containers.'
    exit $LASTEXITCODE
}
if ($existing) {
    docker start $containerName
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    Write-Output 'Prelegal is available at http://localhost:8000'
    exit 0
}

$context = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$previousApiKey = $env:OPENROUTER_API_KEY
$hadPreviousApiKey = Test-Path Env:OPENROUTER_API_KEY
$openRouterApiKey = $previousApiKey

if (-not $openRouterApiKey) {
    $envFile = Join-Path $context '.env'
    if (Test-Path -LiteralPath $envFile) {
        $keyLine = Get-Content -LiteralPath $envFile | Where-Object { $_ -match '^\s*OPENROUTER_API_KEY\s*=' } | Select-Object -Last 1
        if ($keyLine) {
            $keyValue = ($keyLine -replace '^\s*OPENROUTER_API_KEY\s*=', '').Trim()
            if ($keyValue.Length -ge 2 -and (($keyValue[0] -eq '"' -and $keyValue[-1] -eq '"') -or ($keyValue[0] -eq "'" -and $keyValue[-1] -eq "'"))) {
                $keyValue = $keyValue.Substring(1, $keyValue.Length - 2)
            }
            $openRouterApiKey = $keyValue
        }
    }
}

$dockerEnvArgs = @()
if ($openRouterApiKey) {
    $dockerEnvArgs = @('--env', 'OPENROUTER_API_KEY')
} else {
    Write-Warning 'AI chat is unavailable until OPENROUTER_API_KEY is configured.'
}

docker build --tag prelegal-local $context
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$dockerExitCode = 0
try {
    if ($openRouterApiKey) {
        $env:OPENROUTER_API_KEY = $openRouterApiKey
    }
    docker run --detach --name $containerName --publish '127.0.0.1:8000:8000' @dockerEnvArgs prelegal-local
    $dockerExitCode = $LASTEXITCODE
} finally {
    if ($hadPreviousApiKey) {
        $env:OPENROUTER_API_KEY = $previousApiKey
    } elseif (Test-Path Env:OPENROUTER_API_KEY) {
        Remove-Item Env:OPENROUTER_API_KEY
    }
    $previousApiKey = $null
    $openRouterApiKey = $null
    $keyLine = $null
    $keyValue = $null
}

if ($dockerExitCode -ne 0) { exit $dockerExitCode }
Write-Output 'Prelegal is available at http://localhost:8000'
