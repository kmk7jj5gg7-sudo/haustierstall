#!/bin/sh
# Richtet die Testprogramme in einer neuen Sitzung ein. Vorher: haustierstall nach /home/claude/haustierstall
# und pfotania nach /home/claude/pfotania klonen. Danach: sh werkzeug/einrichten.sh
set -e
Q=/home/claude/haustierstall/werkzeug
mkdir -p /home/claude/pass
cp -rn $Q/probe /home/claude/ 2>/dev/null || true
cp -rn $Q/regeltest /home/claude/ 2>/dev/null || true
cp -rn /home/claude/haustierstall/push/werkzeug/sprache /home/claude/ 2>/dev/null || true
cp -n $Q/probezweig.sh /home/claude/pass/ 2>/dev/null || true
export NODE_PATH=$(npm root -g)
node -e "require('playwright')" 2>/dev/null || { npm i -g playwright && npx playwright install chromium webkit; }
cd /home/claude/regeltest
cp -n /home/claude/haustierstall/firestore.rules tools/ 2>/dev/null || true
[ -f k.pem ] || openssl req -x509 -newkey rsa:2048 -nodes -days 365 -subj /CN=pf.test -keyout k.pem -out c.pem 2>/dev/null
[ -d tools/node_modules ] || (cd tools && npm i --no-audit --no-fund --silent)
cd /home/claude/probe && node mk.js && echo "Fertig. Pruefen: cd /home/claude/probe && node pruef.js"
