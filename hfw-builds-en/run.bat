@echo off
rem Compila y arranca la web. Requiere JDK 17 o superior.   Uso: run.bat   (puerto: set PORT=8080)
cd /d "%~dp0"

where javac >nul 2>nul
if errorlevel 1 (
  echo No se encuentra javac. Instala un JDK 17 o superior y anade su carpeta bin al PATH.
  echo Descarga: https://adoptium.net
  pause
  exit /b 1
)

if exist out rmdir /s /q out
mkdir out
javac --release 17 -d out -sourcepath src\main\java src\main\java\com\hfw\builds\Main.java
if errorlevel 1 (
  echo.
  echo Error de compilacion. Revisa los mensajes de arriba.
  pause
  exit /b 1
)
xcopy /e /i /y src\main\resources out >nul

echo Arrancando la web. Abre http://localhost:3000 (o el puerto de la variable PORT)
java -cp out com.hfw.builds.Main
echo.
echo El servidor se ha detenido. Si es un error, revisa los mensajes de arriba.
pause
