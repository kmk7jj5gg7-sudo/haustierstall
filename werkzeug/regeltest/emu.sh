curl -s --noproxy 127.0.0.1 127.0.0.1:8199 >/dev/null && exit 0
cd /home/claude/regeltest/tools && (nohup npx firebase emulators:start --only auth,firestore --project demo-pf > emu.log 2>&1 &)
for i in $(seq 1 50); do curl -s --noproxy 127.0.0.1 127.0.0.1:8199 >/dev/null && curl -s --noproxy 127.0.0.1 127.0.0.1:9099 >/dev/null && break; sleep 1.5; done
