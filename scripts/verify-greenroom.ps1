<#
.SYNOPSIS
  Drive the real Greenroom app like a user and capture evidence.

.DESCRIPTION
  Starts Greenroom on localhost, checks the environment (Doctor), drives the landing
  page, the demo door, the week workspace, the calendar, the account page and the
  public review link with agent-browser, and writes screenshots plus
  verify-report.json into -OutDir.

  Evidence defaults to %TEMP%\greenroom-verify so a proof run does not dirty the
  repository. The server process this script started is killed by PID (with its
  process tree) in a finally block, the browser session is closed, and the port is
  checked again. Evidence is never deleted by cleanup.

.PARAMETER Mode
  dev  - run `next dev` on -Port (no build step)
  prod - run `next start` from .next (builds first unless -SkipBuild)

.PARAMETER Port
  Port for the app. Default 3100.

.PARAMETER Session
  agent-browser session name. Default gr-verify.

.PARAMETER OutDir
  Evidence directory. Defaults to %TEMP%\greenroom-verify.

.PARAMETER SkipBuild
  Prod only: use the existing .next build. The Doctor warns if the build is older
  than the newest source file.

.PARAMETER WithImpeccable
  Also run the shared UI gate (impeccable detect app components) and fail on a
  non-zero exit.

.PARAMETER DoctorOnly
  Run the read-only Doctor and write the report without launching anything.

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File scripts\verify-greenroom.ps1 -Mode prod -SkipBuild -OutDir "$env:TEMP\gr-verify-proof"

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File scripts\verify-greenroom.ps1 -Mode dev -Port 3101

.NOTES
  Keep this file pure ASCII (or UTF-8 with BOM). Windows PowerShell 5.1 reads a
  BOM-less file as ANSI, and one non-ASCII character can break parsing.
#>
[CmdletBinding()]
param(
  [ValidateSet('dev', 'prod')]
  [string]$Mode = 'prod',

  [int]$Port = 3100,

  [string]$Session = 'gr-verify',

  [string]$OutDir = (Join-Path $env:TEMP 'greenroom-verify'),

  [switch]$SkipBuild,

  [switch]$WithImpeccable,

  [switch]$DoctorOnly
)

$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
if (-not (Test-Path -LiteralPath (Join-Path $repo 'package.json'))) {
  throw "verify-greenroom.ps1 must live in <repo>\scripts. Could not find package.json at $repo."
}

