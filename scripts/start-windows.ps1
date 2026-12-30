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
docker build --tag prelegal-local $context
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

docker run --detach --name $containerName --publish '127.0.0.1:8000:8000' prelegal-local
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Output 'Prelegal is available at http://localhost:8000'
