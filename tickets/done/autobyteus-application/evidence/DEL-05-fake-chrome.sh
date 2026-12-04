#!/bin/sh
# a browser that starts and never opens its DevTools port (what the runner's Chrome did for 15 s)
echo $$ > /tmp/ab50-dr002/hang/fake-chrome.pid
exec sleep 120
