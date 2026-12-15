@echo off
REM ============================================================
REM  KUHP Viewer - jalankan aplikasi secara lokal (Windows)
REM
REM  Pemakaian:
REM    start-kuhp.bat              jalankan di port 3000
REM    start-kuhp.bat 4000         jalankan di port lain
REM    start-kuhp.bat rebuild      build ulang dulu (setelah kode berubah / git pull)
REM
REM  Set KUHP_NO_BROWSER=1 agar peramban tidak dibuka otomatis.
REM
REM  Langkah otomatis saat pertama kali: npm install -> npm run setup -> npm run build
REM ============================================================
setlocal
cd /d "%~dp0"

set "PORT=3000"
set "REBUILD="
for %%A in (%*) do (
  if /i "%%~A"=="rebuild" (set "REBUILD=1") else (set "PORT=%%~A")
)
set "URL=http://localhost:%PORT%"

echo.
echo  KUHP Viewer - UU No. 1 Tahun 2023
echo  ---------------------------------

REM --- 1. Node.js 22.13+ --------------------------------------
where node >nul 2>nul
if errorlevel 1 (
  echo  [GALAT] Node.js tidak ditemukan. Pasang Node.js 22.13+ ^(disarankan 24 LTS^): https://nodejs.org
  goto :fail
)
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||(a===22&&b>=13)?0:1)"
if errorlevel 1 (
  for /f %%V in ('node -v') do echo  [GALAT] Node.js %%V terlalu lama. Perlu 22.13 atau lebih baru.
  goto :fail
)

REM --- 2. Sudah berjalan? ------------------------------------
powershell -NoProfile -Command "try{$r=Invoke-WebRequest -UseBasicParsing '%URL%/api/health' -TimeoutSec 2; if($r.Content -match '\"ok\":true'){exit 0}else{exit 1}}catch{exit 1}" >nul 2>nul
if not errorlevel 1 (
  echo  Aplikasi sudah berjalan di %URL%
  if not defined KUHP_NO_BROWSER start "" "%URL%"
  goto :end
)

REM --- 3. Dependensi -----------------------------------------
if not exist "node_modules\next\package.json" (
  echo  [1/3] Memasang dependensi ^(npm install^)...
  call npm install --no-audit --no-fund
  if errorlevel 1 goto :fail
)

REM --- 4. Database -------------------------------------------
if not exist "data\kuhp.db" (
  echo  [2/3] Membangun database ^(npm run setup^)...
  call npm run setup
  if errorlevel 1 goto :fail
)

REM --- 5. Build produksi ------------------------------------
if defined REBUILD goto :build
if not exist ".next\BUILD_ID" goto :build
goto :run

:build
echo  [3/3] Build produksi ^(npm run build^), harap tunggu 1-2 menit...
call npm run build
if errorlevel 1 goto :fail

:run
echo.
echo  Server berjalan di %URL%
echo  Tutup jendela ini atau tekan Ctrl+C untuk berhenti.
echo.
REM Buka peramban setelah server siap (maks. 60 detik).
if not defined KUHP_NO_BROWSER start "" /min powershell -NoProfile -WindowStyle Hidden -Command "for($i=0;$i -lt 60;$i++){try{Invoke-WebRequest -UseBasicParsing '%URL%/api/health' -TimeoutSec 1 | Out-Null; Start-Process '%URL%'; break}catch{Start-Sleep 1}}"
call npx next start -p %PORT%
if errorlevel 1 (
  echo.
  echo  [GALAT] Server berhenti dengan galat. Jika port %PORT% terpakai, coba: start-kuhp.bat 4000
  goto :fail
)
goto :end

:fail
echo.
echo  Gagal. Lihat pesan di atas, atau README.md bagian "Masalah umum".
pause
exit /b 1

:end
endlocal
