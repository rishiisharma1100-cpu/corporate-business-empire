# Build Rishi Corporate APK (debug-signed, installable on any Android phone).
# Requires: JDK (javac/jar/keytool) + Android SDK build-tools 35 + platform android-35.

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$sdk = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { "$env:LOCALAPPDATA\Android\Sdk" }
$bt = Join-Path $sdk 'build-tools\35.0.0'
$platform = Join-Path $sdk 'platforms\android-35\android.jar'
if (-not (Test-Path $platform)) { throw "Android SDK not found at $sdk" }
if (-not $env:JAVA_HOME) {
  $java = (Get-Command java).Source
  $env:JAVA_HOME = Split-Path (Split-Path $java -Parent) -Parent
}

# Always bundle the newest single-file build.
Copy-Item (Join-Path $root '..\Rishi-Corporate.html') (Join-Path $root 'assets\Rishi-Corporate.html') -Force

$build = Join-Path $root 'build'
if (Test-Path $build) { Remove-Item $build -Recurse -Force }
New-Item -ItemType Directory -Force -Path (Join-Path $build 'compiled'), (Join-Path $build 'gen'), (Join-Path $build 'classes'), (Join-Path $build 'dex') | Out-Null

Write-Host '1/7 Compiling resources...'
& (Join-Path $bt 'aapt2.exe') compile -o (Join-Path $build 'compiled') --dir (Join-Path $root 'res')
if ($LASTEXITCODE -ne 0) { throw 'aapt2 compile failed' }

Write-Host '2/7 Linking resources + assets...'
$flats = @(Get-ChildItem (Join-Path $build 'compiled') -Filter *.flat | ForEach-Object { $_.FullName })
& (Join-Path $bt 'aapt2.exe') link -o (Join-Path $build 'unsigned.apk') -I $platform --manifest (Join-Path $root 'AndroidManifest.xml') --java (Join-Path $build 'gen') -A (Join-Path $root 'assets') --auto-add-overlay @flats
if ($LASTEXITCODE -ne 0) { throw 'aapt2 link failed' }

Write-Host '3/7 Compiling Java...'
$srcFiles = @((Join-Path $root 'src\com\rishisharma\rishicorporate\MainActivity.java')) +
  @(Get-ChildItem (Join-Path $build 'gen') -Recurse -Filter *.java | ForEach-Object { $_.FullName })
& javac --release 8 -classpath $platform -d (Join-Path $build 'classes') @srcFiles
if ($LASTEXITCODE -ne 0) { throw 'javac failed' }

Write-Host '4/7 Dexing...'
$classFiles = @(Get-ChildItem (Join-Path $build 'classes') -Recurse -Filter *.class | ForEach-Object { $_.FullName })
& (Join-Path $bt 'd8.bat') --lib $platform --min-api 24 --output (Join-Path $build 'dex') @classFiles
if ($LASTEXITCODE -ne 0) { throw 'd8 failed' }

Write-Host '5/7 Packing classes.dex...'
Push-Location (Join-Path $build 'dex')
try { & jar uf (Join-Path $build 'unsigned.apk') classes.dex } finally { Pop-Location }

Write-Host '6/7 Aligning...'
& (Join-Path $bt 'zipalign.exe') -f -p 4 (Join-Path $build 'unsigned.apk') (Join-Path $build 'aligned.apk')
if ($LASTEXITCODE -ne 0) { throw 'zipalign failed' }

Write-Host '7/7 Signing...'
$ks = Join-Path $root 'debug.keystore'
if (-not (Test-Path $ks)) {
  & keytool -genkeypair -keystore $ks -storepass android -keypass android -alias androiddebugkey -dname 'CN=Android Debug,O=Android,C=US' -keyalg RSA -keysize 2048 -validity 10000
}
$outApk = Join-Path $root 'Rishi-Corporate.apk'
if (Test-Path $outApk) { Remove-Item $outApk -Force }
& (Join-Path $bt 'apksigner.bat') sign --ks $ks --ks-pass pass:android --key-pass pass:android --ks-key-alias androiddebugkey --out $outApk (Join-Path $build 'aligned.apk')
if ($LASTEXITCODE -ne 0) { throw 'apksigner failed' }
& (Join-Path $bt 'apksigner.bat') verify $outApk
if ($LASTEXITCODE -ne 0) { throw 'APK verify failed' }

$mb = [math]::Round((Get-Item $outApk).Length / 1MB, 2)
Write-Host "Done: $outApk ($mb MB)"
