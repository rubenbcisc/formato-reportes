$port = 8080
$root = $PSScriptRoot

Add-Type -AssemblyName System.Net.HttpListener
Add-Type -AssemblyName System.Net.NetworkInformation

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://+:$port/")
$running = $true

try {
    $listener.Start()

    $ips = @(
        (Get-NetIPAddress -AddressFamily IPv4 -InterfaceAlias "*Wi-Fi*","*Ethernet*","*Local*" -ErrorAction SilentlyContinue | Where-Object { $_.IPAddress -notmatch "^127\.|^169\." }).IPAddress
        (Get-NetIPAddress -AddressFamily IPv4 -InterfaceAlias "*" -ErrorAction SilentlyContinue | Where-Object { $_.IPAddress -match "^\d+\.\d+\.\d+\.\d+$" -and $_.IPAddress -notmatch "^127\.|^169\." }).IPAddress
    )
    $ips = $ips | Select-Object -Unique

    Clear-Host
    Write-Host ""
    Write-Host "  ===========================================" -ForegroundColor Cyan
    Write-Host "    Reporte de Evaluacion ITCM" -ForegroundColor White
    Write-Host "    Servidor corriendo en Puerto $port" -ForegroundColor Green
    Write-Host "  ===========================================" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "  Abre en este PC:" -ForegroundColor Yellow
    Write-Host "    http://localhost:$port" -ForegroundColor White
    Write-Host ""
    Write-Host "  Abre en tu CELULAR (Android):" -ForegroundColor Yellow
    foreach ($ip in $ips) {
        Write-Host "    http://$ip`:$port" -ForegroundColor White
    }
    Write-Host ""
    Write-Host "  Instrucciones:" -ForegroundColor Cyan
    Write-Host "  1. Conecta el celular a la MISMA red WiFi que este PC" -ForegroundColor Gray
    Write-Host "  2. Abre Chrome en el celular y escribe la direccion de arriba" -ForegroundColor Gray
    Write-Host "  3. En Chrome: Menu > Agregar a pantalla de inicio (opcional)" -ForegroundColor Gray
    Write-Host ""
    Write-Host "  Presiona CTRL+C para detener el servidor" -ForegroundColor Red
    Write-Host ""

    Start-Process "http://localhost:$port"

    while ($running) {
        $task = $listener.GetContextAsync()
        while (-not $task.IsCompleted) {
            if ([Console]::KeyAvailable) {
                $key = [Console]::ReadKey($true)
                if ($key.Modifiers -eq [ConsoleModifiers]"Control" -and $key.Key -eq "C") {
                    $running = $false
                    break
                }
            }
            Start-Sleep -Milliseconds 100
        }
        if (-not $running) { break }

        $ctx = $task.Result
        try {
            $path = $ctx.Request.Url.LocalPath.TrimStart('/')
            if ($path -eq '') { $path = 'index.html' }

            $file = Join-Path $root $path
            if (Test-Path -LiteralPath $file -PathType Leaf) {
                $bytes = [System.IO.File]::ReadAllBytes($file)
                $ext = [System.IO.Path]::GetExtension($file).ToLower()
                $mime = @{
                    '.html' = 'text/html; charset=utf-8'
                    '.css'  = 'text/css'
                    '.js'   = 'application/javascript'
                    '.json' = 'application/json'
                    '.png'  = 'image/png'
                    '.svg'  = 'image/svg+xml'
                    '.ico'  = 'image/x-icon'
                    '.webp' = 'image/webp'
                }
                $ctx.Response.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { 'application/octet-stream' }
                $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
                $ctx.Response.StatusCode = 200
            } else {
                $ctx.Response.StatusCode = 404
                $data = [Text.Encoding]::UTF8.GetBytes("404 - No encontrado")
                $ctx.Response.OutputStream.Write($data, 0, $data.Length)
            }
        } catch {
            try { $ctx.Response.StatusCode = 500 } catch {}
        } finally {
            try { $ctx.Response.Close() } catch {}
        }
    }
} finally {
    if ($listener.IsListening) { $listener.Stop() }
    $listener.Close()
}
