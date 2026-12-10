[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
Push-Location $repoRoot
try {
    [xml]$pom = Get-Content -LiteralPath 'pom.xml' -Raw
    $version = $pom.project.version
    if ($version -ne '1.0.0') {
        throw "This release-candidate script expects Maven version 1.0.0, found '$version'."
    }
    if ($env:GITHUB_REF_TYPE -eq 'tag' -and $env:GITHUB_REF_NAME -ne "v$version") {
        throw "Tag '$env:GITHUB_REF_NAME' does not match Maven version $version."
    }

    function Invoke-CheckedCommand {
        param([string]$Name, [string[]]$Arguments)
        & $Name @Arguments
        if ($LASTEXITCODE -ne 0) {
            throw "Command failed with exit code ${LASTEXITCODE}: $Name $($Arguments -join ' ')"
        }
    }

    Invoke-CheckedCommand 'node' @('--test', 'src/test/js/workflow.test.cjs', 'src/test/js/batch-workflow.test.cjs', 'src/test/js/app.test.cjs')
    Invoke-CheckedCommand 'node' @('--check', 'src/main/resources/static/app.js')
    Invoke-CheckedCommand 'node' @('--check', 'src/main/resources/static/workflow.js')
    Invoke-CheckedCommand 'node' @('--check', 'src/main/resources/static/batch-workflow.js')
    Invoke-CheckedCommand 'node' @('scripts/check-doc-links.cjs')

    $mavenRepo = if ($env:USERPROFILE) {
        Join-Path $env:USERPROFILE '.m2\repository'
    } else {
        Join-Path $HOME '.m2\repository'
    }
    Invoke-CheckedCommand 'mvn' @('-B', '-ntp', "-Dmaven.repo.local=$mavenRepo", 'clean', 'verify')

    $jarPath = Join-Path $repoRoot "target\sharesafe-$version.jar"
    if (-not (Test-Path -LiteralPath $jarPath -PathType Leaf)) {
        throw "Expected executable JAR not found: $jarPath"
    }

    Add-Type -AssemblyName System.IO.Compression
    Add-Type -AssemblyName System.IO.Compression.FileSystem

    $releaseRoot = Join-Path $repoRoot 'target\release-candidate'
    New-Item -ItemType Directory -Path $releaseRoot -Force | Out-Null
    $stageRoot = Join-Path $releaseRoot ('.stage-' + [Guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $stageRoot | Out-Null
    try {
        Copy-Item -LiteralPath $jarPath -Destination (Join-Path $stageRoot "ShareSafe-$version.jar")
        Copy-Item -LiteralPath 'scripts\run-sharesafe.cmd' -Destination (Join-Path $stageRoot 'run-sharesafe.cmd')
        Copy-Item -LiteralPath 'docs\release\INSTALL.txt' -Destination (Join-Path $stageRoot 'INSTALL.txt')
        Copy-Item -LiteralPath 'docs\release\LIMITATIONS.txt' -Destination (Join-Path $stageRoot 'LIMITATIONS.txt')
        Copy-Item -LiteralPath 'LICENSE' -Destination (Join-Path $stageRoot 'LICENSE.txt')
        Copy-Item -LiteralPath 'docs\release\THIRD-PARTY-NOTICES.txt' -Destination (Join-Path $stageRoot 'THIRD-PARTY-NOTICES.txt')

        $thirdPartyRoot = Join-Path $stageRoot 'THIRD-PARTY-LICENSES'
        New-Item -ItemType Directory -Path $thirdPartyRoot | Out-Null
        $archive = [System.IO.Compression.ZipFile]::OpenRead($jarPath)
        try {
            $libraries = @($archive.Entries | Where-Object {
                $_.FullName.StartsWith('BOOT-INF/lib/', [StringComparison]::Ordinal) -and $_.FullName.EndsWith('.jar', [StringComparison]::OrdinalIgnoreCase)
            })
            if ($libraries.Count -lt 1) { throw 'The executable archive contains no nested runtime libraries.' }

            $notices = Get-Content -LiteralPath 'docs\release\THIRD-PARTY-NOTICES.txt' -Raw
            foreach ($library in $libraries) {
                $libraryName = [System.IO.Path]::GetFileName($library.FullName)
                if ($libraryName -notmatch '^(?<artifact>.+)-(?<version>\d[^/]*)\.jar$') {
                    throw "Cannot parse runtime library name '$libraryName'."
                }
                $coordinate = "$($Matches.artifact):$($Matches.version)"
                if (-not $notices.Contains($coordinate, [StringComparison]::Ordinal)) {
                    throw "Runtime library $coordinate is missing from THIRD-PARTY-NOTICES.txt."
                }

                $libraryStream = $library.Open()
                $memory = [System.IO.MemoryStream]::new()
                try {
                    $libraryStream.CopyTo($memory)
                } finally {
                    $libraryStream.Dispose()
                }
                $memory.Position = 0
                $nestedArchive = [System.IO.Compression.ZipArchive]::new($memory, [System.IO.Compression.ZipArchiveMode]::Read, $true)
                try {
                    $legalEntries = @($nestedArchive.Entries | Where-Object {
                        $_.FullName -match '^META-INF/(LICENSE|NOTICE)(?:[._-][^/]+)?$'
                    })
                    if ($legalEntries.Count -gt 0) {
                        $libraryOutput = Join-Path $thirdPartyRoot ([System.IO.Path]::GetFileNameWithoutExtension($libraryName))
                        New-Item -ItemType Directory -Path $libraryOutput -Force | Out-Null
                        foreach ($legalEntry in $legalEntries) {
                            $destination = Join-Path $libraryOutput ([System.IO.Path]::GetFileName($legalEntry.FullName))
                            $input = $legalEntry.Open()
                            $output = [System.IO.File]::Create($destination)
                            try { $input.CopyTo($output) } finally { $input.Dispose(); $output.Dispose() }
                        }
                    }
                } finally {
                    $nestedArchive.Dispose()
                    $memory.Dispose()
                }
            }
        } finally {
            $archive.Dispose()
        }

        $apacheLicense = Get-ChildItem -LiteralPath $thirdPartyRoot -File -Recurse | Where-Object {
            (Get-Content -LiteralPath $_.FullName -Raw) -match 'Apache License'
        } | Select-Object -First 1
        if (-not $apacheLicense) { throw 'No embedded Apache License 2.0 text was found in runtime libraries.' }
        Copy-Item -LiteralPath $apacheLicense.FullName -Destination (Join-Path $thirdPartyRoot 'Apache-2.0.txt') -Force

        $logbackLicensePath = Join-Path $thirdPartyRoot 'logback-1.5.20\LOGBACK-LICENSE-1.5.20.txt'
        New-Item -ItemType Directory -Path (Split-Path -Parent $logbackLicensePath) -Force | Out-Null
        Copy-Item -LiteralPath 'docs\release\licenses\LOGBACK-LICENSE-1.5.20.txt' -Destination $logbackLicensePath
        Copy-Item -LiteralPath 'docs\release\licenses\EPL-1.0.html' -Destination (Join-Path (Split-Path -Parent $logbackLicensePath) 'EPL-1.0.html')
        Copy-Item -LiteralPath 'docs\release\licenses\LGPL-2.1.txt' -Destination (Join-Path (Split-Path -Parent $logbackLicensePath) 'LGPL-2.1.txt')

        $sourceOutput = Join-Path $stageRoot 'THIRD-PARTY-SOURCE'
        New-Item -ItemType Directory -Path $sourceOutput | Out-Null
        $sourceArchiveName = 'logback-v_1.5.20-source.zip'
        $sourceArchivePath = Join-Path $stageRoot $sourceArchiveName
        Invoke-WebRequest -Uri 'https://github.com/qos-ch/logback/archive/refs/tags/v_1.5.20.zip' -OutFile $sourceArchivePath
        $expectedSourceHash = '6da5c81ffc740e4c20116e18404d7ea1fcc345113205c563652099a2999d88ee'
        $actualSourceHash = (Get-FileHash -LiteralPath $sourceArchivePath -Algorithm SHA256).Hash.ToLowerInvariant()
        if ($actualSourceHash -ne $expectedSourceHash) {
            throw 'The downloaded Logback v_1.5.20 source archive did not match its pinned SHA-256.'
        }
        $sourceZip = [System.IO.Compression.ZipFile]::OpenRead($sourceArchivePath)
        try {
            $sourceNames = @($sourceZip.Entries | ForEach-Object { $_.FullName })
            foreach ($requiredSource in @('logback-v_1.5.20/LICENSE.txt', 'logback-v_1.5.20/pom.xml')) {
                if ($sourceNames -notcontains $requiredSource) { throw "Logback source archive is missing $requiredSource." }
            }
            if (-not ($sourceNames | Where-Object { $_ -match '^logback-v_1\.5\.20/logback-classic/src/main/' })) {
                throw 'Logback source archive contains no logback-classic source tree.'
            }
            if (-not ($sourceNames | Where-Object { $_ -match '^logback-v_1\.5\.20/logback-core/src/main/' })) {
                throw 'Logback source archive contains no logback-core source tree.'
            }
        } finally {
            $sourceZip.Dispose()
        }
        Move-Item -LiteralPath $sourceArchivePath -Destination (Join-Path $sourceOutput $sourceArchiveName)

        $zipPath = Join-Path $releaseRoot "ShareSafe-$version-windows.zip"
        $checksumPath = "$zipPath.sha256"
        if (Test-Path -LiteralPath $zipPath) { Remove-Item -LiteralPath $zipPath -Force }
        if (Test-Path -LiteralPath $checksumPath) { Remove-Item -LiteralPath $checksumPath -Force }
        [System.IO.Compression.ZipFile]::CreateFromDirectory($stageRoot, $zipPath, [System.IO.Compression.CompressionLevel]::Optimal, $false)

        $zip = [System.IO.Compression.ZipFile]::OpenRead($zipPath)
        try {
            $entryNames = @($zip.Entries | ForEach-Object { $_.FullName })
            foreach ($required in @("ShareSafe-$version.jar", 'run-sharesafe.cmd', 'INSTALL.txt', 'LIMITATIONS.txt', 'LICENSE.txt', 'THIRD-PARTY-NOTICES.txt')) {
                if ($entryNames -notcontains $required) { throw "Required distribution entry missing: $required" }
            }
            foreach ($requiredLicense in @('THIRD-PARTY-LICENSES/logback-1.5.20/LOGBACK-LICENSE-1.5.20.txt', 'THIRD-PARTY-LICENSES/logback-1.5.20/EPL-1.0.html', 'THIRD-PARTY-LICENSES/logback-1.5.20/LGPL-2.1.txt', 'THIRD-PARTY-SOURCE/logback-v_1.5.20-source.zip')) {
                if ($entryNames -notcontains $requiredLicense) { throw "Required Logback compliance material missing: $requiredLicense" }
            }
            if ($entryNames | Where-Object { $_ -match '(^|/)(src|test|target|\.git|verification-runs)(/|$)|\.(stdout|stderr)\.txt$' }) {
                throw 'The distribution contains a source, test, repository, or raw log path.'
            }
            if (-not ($entryNames | Where-Object { $_ -match '^THIRD-PARTY-LICENSES/.+/LICENSE' })) {
                throw 'The distribution contains no copied third-party license resources.'
            }
        } finally {
            $zip.Dispose()
        }

        $hash = (Get-FileHash -LiteralPath $zipPath -Algorithm SHA256).Hash.ToLowerInvariant()
        [System.IO.File]::WriteAllText($checksumPath, "$hash  $(Split-Path -Leaf $zipPath)`n", [System.Text.Encoding]::ASCII)
        $verifiedHash = (Get-FileHash -LiteralPath $zipPath -Algorithm SHA256).Hash.ToLowerInvariant()
        if ($hash -ne $verifiedHash) { throw 'Independent SHA-256 verification failed.' }

        Write-Output "Release candidate: $zipPath"
        Write-Output "SHA-256 sidecar: $checksumPath"
        Write-Output "SHA-256: $hash"
        Write-Output "Runtime libraries inventoried: $($libraries.Count)"
        Write-Output 'No release was published.'
    } finally {
        if (Test-Path -LiteralPath $stageRoot -PathType Container) {
            Remove-Item -LiteralPath $stageRoot -Recurse -Force
        }
    }
} finally {
    Pop-Location
}
