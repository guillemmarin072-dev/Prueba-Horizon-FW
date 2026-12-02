@echo off
rem Compila y ejecuta las pruebas. Requiere JDK 17 o superior.
cd /d "%~dp0"
if exist out-test rmdir /s /q out-test
mkdir out-test
javac --release 17 -d out-test -sourcepath src\main\java;src\test\java src\test\java\com\hfw\builds\SelfTest.java
if errorlevel 1 exit /b 1
xcopy /e /i /y src\main\resources out-test >nul
java -cp out-test com.hfw.builds.SelfTest
set RESULT=%errorlevel%
rmdir /s /q out-test
exit /b %RESULT%