if ([string]::IsNullOrWhiteSpace($OutDir)) { $OutDir = Join-Path $env:TEMP 'greenroom-verify' }
$OutDir = [IO.Path]::GetFullPath($OutDir)
$logsDir = Join-Path $OutDir 'logs'
$shotsDir = Join-Path $OutDir 'screens'
foreach ($dir in @($OutDir, $logsDir, $shotsDir)) {
  if (-not (Test-Path -LiteralPath $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
}

$base = "http://localhost:$Port"
$startedAt = Get-Date

$script:Session = $Session
$script:ServerPid = $null
$script:BrowserStarted = $false
$script:LastExit = 0
$script:LaunchSeconds = $null
$script:Failures = New-Object System.Collections.ArrayList
$script:Warnings = New-Object System.Collections.ArrayList
$script:Checks = New-Object System.Collections.ArrayList
$script:Doctor = [ordered]@{}
$script:BuildInfo = [ordered]@{}
$script:ReviewInfo = [ordered]@{}
$script:CleanupInfo = [ordered]@{}
$script:DemoDoorGetStatus = $null
$env:NEXT_TELEMETRY_DISABLED = '1'

# ---------------------------------------------------------------- output helpers

function Write-Section([string]$Text) {
  Write-Host ''
  Write-Host ("== " + $Text) -ForegroundColor Cyan
}

function Add-Pass([string]$Text) {
  Write-Host ("   ok  " + $Text) -ForegroundColor Green
}

function Add-Warning([string]$Text) {
  [void]$script:Warnings.Add($Text)
  Write-Host ("   WARN " + $Text) -ForegroundColor Yellow
}

function Add-Failure([string]$Text) {
  [void]$script:Failures.Add($Text)
  Write-Host ("   FAIL " + $Text) -ForegroundColor Red
}

# ---------------------------------------------------------------- process helpers

function Invoke-Native {
  param(
    [string]$FilePath,
    [string[]]$Arguments
  )
  $previous = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  $code = 0
  try {
    $raw = & $FilePath @Arguments 2>&1
    $code = $LASTEXITCODE
  } catch {
    $raw = @($_.Exception.Message)
    $code = -1
  } finally {
    $ErrorActionPreference = $previous
  }
  $text = ((@($raw) | ForEach-Object { "$_" }) -join "`n")
  return [pscustomobject]@{ Output = $text; ExitCode = $code }
}

function Test-PortFree {
  param([int]$LocalPort)
  try {
    $listeners = @(Get-NetTCPConnection -LocalPort $LocalPort -State Listen -ErrorAction Stop)
    return ($listeners.Count -eq 0)
  } catch {
    # The cmdlet is missing or the port cannot be inspected; let the launch decide.
    return $true
  }
}

function Get-PortOwner {
  param([int]$LocalPort)
  try {
    $listener = @(Get-NetTCPConnection -LocalPort $LocalPort -State Listen -ErrorAction Stop) | Select-Object -First 1
    if (-not $listener) { return '' }
    $proc = Get-Process -Id $listener.OwningProcess -ErrorAction SilentlyContinue
    if ($proc) { return ("{0} (PID {1})" -f $proc.ProcessName, $proc.Id) }
    return ("PID " + $listener.OwningProcess)
  } catch {
    return ''
  }
}

function Wait-Http200 {
  param([string]$Url, [int]$TimeoutSec)
  $deadline = (Get-Date).AddSeconds($TimeoutSec)
  while ((Get-Date) -lt $deadline) {
    if ($script:ServerPid) {
      if (-not (Get-Process -Id $script:ServerPid -ErrorAction SilentlyContinue)) { return $false }
    }
    try {
      $response = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 5
      if ($response.StatusCode -eq 200) { return $true }
    } catch {
      # Connection refused while the server boots is expected.
    }
    Start-Sleep -Milliseconds 500
  }
  return $false
}

function Get-CurlStatus {
  param([string]$Url)
  $result = Invoke-Native -FilePath 'curl.exe' -Arguments @('-s', '-o', 'NUL', '-w', '%{http_code}', '--max-time', '20', $Url)
  return $result.Output.Trim()
}

# ---------------------------------------------------------------- agent-browser helpers

# The first call that launches a browser is made through a detached cmd.exe on
# purpose: under Windows PowerShell 5.1, capturing the stdout of the launch makes
# PowerShell wait for the background daemon that inherits the pipe, and the run
# hangs forever. Once the daemon exists, captured calls return normally.

function AB {
  $previous = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  $code = 0
  try {
    $raw = & agent-browser --session $script:Session @args 2>&1
    $code = $LASTEXITCODE
  } catch {
    $raw = @($_.Exception.Message)
    $code = -1
  } finally {
    $ErrorActionPreference = $previous
  }
  $script:LastExit = $code
  return @($raw)
}

function AB-Text {
  $raw = AB @args
  return (((@($raw) | ForEach-Object { "$_" }) -join "`n").Trim())
}

function AB-Data {
  $label = ($args -join ' ')
  $raw = AB @args
  if ($script:LastExit -ne 0) {
    throw ("agent-browser {0} exited {1}: {2}" -f $label, $script:LastExit, (((@($raw) | ForEach-Object { "$_" }) -join ' ')))
  }
  $line = @($raw | ForEach-Object { "$_" } | Where-Object { $_.TrimStart().StartsWith('{') }) | Select-Object -Last 1
  if (-not $line) {
    throw ("agent-browser {0} returned no JSON: {1}" -f $label, (((@($raw) | ForEach-Object { "$_" }) -join ' ')))
  }
  $parsed = $line | ConvertFrom-Json
  if (-not $parsed.success) {
    throw ("agent-browser {0} failed: {1}" -f $label, $parsed.error)
  }
  return $parsed.data
}

# Evaluate JavaScript through base64. Passing a JS expression as a normal argument
# lets Windows PowerShell 5.1 strip the embedded double quotes, so a selector like
# form[action="/demo"] arrives as form[action=/demo] and querySelector throws.
function AB-Eval {
  param([string]$Script)
  $b64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($Script))
  return AB-Data eval --json -b $b64
}

function AB-Run {
  $label = ($args -join ' ')
  $raw = AB @args
  if ($script:LastExit -ne 0) {
    throw ("agent-browser {0} exited {1}: {2}" -f $label, $script:LastExit, (((@($raw) | ForEach-Object { "$_" }) -join ' ')))
  }
  return @($raw)
}

function Wait-Url {
  param([string]$Pattern, [int]$TimeoutSec = 20)
  $deadline = (Get-Date).AddSeconds($TimeoutSec)
  while ((Get-Date) -lt $deadline) {
    $current = AB-Text get url
    if ($script:LastExit -eq 0 -and $current -match $Pattern) { return $true }
    Start-Sleep -Milliseconds 500
  }
  return $false
}

function Wait-Text {
  param([string]$Needle, [int]$TimeoutSec = 20)
  $quoted = ConvertTo-Json -InputObject $Needle -Compress
  $expression = "document.body ? document.body.innerText.indexOf($quoted) >= 0 : false"
  $deadline = (Get-Date).AddSeconds($TimeoutSec)
  while ((Get-Date) -lt $deadline) {
    try {
      $data = AB-Eval $expression
      if ($data.result -eq $true) { return $true }
    } catch {
      # Body not ready yet.
    }
    Start-Sleep -Milliseconds 500
  }
  return $false
}

function Wait-Selector {
  param([string]$Selector, [int]$TimeoutSec = 20)
  $quoted = ConvertTo-Json -InputObject $Selector -Compress
  $expression = "!!document.querySelector($quoted)"
  $deadline = (Get-Date).AddSeconds($TimeoutSec)
  while ((Get-Date) -lt $deadline) {
    try {
      $data = AB-Eval $expression
      if ($data.result -eq $true) { return $true }
    } catch {
      # Body not ready yet.
    }
    Start-Sleep -Milliseconds 500
  }
  return $false
}

function Test-BodyText {
  param([string]$Needle)
  $quoted = ConvertTo-Json -InputObject $Needle -Compress
  $data = AB-Eval "document.body ? document.body.innerText.indexOf($quoted) >= 0 : false"
  return ($data.result -eq $true)
}

function Get-Cookies {
  $data = AB-Data cookies --json
  return @($data.cookies)
}

function Get-Metrics {
  $data = AB-Eval "JSON.stringify({scrollWidth:document.documentElement.scrollWidth,innerWidth:window.innerWidth,clientWidth:document.documentElement.clientWidth,bodyScrollWidth:document.body.scrollWidth})"
  $metrics = $data.result | ConvertFrom-Json
  return [pscustomobject]@{
    scrollWidth     = [int]$metrics.scrollWidth
    innerWidth      = [int]$metrics.innerWidth
    clientWidth     = [int]$metrics.clientWidth
    bodyScrollWidth = [int]$metrics.bodyScrollWidth
    ok              = ([int]$metrics.scrollWidth -le [int]$metrics.innerWidth)
  }
}

function Get-Theme {
  try {
    $data = AB-Eval "document.documentElement.getAttribute('data-theme') || ''"
    return ("$($data.result)")
  } catch {
    return ''
  }
}

# Click through an accessible name in the snapshot, then fall back to a DOM click.
# `agent-browser find ... click` is avoided on purpose: on this CLI an invalid or
# ambiguous selector can wait for a long time instead of failing fast.
function Get-RefForText {
  param([string]$Needle)
  $snapshot = AB-Text snapshot -i
  foreach ($line in ($snapshot -split "`n")) {
    if ($line -like "*$Needle*" -and $line -match 'ref=(e\d+)') { return $Matches[1] }
  }
  return $null
}

function Click-ByText {
  param([string]$Needle, [string]$JsFallback = '')
  $ref = Get-RefForText -Needle $Needle
  if ($ref) {
    $null = AB click ('@' + $ref)
    if ($script:LastExit -eq 0) { return $true }
  }
  if ($JsFallback) {
    try {
      $null = AB-Eval $JsFallback
      return $true
    } catch {
      return $false
    }
  }
  return $false
}

# ---------------------------------------------------------------- doctor

function Get-NewestSourceTime {
  $roots = @()
  foreach ($name in @('app', 'components', 'lib')) {
    $path = Join-Path $repo $name
    if (Test-Path -LiteralPath $path) { $roots += $path }
  }
  $files = @()
  if ($roots.Count -gt 0) {
    $files = @(Get-ChildItem -Path $roots -Recurse -File -ErrorAction SilentlyContinue)
  }
  foreach ($name in @('package.json', 'tsconfig.json', 'next.config.ts', 'next.config.js', 'next.config.mjs')) {
    $path = Join-Path $repo $name
    if (Test-Path -LiteralPath $path) { $files += @(Get-Item -LiteralPath $path) }
  }
  if ($files.Count -eq 0) { return $null }
  return ($files | Sort-Object LastWriteTime -Descending | Select-Object -First 1).LastWriteTime
}

function Invoke-Doctor {
  Write-Section 'Doctor'
  $script:Doctor = [ordered]@{
    node          = $null
    nextBinary    = $null
    agentBrowser  = $null
    sessionSecret = 'missing'
    port          = $Port
    portFree      = $null
    portOwner     = ''
    buildId       = $null
    buildStale    = $null
    impeccable    = $null
  }

  $nodeCommand = Get-Command node -ErrorAction SilentlyContinue
  if (-not $nodeCommand) {
    Add-Failure 'node is not on PATH'
  } else {
    $nodeVersion = ((Invoke-Native -FilePath 'node' -Arguments @('--version')).Output).Trim()
    $script:Doctor.node = $nodeVersion
    $major = 0
    if ($nodeVersion -match '^v?(\d+)') { $major = [int]$Matches[1] }
    if ($major -lt 20) {
      Add-Failure ("node {0} is too old; Next 16 needs Node 20.9 or newer" -f $nodeVersion)
    } else {
      Add-Pass ("node " + $nodeVersion)
    }
  }

  $nextBinary = Join-Path $repo 'node_modules\next\dist\bin\next'
  $script:Doctor.nextBinary = $nextBinary
  if (Test-Path -LiteralPath $nextBinary) {
    Add-Pass 'next binary is present'
  } else {
    Add-Failure ("next binary is missing at {0}; run npm install" -f $nextBinary)
  }

  $abCommand = Get-Command agent-browser -ErrorAction SilentlyContinue
  if (-not $abCommand) {
    Add-Failure 'agent-browser is not on PATH'
  } else {
    $abVersion = ((Invoke-Native -FilePath 'agent-browser' -Arguments @('--version')).Output).Trim()
    $script:Doctor.agentBrowser = $abVersion
    Add-Pass ("agent-browser " + $abVersion)
  }

  $envFile = Join-Path $repo '.env.local'
  $secretState = 'missing'
  if (Test-Path -LiteralPath $envFile) {
    $secretLine = @(Get-Content -LiteralPath $envFile | Where-Object { $_ -match '^\s*SESSION_SECRET\s*=' }) | Select-Object -First 1
    if ($secretLine) {
      $secretValue = ($secretLine -split '=', 2)[1]
      $secretValue = $secretValue.Trim().Trim('"').Trim("'")
      if ($secretValue.Length -gt 0) { $secretState = 'set' } else { $secretState = 'empty' }
    } else {
      $secretState = 'absent'
    }
  }
  $script:Doctor.sessionSecret = $secretState
  if ($secretState -eq 'set') {
    Add-Pass 'SESSION_SECRET is set in .env.local (value is never printed or reported)'
  } else {
    Add-Failure ("SESSION_SECRET is {0} in .env.local; lib/session.ts throws without it" -f $secretState)
  }

  $script:Doctor.portFree = Test-PortFree -LocalPort $Port
  if ($script:Doctor.portFree) {
    Add-Pass ("port {0} is free" -f $Port)
  } else {
    $script:Doctor.portOwner = Get-PortOwner -LocalPort $Port
    Add-Failure ("port {0} is already in use by {1}; stop it or pass -Port" -f $Port, $script:Doctor.portOwner)
  }

  $curlCommand = Get-Command curl.exe -ErrorAction SilentlyContinue
  if (-not $curlCommand) {
    Add-Warning 'curl.exe is not on PATH; HTTP status checks will be skipped where curl is required'
  }

  if ($Mode -eq 'prod') {
    $buildIdPath = Join-Path $repo '.next\BUILD_ID'
    if (Test-Path -LiteralPath $buildIdPath) {
      $script:Doctor.buildId = ((Get-Content -LiteralPath $buildIdPath -TotalCount 1) -as [string]).Trim()
    }
    if ($SkipBuild) {
      if (-not $script:Doctor.buildId) {
        Add-Failure '-SkipBuild was passed but .next\BUILD_ID is missing; run once without -SkipBuild'
      } else {
        Add-Pass ("using the existing production build " + $script:Doctor.buildId)
        $newest = Get-NewestSourceTime
        if ($newest) {
          $buildTime = (Get-Item -LiteralPath $buildIdPath).LastWriteTime
          $script:Doctor.buildStale = ($newest -gt $buildTime)
          if ($newest -gt $buildTime) {
            Add-Warning ("the .next build is older than source {0}; rerun without -SkipBuild for a truthful proof" -f $newest.ToString('s'))
          } else {
            Add-Pass (".next build is newer than the newest source file")
          }
        }
      }
    }
  }

  if ($WithImpeccable) {
    $gate = Join-Path $env:USERPROFILE '.agents\skills\impeccable\scripts\impeccable.cmd'
    $script:Doctor.impeccable = $gate
    if (Test-Path -LiteralPath $gate) {
      Add-Pass 'impeccable UI gate is present'
    } else {
      Add-Failure ("-WithImpeccable was passed but the gate is missing at {0}" -f $gate)
    }
  }

  if ($script:Failures.Count -gt 0) {
    Write-Host '   Doctor found blocking problems; the run will not launch the app.' -ForegroundColor Yellow
  }
}

# ---------------------------------------------------------------- build and launch

function Invoke-Build {
  Write-Section 'Build'
  $buildLog = Join-Path $logsDir 'build.log'
  $buildErr = Join-Path $logsDir 'build.err.log'
  $statusFile = Join-Path $logsDir 'build.status'
  if (Test-Path -LiteralPath $statusFile) { Remove-Item -LiteralPath $statusFile -Force }
  $script:BuildInfo = [ordered]@{
    skipped   = $false
    command   = 'npm run build'
    startedAt = (Get-Date).ToString('s')
    exitCode  = $null
    log       = $buildLog
  }

  # Start-Process does not populate ExitCode when both streams are redirected on
  # Windows PowerShell 5.1, so cmd writes the code to a file after the build. The
  # `if errorlevel` is evaluated at run time, not parse time.
  $buildCommand = 'npm run build & if errorlevel 1 (echo 1 > "' + $statusFile + '") else (echo 0 > "' + $statusFile + '")'
  $process = Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', $buildCommand `
    -WorkingDirectory $repo -RedirectStandardOutput $buildLog -RedirectStandardError $buildErr `
    -PassThru -WindowStyle Hidden
  if (-not $process.WaitForExit(600000)) {
    try { $process.Kill() } catch { }
    Add-Failure 'npm run build timed out after 10 minutes'
    return $false
  }

  $code = -1
  if (Test-Path -LiteralPath $statusFile) {
    $codeText = ((Get-Content -LiteralPath $statusFile -Raw) -as [string]).Trim()
    if ($codeText -match '^\d+$') { $code = [int]$codeText }
  }
  $script:BuildInfo.exitCode = $code
  foreach ($line in @(Get-Content -LiteralPath $buildLog -Tail 10 -ErrorAction SilentlyContinue)) {
    Write-Host ("   " + $line)
  }
  if ($code -ne 0) {
    Add-Failure ("npm run build failed (status {0}); full output in {1}" -f $code, $buildLog)
    return $false
  }
  $buildIdPath = Join-Path $repo '.next\BUILD_ID'
  if (-not (Test-Path -LiteralPath $buildIdPath)) {
    Add-Failure '.next\BUILD_ID is still missing after a successful build'
    return $false
  }
  $script:Doctor.buildId = ((Get-Content -LiteralPath $buildIdPath -TotalCount 1) -as [string]).Trim()
  Add-Pass ("build " + $script:Doctor.buildId)
  return $true
}

function Start-App {
  Write-Section 'Launch'
  if (-not (Test-PortFree -LocalPort $Port)) {
    Add-Failure ("port {0} became busy before launch ({1})" -f $Port, (Get-PortOwner -LocalPort $Port))
    return $false
  }

  $verb = 'start'
  if ($Mode -eq 'dev') { $verb = 'dev' }
  $serverOut = Join-Path $logsDir 'server.log'
  $serverErr = Join-Path $logsDir 'server.err.log'
  $nextArgs = @('node_modules\next\dist\bin\next', $verb, '-p', "$Port", '--hostname', '127.0.0.1')

  $stopwatch = [Diagnostics.Stopwatch]::StartNew()
  $process = Start-Process -FilePath 'node' -ArgumentList $nextArgs -WorkingDirectory $repo `
    -RedirectStandardOutput $serverOut -RedirectStandardError $serverErr -PassThru -WindowStyle Hidden
  $script:ServerPid = $process.Id
  Write-Host ("   node {0} on {1} (PID {2})" -f $verb, $base, $process.Id)

  $timeout = 180
  if ($Mode -eq 'dev') { $timeout = 300 }
  $ready = Wait-Http200 -Url ($base + '/') -TimeoutSec $timeout
  $stopwatch.Stop()
  $script:LaunchSeconds = [int]$stopwatch.Elapsed.TotalSeconds

  if (-not $ready) {
    Add-Failure ("the server never answered 200 at {0}/ within {1}s" -f $base, $timeout)
    Write-Host '   server stderr:' -ForegroundColor Yellow
    foreach ($line in @(Get-Content -LiteralPath $serverErr -Tail 20 -ErrorAction SilentlyContinue)) {
      Write-Host ("     " + $line)
    }
    return $false
  }

  Add-Pass ("HTTP 200 at {0}/ after {1}s" -f $base, $script:LaunchSeconds)
  return $true
}

function Start-Browser {
  Write-Section 'Browser'
  # From here on cleanup must close whatever this attempt may have started.
  $script:BrowserStarted = $true

  # Drop a session left behind by a crashed earlier run. Closing a missing session
  # is a no-op and does not launch a browser.
  $null = Invoke-Native -FilePath 'agent-browser' -Arguments @('--session', $script:Session, 'close')
  Start-Sleep -Milliseconds 400

  # Detached launch (see the note above AB): never capture this call's output.
  $launchCommand = "agent-browser --session $($script:Session) open about:blank"
  $launcher = Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', $launchCommand -WindowStyle Hidden -PassThru
  if (-not $launcher.WaitForExit(90000)) {
    Add-Failure 'the browser launcher did not exit within 90s'
    return $false
  }
  if ($launcher.ExitCode -ne 0) {
    Add-Failure ("the browser launcher exited {0}" -f $launcher.ExitCode)
    return $false
  }

  $deadline = (Get-Date).AddSeconds(60)
  $found = $false
  while ((Get-Date) -lt $deadline) {
    $list = Invoke-Native -FilePath 'agent-browser' -Arguments @('session', 'list')
    if ($list.Output -match [regex]::Escape($script:Session)) { $found = $true; break }
    Start-Sleep -Milliseconds 500
  }
  if (-not $found) {
    Add-Failure ("agent-browser never listed the session '{0}'" -f $script:Session)
    return $false
  }

  $url = AB-Text get url
  if ($script:LastExit -ne 0) {
    Add-Failure ("the browser session is not responsive: {0}" -f $url)
    return $false
  }
  AB-Run cookies clear | Out-Null
  Add-Pass ("browser session '{0}' is ready with a clean cookie jar" -f $script:Session)
  return $true
}

# ---------------------------------------------------------------- drive

function Probe-Route {
  param(
    [string]$Path,
    [string]$Name,
    [switch]$FullPage,
    [switch]$CheckOverflow,
    [switch]$CheckCookies,
    [string]$RequireText = '',
    [string[]]$RequireAnyText = @(),
    [string]$RequireSelector = '',
    [string[]]$AllowFailed = @()
  )

  Write-Host ("   probe {0}" -f $Path)
  $row = [ordered]@{
    name            = $Name
    path            = $Path
    finalUrl        = ''
    httpStatus      = $null
    consoleErrors   = 0
    consoleMessages = 0
    pageErrors      = 0
    failedRequests  = 0
    theme           = ''
    overflow        = $null
    sessionCookies  = $null
    screenshot      = ''
  }

  try {
    $null = AB console --clear
    $null = AB errors --clear
    $null = AB network requests --clear
    AB-Run open ($base + $Path) | Out-Null
    Start-Sleep -Milliseconds 2000

    if ($RequireText) {
      if (Wait-Text -Needle $RequireText -TimeoutSec 25) {
        Add-Pass ("{0}: showed '{1}'" -f $Path, $RequireText)
      } else {
        Add-Failure ("{0}: never showed '{1}'" -f $Path, $RequireText)
      }
    }
    if ($RequireAnyText.Count -gt 0) {
      $deadline = (Get-Date).AddSeconds(25)
      $matched = $null
      while ((Get-Date) -lt $deadline -and -not $matched) {
        foreach ($needle in $RequireAnyText) {
          try {
            if (Test-BodyText $needle) { $matched = $needle; break }
          } catch { }
        }
        if (-not $matched) { Start-Sleep -Milliseconds 500 }
      }
      if ($matched) {
        Add-Pass ("{0}: showed '{1}'" -f $Path, $matched)
      } else {
        Add-Failure ("{0}: showed none of: {1}" -f $Path, ($RequireAnyText -join ' | '))
      }
    }
    if ($RequireSelector) {
      if (Wait-Selector -Selector $RequireSelector -TimeoutSec 25) {
        Add-Pass ("{0}: found {1}" -f $Path, $RequireSelector)
      } else {
        Add-Failure ("{0}: never found {1}" -f $Path, $RequireSelector)
      }
    }
    Start-Sleep -Milliseconds 500

    $consoleData = AB-Data console --json
    $errorData = AB-Data errors --json
    $networkData = AB-Data network requests --json
    $messages = @($consoleData.messages)
    $pageErrors = @($errorData.errors)
    $requests = @($networkData.requests)

    $consoleErrors = @($messages | Where-Object { $_.type -eq 'error' })
    $failed = @($requests | Where-Object {
      if ($_.status -lt 400) { return $false }
      foreach ($pattern in $AllowFailed) {
        if ($_.url -like $pattern) { return $false }
      }
      return $true
    })
    $documents = @($requests | Where-Object { $_.resourceType -eq 'Document' })

    $row.httpStatus = if ($documents.Count -gt 0) { $documents[-1].status } else { $null }
    $row.finalUrl = AB-Text get url
    $row.consoleMessages = $messages.Count
    $row.consoleErrors = $consoleErrors.Count
    $row.pageErrors = $pageErrors.Count
    $row.failedRequests = $failed.Count
    $row.theme = Get-Theme

    if ($CheckOverflow) {
      $metrics = Get-Metrics
      $row.overflow = $metrics
      if ($metrics.ok) {
        Add-Pass ("{0}: no horizontal overflow (scrollWidth {1} <= innerWidth {2})" -f $Path, $metrics.scrollWidth, $metrics.innerWidth)
      } else {
        Add-Failure ("{0}: horizontal overflow (scrollWidth {1} > innerWidth {2})" -f $Path, $metrics.scrollWidth, $metrics.innerWidth)
      }
    }

    if ($CheckCookies) {
      $cookies = @(Get-Cookies)
      $sessionCookies = @($cookies | Where-Object { $_.name -eq 'gr_session' })
      $row.sessionCookies = $sessionCookies.Count
      if ($sessionCookies.Count -gt 0) {
        Add-Failure ("{0}: a plain page load wrote gr_session (D2 regression: the demo door must stay POST-only)" -f $Path)
      } else {
        Add-Pass ("{0}: no gr_session cookie after a fresh load" -f $Path)
      }
    }

    $shot = Join-Path $shotsDir ($Name + '.png')
    AB-Run screenshot $shot | Out-Null
    if ($FullPage) {
      $fullShot = $shot -replace '\.png$', '-full.png'
      AB-Run screenshot $fullShot '--full' | Out-Null
    }
    $row.screenshot = $shot

    if ($consoleErrors.Count -gt 0) {
      Add-Failure ("{0}: {1} console error(s): {2}" -f $Path, $consoleErrors.Count, (($consoleErrors | ForEach-Object { $_.text }) -join ' | '))
    } else {
      Add-Pass ("{0}: 0 console errors" -f $Path)
    }
    if ($pageErrors.Count -gt 0) {
      Add-Failure ("{0}: {1} page error(s): {2}" -f $Path, $pageErrors.Count, (($pageErrors | ForEach-Object { $_.text }) -join ' | '))
    } else {
      Add-Pass ("{0}: 0 page errors" -f $Path)
    }
    if ($failed.Count -gt 0) {
      $detail = ($failed | ForEach-Object { "{0} {1} {2}" -f $_.method, $_.status, $_.url }) -join ' | '
      Add-Failure ("{0}: {1} failed request(s): {2}" -f $Path, $failed.Count, $detail)
    } else {
      Add-Pass ("{0}: no failed requests" -f $Path)
    }
  } catch {
    Add-Failure ("{0}: probe aborted: {1}" -f $Path, $_.Exception.Message)
  }

  $result = [pscustomobject]$row
  [void]$script:Checks.Add($result)
  return $result
}

function Enter-Demo {
  Write-Section 'Demo entry'

  $demoDoor = Get-CurlStatus ($base + '/demo')
  $script:DemoDoorGetStatus = $demoDoor
  if ($demoDoor -eq '405') {
    Add-Pass 'GET /demo answers 405: the door is POST-only'
  } elseif ($demoDoor -eq '307' -or $demoDoor -eq '302') {
    Add-Warning ("GET /demo still answers {0} and writes a session (pre-D2-fix path)" -f $demoDoor)
  } else {
    Add-Warning ("GET /demo answered {0} (405 means POST-only)" -f $demoDoor)
  }

  AB-Run set viewport 1440 900 | Out-Null
  AB-Run open ($base + '/') | Out-Null
  Start-Sleep -Milliseconds 1000

  $entered = $false
  $demoJs = 'document.querySelector(''form[action="/demo"] button'').click()'
  if (Click-ByText -Needle 'button "Try the live demo"' -JsFallback $demoJs) {
    Add-Pass 'clicked the POST /demo form button on / (hero)'
    $entered = $true
  } elseif (Click-ByText -Needle 'button "Demo"' -JsFallback $demoJs) {
    Add-Pass 'clicked the POST /demo form button on / (nav)'
    $entered = $true
  } else {
    Add-Warning 'no POST /demo submit button was found on /'
  }

  if (-not $entered) {
    if ($demoDoor -eq '307' -or $demoDoor -eq '302') {
      Add-Warning 'falling back to the legacy GET /demo door (pre-D2-fix shape)'
      try {
        AB-Run open ($base + '/demo') | Out-Null
        $entered = $true
      } catch {
        Add-Failure ("the legacy GET /demo fallback failed: {0}" -f $_.Exception.Message)
        return
      }
    } else {
      Add-Failure ("no POST /demo form was found and GET /demo answers {0}; the demo could not be entered" -f $demoDoor)
      return
    }
  }

  if (Wait-Url -Pattern '/who(\?|$)' -TimeoutSec 25) {
    Add-Pass 'the demo door landed on /who'
  } else {
    Add-Failure 'the demo door did not land on /who'
    return
  }

  $who = Probe-Route -Path '/who' -Name '03-who-demo' -RequireText 'Who is this account for?'
  try {
    if (Test-BodyText 'Sample data') {
      Add-Pass '/who shows the Sample data badge: the demo session is live'
    } else {
      Add-Failure '/who does not show the Sample data badge: the demo session was not set'
    }
  } catch {
    Add-Failure ("could not read /who: {0}" -f $_.Exception.Message)
  }

  # Choose the client persona. The card is a submit button inside a POST form to
  # /api/begin, not a link.
  $clientJs = 'Array.from(document.querySelectorAll(''form[action="/api/begin"] button'')).filter(function(b){return b.innerText.indexOf("A client") >= 0})[0].click()'
  if (-not (Click-ByText -Needle 'button "A client' -JsFallback $clientJs)) {
    Add-Failure 'could not choose A client on /who'
  }

  if (Wait-Url -Pattern '/reading(\?|$)' -TimeoutSec 30) {
    Add-Pass 'choosing A client landed on /reading'
  } else {
    Add-Failure 'choosing A client did not land on /reading'
  }
}

function Invoke-Drive {
  Write-Section 'Drive'

  # Landing, desktop. Fresh cookie jar was cleared when the browser started.
  AB-Run set viewport 1440 900 | Out-Null
  $null = Probe-Route -Path '/' -Name '01-landing-desktop' -FullPage -CheckOverflow -CheckCookies -RequireText 'Get client approval before Buffer.'

  # Landing, mobile.
  AB-Run set viewport 390 844 | Out-Null
  $null = Probe-Route -Path '/' -Name '02-landing-mobile' -CheckOverflow -CheckCookies -RequireText 'Get client approval before Buffer.'
  AB-Run set viewport 1440 900 | Out-Null

  Enter-Demo

  $null = Probe-Route -Path '/reading' -Name '04-reading' -RequireText 'Next: your voice'

  # Week: the first-run tour is expected on a fresh browser profile.
  $weekTour = Probe-Route -Path '/week' -Name '05-week-tour' -RequireText 'STEP 1 OF'
  if ($weekTour) {
    try {
      if (Test-BodyText 'A client account') {
        Add-Pass 'the week tour opened on the client step 1'
      } else {
        Add-Warning 'the week tour did not show the client step title "A client account"'
      }
    } catch { }
  }

  $skipJs = 'Array.from(document.querySelectorAll(''button'')).filter(function(b){return b.innerText.trim() === "Skip"})[0].click()'
  $skipped = Click-ByText -Needle 'button "Skip"' -JsFallback $skipJs
  if (-not $skipped) {
    Add-Failure 'the tour Skip button was not clickable'
  } else {
    Start-Sleep -Milliseconds 800
    try {
      $dialog = AB-Eval '!!document.querySelector(''[role="dialog"]'')'
      if ($dialog.result -eq $true) {
        Add-Failure 'the tour dialog is still open after Skip'
      } else {
        Add-Pass 'the tour was dismissed'
      }
      $tourKey = AB-Eval "localStorage.getItem('gr-tour-v1-client')"
      if ("$($tourKey.result)" -eq '1') {
        Add-Pass 'the dismissed tour is remembered for this account type'
      } else {
        Add-Warning 'the dismissed tour key gr-tour-v1-client was not written'
      }
    } catch {
      Add-Failure ("could not verify tour dismissal: {0}" -f $_.Exception.Message)
    }
  }

  $weekStage = Probe-Route -Path '/week' -Name '06-week-stage' -RequireText 'Share with client'
  try {
    # The rail is collapsed to a dock at this width, so the visible proof of the
    # demo client is the week header brand plus the client-only share gate.
    $brand = Test-BodyText 'Meridian Travel'
    if ($brand) {
      Add-Pass 'the week still shows the Meridian Travel demo account'
    } else {
      Add-Failure 'the week lost the Meridian Travel demo account (D2: the demo door must merge the session, not replace it)'
    }
  } catch {
    Add-Failure ("could not read the week account marker: {0}" -f $_.Exception.Message)
  }

  # Paper theme.
  $null = AB-Eval "localStorage.setItem('gr-theme','paper'); 'ok'"
  $weekPaper = Probe-Route -Path '/week' -Name '07-week-paper' -RequireText 'Share with client'
  if ($weekPaper) {
    if ($weekPaper.theme -eq 'paper') {
      Add-Pass 'the week rendered in the paper theme'
    } else {
      Add-Failure ("the week paper probe rendered theme '{0}'" -f $weekPaper.theme)
    }
  }
  $null = AB-Eval "localStorage.setItem('gr-theme','stage'); 'ok'"

  $null = Probe-Route -Path '/calendar' -Name '08-calendar' -RequireSelector 'button[aria-label="Previous month"]'
  $null = Probe-Route -Path '/profile' -Name '09-profile' -RequireText 'Managed account'

  $settings = Probe-Route -Path '/settings' -Name '10-settings-redirect'
  if ($settings -and $settings.finalUrl -match '/profile(\?|$)') {
    Add-Pass '/settings redirected to /profile'
  } else {
    Add-Failure '/settings did not land on /profile'
  }

  # The demo review link. D1 used to answer 404 because GET resolved the store before
  # the demo branch; the fix moved the demo branch first. The page and the API must
  # agree: 200 with the review month, or the run fails with a D1 regression.
  Write-Section 'Review link'
  $apiStatus = Get-CurlStatus ($base + '/api/review/demo')
  $lightStatus = Get-CurlStatus ($base + '/api/review/demo?light=1')
  $invalidStatus = Get-CurlStatus ($base + '/api/review/not-a-real-token')
  $expectedTexts = @('This link did not open')
  if ($apiStatus -eq '200') { $expectedTexts = @('Shared schedule') }

  $review = Probe-Route -Path '/r/demo' -Name '11-review-demo' -RequireAnyText $expectedTexts -AllowFailed @('*api/review/demo*')

  $uiState = 'unknown'
  try {
    if (Test-BodyText 'This link did not open') {
      $uiState = 'error'
    } elseif (Test-BodyText 'Shared schedule') {
      $uiState = 'review'
    }
  } catch { }

  $script:ReviewInfo = [ordered]@{
    apiStatus          = $apiStatus
    lightStatus        = $lightStatus
    invalidTokenStatus = $invalidStatus
    pageStatus         = if ($review) { $review.httpStatus } else { $null }
    uiState            = $uiState
    expectedText       = ($expectedTexts -join ' | ')
  }

  if ($apiStatus -eq '200') {
    Add-Pass 'GET /api/review/demo answered 200'
    if ($lightStatus -ne '200') {
      Add-Failure ("GET /api/review/demo?light=1 answered {0} while the full payload answered 200" -f $lightStatus)
    }
    if ($uiState -ne 'review') {
      Add-Failure ("/r/demo answered 200 at the API but the page rendered '{0}'" -f $uiState)
    }
  } elseif ($apiStatus -eq '404') {
    Add-Failure 'D1 regression: GET /api/review/demo answered 404, so /r/demo shows "This link did not open"'
  } else {
    Add-Failure ("GET /api/review/demo answered {0} (expected 200)" -f $apiStatus)
  }

  if ($invalidStatus -eq '404') {
    Add-Pass 'GET /api/review/not-a-real-token answers 404'
  } else {
    Add-Failure ("GET /api/review/not-a-real-token answered {0} (expected 404)" -f $invalidStatus)
  }
}

# ---------------------------------------------------------------- UI gate

function Invoke-Impeccable {
  if (-not $WithImpeccable) { return }
  Write-Section 'Impeccable UI gate'
  $gate = Join-Path $env:USERPROFILE '.agents\skills\impeccable\scripts\impeccable.cmd'
  $gateLog = Join-Path $logsDir 'impeccable.log'
  if (-not (Test-Path -LiteralPath $gate)) {
    Add-Failure ("the UI gate is missing at {0}" -f $gate)
    return
  }
  $statusFile = Join-Path $logsDir 'impeccable.status'
  if (Test-Path -LiteralPath $statusFile) { Remove-Item -LiteralPath $statusFile -Force }
  $command = 'call "' + $gate + '" detect app components & if errorlevel 1 (echo 1 > "' + $statusFile + '") else (echo 0 > "' + $statusFile + '")'
  $process = Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', $command -WorkingDirectory $repo `
    -RedirectStandardOutput $gateLog -RedirectStandardError (Join-Path $logsDir 'impeccable.err.log') `
    -PassThru -WindowStyle Hidden
  if (-not $process.WaitForExit(300000)) {
    try { $process.Kill() } catch { }
    Add-Failure 'the impeccable gate timed out after 5 minutes'
    return
  }
  $gateExit = -1
  if (Test-Path -LiteralPath $statusFile) {
    $gateText = ((Get-Content -LiteralPath $statusFile -Raw) -as [string]).Trim()
    if ($gateText -match '^\d+$') { $gateExit = [int]$gateText }
  }
  foreach ($line in @(Get-Content -LiteralPath $gateLog -Tail 15 -ErrorAction SilentlyContinue)) {
    Write-Host ("   " + $line)
  }
  if ($gateExit -eq 0) {
    Add-Pass 'impeccable detect exited 0'
  } else {
    Add-Failure ("impeccable detect failed (status {0}); full output in {1}" -f $gateExit, $gateLog)
  }
}

# ---------------------------------------------------------------- cleanup and report

function Invoke-Cleanup {
  Write-Section 'Cleanup'
  $script:CleanupInfo = [ordered]@{
    serverPid     = $script:ServerPid
    serverKilled  = $null
    portFree      = $null
    browserClosed = $null
    sessionGone   = $null
  }

  if ($script:ServerPid) {
    $process = Get-Process -Id $script:ServerPid -ErrorAction SilentlyContinue
    if ($process) {
      # /T is load-bearing: Turbopack workers survive a plain kill and keep the port.
      $kill = Invoke-Native -FilePath 'taskkill' -Arguments @('/PID', "$($script:ServerPid)", '/T', '/F')
      $script:CleanupInfo.serverKilled = ($kill.ExitCode -eq 0)
      Write-Host ("   taskkill /PID {0} /T /F -> exit {1}" -f $script:ServerPid, $kill.ExitCode)
    } else {
      $script:CleanupInfo.serverKilled = 'already exited'
      Write-Host ("   server PID {0} had already exited" -f $script:ServerPid)
    }
  } else {
    $script:CleanupInfo.serverKilled = 'not started'
  }

  $free = $false
  for ($attempt = 0; $attempt -lt 40; $attempt++) {
    if (Test-PortFree -LocalPort $Port) { $free = $true; break }
    Start-Sleep -Milliseconds 500
  }
  $script:CleanupInfo.portFree = $free
  if ($free) {
    Add-Pass ("port {0} is free" -f $Port)
  } else {
    Add-Failure ("port {0} is still listening after cleanup ({1})" -f $Port, (Get-PortOwner -LocalPort $Port))
  }

  if ($script:BrowserStarted) {
    $null = AB close
    $script:CleanupInfo.browserClosed = ($script:LastExit -eq 0)
    $script:BrowserStarted = $false
    $gone = $false
    # Closing is asynchronous: the daemon can still be listed for several seconds
    # after a successful close, especially while other agents are driving Chrome.
    # Poll for 30s and ask once more halfway through if the name is still there.
    for ($attempt = 0; $attempt -lt 60; $attempt++) {
      $list = Invoke-Native -FilePath 'agent-browser' -Arguments @('session', 'list')
      if ($list.Output -notmatch [regex]::Escape($script:Session)) { $gone = $true; break }
      if ($attempt -eq 20) {
        $null = Invoke-Native -FilePath 'agent-browser' -Arguments @('--session', $script:Session, 'close')
      }
      Start-Sleep -Milliseconds 500
    }
    $script:CleanupInfo.sessionGone = $gone
    if ($gone) {
      Add-Pass ("browser session '{0}' is gone" -f $script:Session)
    } else {
      Add-Failure ("browser session '{0}' is still listed after close" -f $script:Session)
    }
  } else {
    $script:CleanupInfo.browserClosed = 'not started'
    $script:CleanupInfo.sessionGone = 'not started'
  }

  # Evidence is checked after teardown on purpose: cleanup must not eat the proof.
  $missing = @()
  foreach ($check in $script:Checks) {
    if ($check.screenshot -and -not (Test-Path -LiteralPath $check.screenshot)) { $missing += $check.screenshot }
  }
  if ($missing.Count -gt 0) {
    Add-Failure ("evidence did not survive cleanup: " + ($missing -join ', '))
  } else {
    Add-Pass ("{0} screenshot(s) survived cleanup in {1}" -f $script:Checks.Count, $shotsDir)
  }
}

function Write-Report {
  $result = 'PASS'
  if ($script:Failures.Count -gt 0) { $result = 'FAIL' }

  $report = [ordered]@{
    tool         = 'verify-greenroom.ps1'
    result       = $result
    startedAt    = $startedAt.ToString('s')
    finishedAt   = (Get-Date).ToString('s')
    durationSec  = [math]::Round(((Get-Date) - $startedAt).TotalSeconds, 1)
    repo         = $repo
    mode         = $Mode
    port         = $Port
    baseUrl      = $base
    session      = $script:Session
    outDir       = $OutDir
    launchSec    = $script:LaunchSeconds
    demoDoorGet  = $script:DemoDoorGetStatus
    doctor       = $script:Doctor
    build        = $script:BuildInfo
    review       = $script:ReviewInfo
    checks       = @($script:Checks)
    failures     = @($script:Failures)
    warnings     = @($script:Warnings)
    cleanup      = $script:CleanupInfo
    evidence     = [ordered]@{
      screenshots = $shotsDir
      logs        = $logsDir
      report      = (Join-Path $OutDir 'verify-report.json')
    }
  }

  $jsonPath = Join-Path $OutDir 'verify-report.json'
  $json = $report | ConvertTo-Json -Depth 10
  $utf8 = New-Object System.Text.UTF8Encoding($false)
  [IO.File]::WriteAllText($jsonPath, $json, $utf8)

  $lines = New-Object System.Collections.ArrayList
  [void]$lines.Add(("Greenroom verification: {0}" -f $result))
  [void]$lines.Add(("mode={0} port={1} base={2} session={3}" -f $Mode, $Port, $base, $script:Session))
  [void]$lines.Add(("evidence={0}" -f $OutDir))
  [void]$lines.Add('')
  [void]$lines.Add('Checks:')
  foreach ($check in $script:Checks) {
    [void]$lines.Add(("  {0,-22} {1,-12} status={2} consoleErrors={3} pageErrors={4} failed={5} theme={6}" -f $check.name, $check.path, $check.httpStatus, $check.consoleErrors, $check.pageErrors, $check.failedRequests, $check.theme))
  }
  if ($script:Warnings.Count -gt 0) {
    [void]$lines.Add('')
    [void]$lines.Add('Warnings:')
    foreach ($warning in $script:Warnings) { [void]$lines.Add(("  WARN " + $warning)) }
  }
  if ($script:Failures.Count -gt 0) {
    [void]$lines.Add('')
    [void]$lines.Add('Failures:')
    foreach ($failure in $script:Failures) { [void]$lines.Add(("  FAIL " + $failure)) }
  }
  [IO.File]::WriteAllText((Join-Path $OutDir 'verify-summary.txt'), (($lines | ForEach-Object { "$_" }) -join "`r`n"), $utf8)

  Write-Host ''
  Write-Host ("Evidence: {0}" -f $OutDir)
  Write-Host ("Report:   {0}" -f $jsonPath)
  if ($result -eq 'PASS') {
    Write-Host 'PASS' -ForegroundColor Green
  } else {
    Write-Host 'FAIL' -ForegroundColor Red
    foreach ($failure in $script:Failures) { Write-Host ("  - " + $failure) -ForegroundColor Red }
  }
}

# ---------------------------------------------------------------- main

Write-Host ("Greenroom verification - mode={0} port={1} session={2}" -f $Mode, $Port, $script:Session)
Write-Host ("Evidence directory: {0}" -f $OutDir)

try {
  Invoke-Doctor

  if ($DoctorOnly) {
    Write-Host ''
    Write-Host 'Doctor-only run: nothing was launched.' -ForegroundColor Cyan
  } else {
    $canRun = ($script:Failures.Count -eq 0)

    if ($canRun) {
      if ($Mode -eq 'prod' -and -not $SkipBuild) {
        $canRun = Invoke-Build
      } else {
        $script:BuildInfo = [ordered]@{
          skipped = $true
          reason  = if ($Mode -eq 'dev') { 'dev mode compiles on demand' } else { '-SkipBuild' }
          buildId = $script:Doctor.buildId
        }
      }
    }

    if ($canRun) { $canRun = Start-App }
    if ($canRun) { $canRun = Start-Browser }
    if ($canRun) {
      try {
        Invoke-Drive
      } catch {
        Add-Failure ("drive aborted: {0}" -f $_.Exception.Message)
      }
    }

    Invoke-Impeccable
  }
} catch {
  Add-Failure ("run aborted: {0}" -f $_.Exception.Message)
} finally {
  if ($DoctorOnly) {
    $script:CleanupInfo = [ordered]@{ skipped = 'doctor-only run' }
  } else {
    Invoke-Cleanup
  }
  Write-Report
}

if ($script:Failures.Count -gt 0) { exit 1 }
exit 0
