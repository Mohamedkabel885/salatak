#!/usr/bin/env python3
"""Catches the one Java mistake that only CI sees: a class used but never imported.

It is not a compiler. It reads each .java file, collects the capitalised identifiers that are
used, and reports any that are not imported, not declared in the same package, not a java.lang
type and not a nested name. Run it before zipping the Android source.
"""
import re, sys, pathlib

JAVA_LANG = {
    'String','Object','Integer','Long','Boolean','Double','Float','Byte','Short','Character','Math',
    'System','Thread','Exception','RuntimeException','Error','Throwable','Override','Class','Void',
    'StringBuilder','CharSequence','Number','Iterable','Comparable','Runnable','Process','SecurityException',
    'IllegalStateException','IllegalArgumentException','NullPointerException','UnsupportedOperationException',
    'Deprecated','SuppressWarnings','FunctionalInterface','SafeVarargs','Cloneable','Enum','Record',
    'IndexOutOfBoundsException','ArrayIndexOutOfBoundsException','ClassCastException','NumberFormatException',
    'InterruptedException','AutoCloseable','Appendable','Readable','ThreadLocal','ProcessBuilder','StrictMath',
}
# Names that are constants/types from android that a file may reference fully-qualified.
SKIP = {'T','K','V','R'}

def check(path, package_types):
    text = path.read_text(encoding='utf-8')
    imports = set(re.findall(r'^import\s+(?:static\s+)?[\w.]*?(\w+);', text, re.M))
    body = re.sub(r'^import .*$', '', text, flags=re.M)
    body = re.sub(r'//.*', '', body)
    body = re.sub(r'/\*.*?\*/', '', body, flags=re.S)
    body = re.sub(r'"(?:\\.|[^"\\])*"', '""', body)
    body = re.sub(r"'(?:\\.|[^'\\])*'", "''", body)
    declared = set(re.findall(r'\b(?:class|interface|enum|record)\s+(\w+)', body))
    used = set(re.findall(r'(?<![\w.$"])([A-Z][A-Za-z0-9_]*)\b', body))
    # Constants are written in capitals; they are fields, not types, so they never need an import.
    def is_constant(name):
        return re.fullmatch(r'[A-Z][A-Z0-9_]*', name) is not None
    missing = sorted(
        n for n in used
        if n not in imports and n not in JAVA_LANG and n not in declared
        and n not in package_types and n not in SKIP and not is_constant(n)
    )
    return missing

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.')
files = sorted(root.rglob('*.java'))
package_types = {f.stem for f in files}
bad = 0
for f in files:
    missing = check(f, package_types)
    # Fully-qualified uses (android.os.Handler.x) show up as the last segment only when imported;
    # anything left here is a real candidate.
    if missing:
        bad += 1
        print(f'{f.name}: possibly unimported -> {", ".join(missing)}')
print('files checked:', len(files), '| files with candidates:', bad)
