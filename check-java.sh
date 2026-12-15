#!/usr/bin/env bash
# A real javac pass over the wrapper's own Java sources, so a signature mistake is caught here
# instead of on the CI build. check-imports.py only sees imports; this sees types and arguments.
#
# It compiles com/salatak/app/*.java against:
#   - toolchain/android-all.jar: the Android framework classes (API 34, from Robolectric's jar)
#   - toolchain/stubs: the few Capacitor and androidx classes the plugin touches, with the
#     signatures the real ones have. The stubs are only there to satisfy the compiler; nothing
#     from them ships.
# Exit code 0 means every file compiled. Any error is printed as javac prints it.
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
TC="${SALATAK_TOOLCHAIN:-/downloads/toolchain}"
JAVAC="$TC/jdk/bin/javac"
JAR="$TC/android-all.jar"
STUBS="$TC/stubs"
SRC="$HERE/android/app/src/main/java"
if [ ! -x "$JAVAC" ] || [ ! -f "$JAR" ]; then
    echo "toolchain missing: expected $JAVAC and $JAR"
    exit 2
fi
OUT="$(mktemp -d)"
trap 'rm -rf "$OUT"' EXIT
"$JAVAC" -encoding UTF-8 -nowarn -d "$OUT" -classpath "$JAR" -sourcepath "$STUBS" "$SRC"/com/salatak/app/*.java 2>&1 | tee "$OUT/log"
if grep -q "error:" "$OUT/log"; then
    echo "FAILED: $(grep -c 'error:' "$OUT/log") compile error(s)"
    exit 1
fi
echo "ok: $(ls "$OUT"/com/salatak/app/*.class | wc -l) classes compiled"
