@echo off
REM ============================================================
REM  KUHP Viewer - paket portabel (Node.js sudah disertakan)
REM
REM    KUHP-Viewer.bat          jalankan di port 3000
REM    KUHP-Viewer.bat 4000     jalankan di port lain
REM
REM  Set KUHP_NO_BROWSER=1 agar peramban tidak dibuka otomatis.
REM ============================================================
setlocal
set "ROOT=%~dp0"
set "NODE=%ROOT%node\node.exe"
set "PORT=3000"
if not "%~1"=="" set "PORT=%~1"
set "URL=http://localhost:%PORT%"

echo.
echo  KUHP Viewer - UU No. 1 Tahun 2023
echo  ---------------------------------

if not exist "%NODE%" (
  echo  [GALAT] node\node.exe tidak ditemukan. Ekstrak ulang seluruh isi ZIP.
  goto :fail
)
if not exist "%ROOT%app\server.js" (
  echo  [GALAT] app\server.js tidak ditemukan. Ekstrak ulang seluruh isi ZIP.
  goto :fail
)

REM Sudah berjalan? Cukup buka peramban.
powershell -NoProfile -Command "try{$r=Invoke-WebRequest -UseBasicParsing '%URL%/api/health' -TimeoutSec 2; if($r.Content -match '\"ok\":true'){exit 0}else{exit 1}}catch{exit 1}" >nul 2>nul
if not errorlevel 1 (
  echo  Aplikasi sudah berjalan di %URL%
  if not defined KUHP_NO_BROWSER start "" "%URL%"
  goto :end
)

REM Database harus dapat ditulis (bookmark & catatan).
copy /b "%ROOT%app\data\kuhp.db" +,, "%ROOT%app\data\kuhp.db" >nul 2>nul
if errorlevel 1 (
  echo  [GALAT] Folder ini tidak dapat ditulis. Pindahkan folder KUHP Viewer ke Dokumen atau Desktop,
  echo          jangan ke "Program Files".
  goto :fail
)

echo.
echo  Server berjalan di %URL%   ^(hanya dapat diakses dari komputer ini^)
echo  Tutup jendela ini atau tekan Ctrl+C untuk berhenti.
echo.
if not defined KUHP_NO_BROWSER start "" /min powershell -NoProfile -WindowStyle Hidden -Command "for($i=0;$i -lt 60;$i++){try{Invoke-WebRequest -UseBasicParsing '%URL%/api/health' -TimeoutSec 1 | Out-Null; Start-Process '%URL%'; break}catch{Start-Sleep 1}}"

cd /d "%ROOT%app"
set "HOSTNAME=127.0.0.1"
set "NODE_ENV=production"
set "NEXT_TELEMETRY_DISABLED=1"
set "NODE_NO_WARNINGS=1"
"%NODE%" server.js
if errorlevel 1 (
  echo.
  echo  [GALAT] Server berhenti dengan galat. Jika port %PORT% terpakai, coba: KUHP-Viewer.bat 4000
  goto :fail
)
goto :end

:fail
echo.
pause
exit /b 1

:end
endlocal
