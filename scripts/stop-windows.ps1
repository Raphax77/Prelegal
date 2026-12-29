$containerName = 'prelegal-app'
$running = docker ps --filter 'name=^/prelegal-app$' --filter 'status=running' --format '{{.Names}}'
$dockerExitCode = $LASTEXITCODE
if ($dockerExitCode -ne 0) {
    Write-Error 'Docker could not query running containers. Start Docker Desktop and try again.'
    exit $dockerExitCode
}

if (-not ($running -contains $containerName)) {
    Write-Output 'Prelegal is not running.'
    exit 0
}

docker stop $containerName
exit $LASTEXITCODE
