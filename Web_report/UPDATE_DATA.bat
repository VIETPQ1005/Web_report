@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ====================================================================
echo   WEB_REPORT // CAP NHAT LOCAL ^& TAO FILE update_data.xlsx
echo ====================================================================
echo.
echo [1/2] Dang quet Excel trong D:\Project_AI\Website\data\ cho Local...
python scripts\build_data.py
if errorlevel 1 (
    echo [LOI] Khong the build du lieu tu Excel.
    pause
    exit /b 1
)
echo.
echo [2/2] Dang tao file D:\Project_AI\Website\update data\update_data.xlsx...
python scripts\generate_excel_templates.py
if errorlevel 1 (
    echo [LOI] Khong the tao update_data.xlsx.
    pause
    exit /b 1
)
echo.
echo ====================================================================
echo   HOAN TAT!
echo   - Xem Local: http://localhost:8080
echo   - Up Web Netlify: Bam "Update Data" -^> Insert file update_data.xlsx
echo     (Khong can deploy lai Netlify hay push GitHub!)
echo ====================================================================
pause
