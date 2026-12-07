#!/bin/bash
# Runs "$@" as the unprivileged UID 20392 inside its own Xvnc display :188, alive for the whole command (autobyteus-77).
# Own dirs: /tmp/a77/own. PATH starts with /tmp/a77/own/bin, where the recording xdg-open lives (DEC-009); BROWSER is set to it too.
OWN=/tmp/a77/own; U=20392; D=188
exec setpriv --reuid=$U --regid=$U --clear-groups env -i PATH=$OWN/bin:/usr/local/bin:/usr/bin:/bin HOME=$OWN/home TMPDIR=$OWN/tmp \
  XDG_RUNTIME_DIR=$OWN/runtime LANG=C.UTF-8 DISPLAY=:$D BROWSER=$OWN/bin/xdg-open OWN=$OWN D=$D \
  bash -c '
    Xvnc :$D -geometry 1600x1100 -depth 24 -SecurityTypes None -interface 127.0.0.1 -rfbport 5988 -nolisten tcp >$TMPDIR/xvnc.log 2>&1 &
    XPID=$!
    for i in $(seq 1 50); do [ -S /tmp/.X11-unix/X$D ] && break; sleep 0.2; done
    [ -S /tmp/.X11-unix/X$D ] || { echo "display did not start"; cat $TMPDIR/xvnc.log; exit 97; }
    "$@"; rc=$?
    kill $XPID 2>/dev/null; wait $XPID 2>/dev/null
    exit $rc' bash "$@"
