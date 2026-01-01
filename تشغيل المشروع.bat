@echo off

REM حفظ مسار الملف التنفيذي
set BASEDIR=%~dp0

REM تشغيل السيرفر (مخفي)
powershell -WindowStyle Hidden -Command ^
"Start-Process cmd -ArgumentList '/k cd /d %BASEDIR%server ^&^& npm start' -WindowStyle Hidden"

REM فاصل 1 ثانية
timeout /t 1 /nobreak > nul

REM تشغيل الواجهة (مخفي)
powershell -WindowStyle Hidden -Command ^
"Start-Process cmd -ArgumentList '/k cd /d %BASEDIR% ^&^& npm run dev' -WindowStyle Hidden"

REM انتظار ثم فتح المتصفح
timeout /t 3 /nobreak > nul
start http://localhost:3000/
