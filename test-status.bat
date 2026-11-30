@echo off
cd /d "C:\Users\Jeet Tanwar\.gemini\antigravity\scratch\the-last-light"
start /b npx next start -p 3456
timeout /t 8 /nobreak >nul

echo === Testing Homepage (should be 200) ===
curl -s -o nul -w "HTTP Status: %%{http_code}\n" http://localhost:3456/

echo === Testing /nope-404-test (should be 404) ===
curl -s -o nul -w "HTTP Status: %%{http_code}\n" http://localhost:3456/nope-404-test

echo === Testing /deep/missing/route (should be 404) ===
curl -s -o nul -w "HTTP Status: %%{http_code}\n" http://localhost:3456/deep/missing/route

echo === Checking custom 404 content ===
curl -s http://localhost:3456/nope-404-test | findstr /i "404 home"

echo === HEAD request for /nope-404-test ===
curl -s -I http://localhost:3456/nope-404-test | findstr /i "HTTP"

echo === HEAD request for / ===
curl -s -I http://localhost:3456/ | findstr /i "HTTP"

taskkill /f /im node.exe >nul 2>&1
