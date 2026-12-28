#!/bin/sh
curl -s -o /dev/null http://localhost:8766/ || (setsid nohup python3 -m http.server 8766 --directory /home/claude/mamina-khatma/dist >/dev/null 2>&1 &) ; sleep 1
