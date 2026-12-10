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
        $launcherPath = Join-Path $stageRoot 'run-sharesafe.cmd'
        $launcherText = [System.IO.File]::ReadAllText((Join-Path $repoRoot 'scripts\run-sharesafe.cmd'))
        $launcherText = [regex]::Replace($launcherText, "`r?`n", "`r`n")
        [System.IO.File]::WriteAllText($launcherPath, $launcherText, [System.Text.UTF8Encoding]::new($false))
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
        Copy-Item -LiteralPath 'docs\release\licenses\LOGBACK-EPL-1.0-DISTRIBUTION-NOTICE.txt' -Destination (Join-Path (Split-Path -Parent $logbackLicensePath) 'LOGBACK-EPL-1.0-DISTRIBUTION-NOTICE.txt')

        $jakartaSourceName = 'jakarta.annotation-api-2.1.1-sources.jar'
        $jakartaSourcePath = Join-Path $stageRoot $jakartaSourceName
        Invoke-WebRequest -Uri 'https://repo.maven.apache.org/maven2/jakarta/annotation/jakarta.annotation-api/2.1.1/jakarta.annotation-api-2.1.1-sources.jar' -OutFile $jakartaSourcePath
        $expectedJakartaSourceHash = '4b8abc5d33e33ad0cc53588532dafece90135cc83629429534af1c0900747094'
        $actualJakartaSourceHash = (Get-FileHash -LiteralPath $jakartaSourcePath -Algorithm SHA256).Hash.ToLowerInvariant()
        if ($actualJakartaSourceHash -ne $expectedJakartaSourceHash) {
            throw 'The Jakarta Annotations API 2.1.1 source JAR did not match its pinned SHA-256.'
        }
        $jakartaSourceZip = [System.IO.Compression.ZipFile]::OpenRead($jakartaSourcePath)
        try {
            $jakartaSourceNames = @($jakartaSourceZip.Entries | ForEach-Object { $_.FullName })
            foreach ($requiredSource in @('META-INF/maven/jakarta.annotation/jakarta.annotation-api/pom.properties', 'META-INF/LICENSE.md', 'META-INF/NOTICE.md', 'jakarta/annotation/Generated.java')) {
                if ($jakartaSourceNames -notcontains $requiredSource) { throw "Jakarta Annotations source archive is missing $requiredSource." }
            }
            $propertiesEntry = $jakartaSourceZip.GetEntry('META-INF/maven/jakarta.annotation/jakarta.annotation-api/pom.properties')
            $reader = [System.IO.StreamReader]::new($propertiesEntry.Open())
            try { $sourceProperties = $reader.ReadToEnd() } finally { $reader.Dispose() }
            if ($sourceProperties -notmatch '(?m)^version=2\.1\.1\s*$') { throw 'Jakarta Annotations source archive metadata is not version 2.1.1.' }
        } finally {
            $jakartaSourceZip.Dispose()
        }
        $jakartaSourceOutput = Join-Path $stageRoot 'THIRD-PARTY-SOURCE'
        New-Item -ItemType Directory -Path $jakartaSourceOutput -Force | Out-Null
        Move-Item -LiteralPath $jakartaSourcePath -Destination (Join-Path $jakartaSourceOutput $jakartaSourceName)
        Copy-Item -LiteralPath 'docs\release\licenses\GPL-2.0.txt' -Destination (Join-Path $thirdPartyRoot 'GPL-2.0.txt')
        Copy-Item -LiteralPath 'docs\release\licenses\Classpath-Exception-2.0.html' -Destination (Join-Path $thirdPartyRoot 'Classpath-Exception-2.0.html')

        $sourceOutput = Join-Path $stageRoot 'THIRD-PARTY-SOURCE'
        New-Item -ItemType Directory -Path $sourceOutput -Force | Out-Null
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
        # Create entries in ordinal path order with a fixed timestamp instead of
        # inheriting checkout times and platform-dependent directory enumeration.
        $zipStream = [System.IO.File]::Open($zipPath, [System.IO.FileMode]::CreateNew, [System.IO.FileAccess]::ReadWrite, [System.IO.FileShare]::None)
        $zipArchive = [System.IO.Compression.ZipArchive]::new($zipStream, [System.IO.Compression.ZipArchiveMode]::Create, $false)
        try {
            $orderedFiles = [System.Collections.Generic.SortedDictionary[string, System.IO.FileInfo]]::new([System.StringComparer]::Ordinal)
            foreach ($file in Get-ChildItem -LiteralPath $stageRoot -File -Recurse) {
                $relativePath = [System.IO.Path]::GetRelativePath($stageRoot, $file.FullName).Replace('\', '/')
                $orderedFiles.Add($relativePath, $file)
            }
            $fixedLocalTime = [DateTime]::new(2026, 1, 1, 0, 0, 0, [DateTimeKind]::Unspecified)
            $fixedLocalOffset = [TimeZoneInfo]::Local.GetUtcOffset($fixedLocalTime)
            $fixedZipTimestamp = [DateTimeOffset]::new($fixedLocalTime, $fixedLocalOffset)
            foreach ($relativePath in $orderedFiles.Keys) {
                $entry = $zipArchive.CreateEntry($relativePath, [System.IO.Compression.CompressionLevel]::Optimal)
                $entry.LastWriteTime = $fixedZipTimestamp
                $inputStream = [System.IO.File]::OpenRead($orderedFiles[$relativePath].FullName)
                $outputStream = $entry.Open()
                try { $inputStream.CopyTo($outputStream) } finally { $inputStream.Dispose(); $outputStream.Dispose() }
            }
        } finally {
            $zipArchive.Dispose()
            $zipStream.Dispose()
        }

        $zip = [System.IO.Compression.ZipFile]::OpenRead($zipPath)
        try {
            $entryNames = @($zip.Entries | ForEach-Object { $_.FullName })
            foreach ($required in @("ShareSafe-$version.jar", 'run-sharesafe.cmd', 'INSTALL.txt', 'LIMITATIONS.txt', 'LICENSE.txt', 'THIRD-PARTY-NOTICES.txt')) {
                if ($entryNames -notcontains $required) { throw "Required distribution entry missing: $required" }
            }
            foreach ($requiredLicense in @('THIRD-PARTY-LICENSES/logback-1.5.20/LOGBACK-LICENSE-1.5.20.txt', 'THIRD-PARTY-LICENSES/logback-1.5.20/EPL-1.0.html', 'THIRD-PARTY-LICENSES/logback-1.5.20/LGPL-2.1.txt', 'THIRD-PARTY-LICENSES/logback-1.5.20/LOGBACK-EPL-1.0-DISTRIBUTION-NOTICE.txt', 'THIRD-PARTY-LICENSES/jakarta.annotation-api-2.1.1/LICENSE.md', 'THIRD-PARTY-LICENSES/jakarta.annotation-api-2.1.1/NOTICE.md', 'THIRD-PARTY-LICENSES/GPL-2.0.txt', 'THIRD-PARTY-LICENSES/Classpath-Exception-2.0.html', 'THIRD-PARTY-SOURCE/logback-v_1.5.20-source.zip', 'THIRD-PARTY-SOURCE/jakarta.annotation-api-2.1.1-sources.jar')) {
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
        Write-Output "Jakarta Annotations 2.1.1 source SHA-256: $expectedJakartaSourceHash"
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
