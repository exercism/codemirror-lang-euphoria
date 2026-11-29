## 1.0.1

The README is restructured. This release is the first published from GitHub Actions, with npm provenance.

## 1.0.0

This is Exercism's first release of the package, published as
`@exercism/codemirror-lang-euphoria`. It adds completion of the names in scope,
snippets and the standard libraries, and highlights a call through a namespace
as a call.

## 0.1.0 (2026-08-09)

First release.

Euphoria and Phix, as one grammar under two dialects. Declarations, routines
and types; `if`, `for`, `while`, `switch`, `ifdef`, `enum`, `include` and the
`with`/`without` clauses; Euphoria's `loop`, labels and `entry`; Phix's
`for x in s`, classes, structs, `try`/`catch`, the conditional operator, the
bit shifts, the length operator, nested unpacking and `#ilASM` blocks; every
number and string spelling, and all five ways of writing a comment, nested the
way both compilers nest them.

## Unreleased

Six things real Euphoria and real Phix turned out to need, found by measuring
the grammar against 2570 files of one and 2499 of the other.

A field may be named after a builtin, which is how every wrapper in the corpus
writes `handle.seek(3)` and `IUP.open()`. A DOS text file ends at a Ctrl-Z and
the bytes behind it are not part of the program. A `with warning` clause runs
to the closing brace of its list however many lines that takes. `u"abDF012E"`
is a string of sixteen bit characters, the way `x"68 65"` is one of bytes.
`namespace` and `goto` are words programs use as names, and Euphoria's own
creole does. And a Phix class says how it is taken down: `procedure ~Window()`.
