# sh probezweig.sh <zweig> <vorlage>: schiebt den Arbeitsstand auf einen Probe-Zweig, main bleibt unberuehrt
cd /home/claude/haustierstall; rm -rf /tmp/wt; git worktree prune; git worktree add -q --detach /tmp/wt HEAD; cp -r app ios android-probe push /tmp/wt/; rm -rf /tmp/wt/app/build; rm -f /tmp/wt/.github/workflows/*; cp "$2" /tmp/wt/.github/workflows/$1.yml
cd /tmp/wt; git add -A .; git add -f .github; git commit -qm "Probe $1"; git push -qf origin HEAD:refs/heads/$1; echo $1 $?; cd /home/claude/haustierstall; git worktree remove --force /tmp/wt
