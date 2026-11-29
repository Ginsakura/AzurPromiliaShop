<#
.SYNOPSIS
    启动集市利润台：构建数据文件 + 起本地服务。

.DESCRIPTION
    start.bat 的 PowerShell 版本，行为一致：
      1) 检查 PATH 里的 python
      2) 跑 build.py（CSV -> shop.db / shop-data.js）
      3) 跑 serve.py（http://127.0.0.1:8765/），出错或结束后停留，方便看日志

.PARAMETER Port
    监听端口，默认 8765。

.PARAMETER NoBrowser
    不自动打开浏览器。

.EXAMPLE
    .\start.ps1
    .\start.ps1 -Port 9000 -NoBrowser

.NOTES
    PowerShell 默认执行策略可能禁止运行脚本，遇到
    “无法加载文件 ... 因为在此系统上禁止运行脚本” 时，用下面任一方式：
        powershell -ExecutionPolicy Bypass -File .\start.ps1
    或先执行一次：Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
#>
[CmdletBinding()]
param(
    [int]$Port = 8765,
    [switch]$NoBrowser
)

$ErrorActionPreference = 'Stop'

# 控制台按 UTF-8 输出，避免中文乱码（等价于 start.bat 里的 chcp 65001）
try {
    $null = & "$env:SystemRoot\System32\chcp.com" 65001 2>$null
} catch { }
try {
    [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
    $OutputEncoding = [System.Text.Encoding]::UTF8
} catch { }
$env:PYTHONIOENCODING = 'utf-8'

function Pause-BeforeExit {
    # 只在交互式终端里停留，避免被其它脚本调用时卡住
    if ([Environment]::UserInteractive -and $Host.Name -ne 'ServerRemoteHost') {
        try { Read-Host '按回车退出' | Out-Null } catch { }
    }
}

$scriptDir = if ($PSScriptRoot) { $PSScriptRoot } else { Split-Path -Parent $MyInvocation.MyCommand.Definition }
Push-Location -LiteralPath $scriptDir
try {
    $python = Get-Command python -ErrorAction SilentlyContinue
    if (-not $python) {
        Write-Host '[ERROR] python not found in PATH.' -ForegroundColor Red
        Pause-BeforeExit
        exit 1
    }

    Write-Host '[1/2] building data files ...'
    & $python.Source (Join-Path $scriptDir 'build.py')
    if ($LASTEXITCODE -ne 0) {
        Write-Host '[ERROR] build failed, see messages above.' -ForegroundColor Red
        Pause-BeforeExit
        exit 1
    }

    Write-Host ''
    Write-Host "[2/2] starting local server at http://127.0.0.1:$Port/" -ForegroundColor Green

    $serveArgs = @((Join-Path $scriptDir 'serve.py'), '--port', "$Port")
    if ($NoBrowser) { $serveArgs += '--no-browser' }
    & $python.Source @serveArgs

    if ($LASTEXITCODE -and $LASTEXITCODE -ne 0) {
        Write-Host "[WARN] serve.py exited with code $LASTEXITCODE" -ForegroundColor Yellow
    }
}
finally {
    Pop-Location
}

Pause-BeforeExit
