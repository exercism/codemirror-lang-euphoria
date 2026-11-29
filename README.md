# @exercism/codemirror-lang-euphoria

This is Exercism's fork of
[@codincod/codemirror-lang-euphoria](https://codeberg.org/reeven/codemirror-lang-euphoria),
written by CodinCod. Exercism uses it for Euphoria in the editor on
[exercism.org](https://exercism.org). Our changes are on the `main`
branch.

The fork adds completion for the names declared in the file, each where it is
in scope. It also adds snippets, and completion for the public routines, types and constants of
OpenEuphoria's standard libraries. The common libraries (such as
`std/sequence.e`, `std/math.e` and `std/text.e`) are always offered. The others
(such as `std/map.e` and `std/regex.e`) are offered once the file includes
them. After a namespace such as `map:` or `stdseq:`, or one set with
`include ... as`, it offers only that library's names, and after `include` it
offers the library paths. Completion is switched off inside strings and comments, and
while a new name is being typed. The fork also colours a call through a
namespace, such as `map:put(...)`, as a call.

The package exports `euphoria()` and `phix()` (Phix is a related language that
the grammar also reads). Both include two completion sources:
`euphoriaCompletion` (keywords, snippets, built-ins and the standard libraries)
and `localCompletionSource` (the names declared in the file). The package also
exports `euphoriaLanguage`, `phixLanguage`, `snippets`, `libraries` and `parser`.

## Install

```
npm install @exercism/codemirror-lang-euphoria
```

Exercism's Euphoria editor calls `euphoria()`:

```javascript
import {EditorView, basicSetup} from "codemirror"
import {euphoria} from "@exercism/codemirror-lang-euphoria"

new EditorView({
  parent: document.body,
  doc: `include std/io.e\nputs(1, "Hello, World!\\n")\n`,
  extensions: [basicSetup, euphoria()]
})
```

The rest of this README is upstream's.

## @codincod/codemirror-lang-euphoria

[ [**CHANGELOG**](https://codeberg.org/reeven/codemirror-lang-euphoria/src/branch/master/CHANGELOG.md) ]

This package implements Euphoria and Phix language support for the
[CodeMirror](https://codemirror.net/) code editor, using a
[Lezer](https://lezer.codemirror.net/) grammar written for this package.

Neither language had a grammar anywhere. There is no Lezer parser, no
tree-sitter grammar and no CodeMirror 5 stream mode for either, so a `.exw` file
in an editor was plain text, or at best the comments and strings a generic
fallback could find.

Written in part for [CodinCod](https://codincod.com/), a competitive coding
platform, where it colours the editor people solve puzzles in.

This code is released under an
[MIT license](https://codeberg.org/reeven/codemirror-lang-euphoria/src/branch/master/LICENSE).

## Usage

```javascript
import {EditorView, basicSetup} from "codemirror"
import {phix} from "@exercism/codemirror-lang-euphoria"

const view = new EditorView({
  parent: document.body,
  doc: `include std/math.e

constant NAMES = {"ann","bo","cy"}

function greet(string name, integer times = 1)
    sequence out = {}
    for i=1 to times do
        out = append(out,sprintf("hello, %s",{name}))
    end for
    return out
end function

for name in NAMES do
    puts(1,join(greet(name),"\\n"))
end for
`,
  extensions: [basicSetup, phix()]
})
```

Import `euphoria()` instead for Euphoria. The two are one grammar under two
dialects; the section below says what the dialect decides.

## One package, two languages

Phix is a reimplementation of Euphoria that keeps roughly 999 lines in every
thousand compiling unchanged. Phix's own tooling takes the same view: its
editor colours Phix files with a syntax definition named `Euphoria.syn`, and
that file, together with OpenEuphoria's `include/euphoria/keywords.e`, is where
this grammar's word lists were read from.

What the dialect settles is which words a program may use as names, and it
matters in both directions. `label`, `loop`, `entry`, `retry` and `routine` are
reserved in Euphoria and ordinary identifiers in Phix; `class`, `struct`, `try`,
`catch`, `forward`, `default`, `from` and `in` are the other way round.
Reserving the union would break real files in both languages, so neither
dialect is shown the other's words.

The dialect also selects the constructs only one of them has. Euphoria gets
`loop ... until ... end loop`, `label`/`goto` by string, and the `entry` clause
of a `while`. Phix gets `for x in s`, `class` and `struct`, `try`/`catch`, the
`cond?a:b` operator, the `?` that discards an element of an unpacking, and
`#ilASM` blocks.

Everything else is shared and needs no dialect: declarations, routines, `if`,
`for`, `while`, `switch`, `ifdef`, `enum`, `include`, `with`/`without`, every
number and string spelling, and all five ways of writing a comment.

## Coverage

Measured on the source of both implementations and on 1735 Rosetta Code
snippets, counting files that parse with no error node:

| Corpus | Files | Clean |
| --- | ---: | ---: |
| Rosetta Code, Euphoria | 270 | 97.78% |
| Rosetta Code, Phix | 1465 | 97.68% |
| OpenEuphoria | 469 | 96.80% |
| Phix | 1506 | 97.14% |

The two implementation corpora are the hard end of the range and are the reason
they are quoted. They are compilers written in their own language: OpenEuphoria
holds the interpreter, its standard library and its conformance tests, and the
Phix tree holds the whole compiler, its builtins and its demos, including files
that keep C and assembler beside the Phix for reference. Ordinary programs, of
the kind an editor is usually shown, are the Rosetta rows.

The corpora do not ship with this package, because both are somebody else's.

## What a tokenizer has to settle

Most of this language can be written down as grammar rules. What is left over
is the whole of `tokens.ts`.

**An include names a file, not an expression.** `include std/math.e` has a
slash and a dot in it that are not operators, and `include builtins\machine` has
a backslash. The path is one token, and it is only offered where the parser can
already take one.

**`with` and `without` take the rest of their line.** The clauses are open
ended: `with define BITS64`, `with warning {none}`, `without inline`,
`format PE32`. A rule that read them as a list of identifiers would eat the
first word of the next line, because nothing in this language terminates a
statement.

Both of those work by falling back rather than by competing. Lezer reads a
grammar's tokenizers in the order they are written and stops at the first that
hands the parser something it can use, so a path would otherwise arrive as the
identifier `math` with `/std.e` left over. What makes that not happen is that no
ordinary token can be shifted after `include` or `with`: the parser has nothing
to do with the identifier, the run carries on, and the line is read instead.

A comment goes the other way and is declared in front of everything, because
`--`, `/` and `#` are all an operator or a number until you have read further.

**A comment counts how deep it is.** Both compilers nest: OpenEuphoria's
scanner keeps a level and Phix's calls itself, and either closer shuts either
opener. That is what the dashed form is for. A file says *this line is code in
Phix and a comment in Euphoria* by putting an opener and a closer in front of
it, and it says *this whole passage is Euphoria's* by opening alone. A scanner
that stopped at the first closer would take the second of those for the first
and read the rest of the file at the wrong level, which is most of what a
grammar for these languages gets wrong.

**A hash is a number and a block of assembler.** `#ab` is hexadecimal and
`#ilASM{ ... }` holds another language, with its own uses for `[`, `%` and `;`.
The brace is what tells them apart and it lies past the word, so the tokenizer
reads ahead before claiming either.

**A colon ends a case label and joins a qualified name.** `case 1: x = 1` and
`case reserved:MULTIPLY then` put the same character in the same place, and one
token of lookahead sees no difference. What tells them apart is the space around
it: a qualifier is written tight against the name it qualifies, and a label's
colon is followed by the end of the line or by the statement it introduces.

**A question mark is a statement and an operator.** `?x` prints x and `a?b:c`
chooses between b and c. After a statement that was itself an expression both
are possible, and the line under `?sum(v)` may well open with a `?` of its own,
which a parser reading it as a conditional would join to the line above. Where
only one fits, that is the answer; where both do, the one that opens a line is
the statement, because nobody writes the middle of an expression in the first
column. A semicolon counts as opening a line, so `x = f(); ?x` reads as two
statements.

## What the grammar decides

**Two identifiers in a row is a declaration.** A type in these languages is an
ordinary function that a declaration happens to stand in front of, so `integer i`
and `my_colour c` are the same shape and neither word is reserved. That is the
whole of how a declaration is told from a call, and it is why a statement that
is only an expression has to be a call: a statement that could be a bare name
would make `atom x` two of them.

**A name being declared may be one the runtime already uses.** Both standard
libraries define routines over the names of their own runtime, so
`function insert`, `function get_position` and `sequence length` all have to be
readable. A name in a declaration is the one place where no other reading is
possible, so that is where the built-in words step aside.

**Five statements end where their line does, and nothing says so.** `return`,
and the four that may name a label, all end without an operand often enough that
the parser has to guess. Each is followed by `end` far more often than by a
statement that could have been its operand, so a value is read wherever one
could start. The cost is unreachable code directly under a bare `return`, which
nobody writes.

**A class outweighs a declaration of one.** `class item` opens a class, and
`class food = box.contents[i]` declares a variable of the base type, so a whole
class body is read both ways and one reading is thrown away at the end. Lezer
keeps two readings side by side only while they are close in weight, so each
member of a class is worth a point to the reading that took `class` for a
keyword. Without them a body of any length outlives the split and the
declaration wins by having got there first.

**Inside a conditional, `a?b:c` beats `b:c`.** A colon separates a namespace
from the name it qualifies, and it also separates the two branches of the
conditional operator, and `a?b:c` is both. The conditional wins, because a
branch is rarely a qualified name and a qualified name is common everywhere
else. Outside a conditional nothing changes: `math:floor(x)` reads as it should.

## What the tree does not say

**A call is not made on a value.** `f(a)(b)` does not parse, because closing the
statement and reading a call of a call are the same two tokens, and closing it
would leave `(b)` to be read as a statement of its own. Neither language can
call the result of a call, so nothing is lost.

**`iff(cond?a,b)` is not read.** Phix will take a comma in place of the colon
inside `iff`, and inside an argument list that comma is also the separator. The
colon spelling parses; the comma one does not.

**The top level is looser than a compiler's.** An editor is shown fragments as
often as whole files, so a bare statement, a lone declaration and a routine cut
off halfway all parse. A line holding nothing but `...` parses too: Phix writes
one where a parameter list goes on, and a published snippet writes one where the
code it left out went.

## Building and testing

```
npm install   # installs the dependencies and builds the package into dist/
npm run build # regenerates the parser, then rebuilds the package
npm test      # builds the package, then runs the tests
```
