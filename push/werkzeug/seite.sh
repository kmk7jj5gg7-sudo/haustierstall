#!/bin/sh
# Kopiert docs/ in das Repository pfotania (neuer Link). Aufruf nach jedem Hochladen.
set -e
Q=/home/claude/haustierstall/docs; Z=/home/claude/pfotania
cd $Z && git pull -q --rebase origin main
find . -mindepth 1 -maxdepth 1 ! -name .git ! -name README.md -exec rm -rf {} +
(cd $Q && tar cf - --exclude=./probe .) | tar xf - -C $Z
git add -A && { git diff --cached --quiet || git commit -qm "Pfotania $(date +%d.%m.%Y)"; }
git push -q origin HEAD:main
