#!/bin/sh
# DEL-05 part B (autobyteus-50, DR-002): the run of 76af755 hung because a browser that never opens its DevTools port fails the page test and then stays alive.
# usage: DEL-05-hang-repro.sh <repository root> <folder for the stand-in and its pid>      (needs DEL-05-fake-chrome.sh copied into that folder; edit its pid path)
cd "$1" && CHROME_BIN="$2/fake-chrome.sh" setsid timeout 45 node --test test/page.test.js; echo "node --test exit=$? (124 = still running at 45 s)"
