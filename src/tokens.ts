import {ExternalTokenizer, InputStream} from "@lezer/lr"
import {
  AssemblyBlock,
  IncludePath,
  PrintQuestion,
  String as StringToken,
  TernaryQuestion,
  WithBody
} from "./parser.terms.js"

const enum Ch {
  Backtick = 96,
  Backslash = 92,
  Bang = 33,
  BraceClose = 125,
  BraceOpen = 123,
  BracketClose = 93,
  BracketOpen = 91,
  Dash = 45,
  Hash = 35,
  Newline = 10,
  Query = 63,
  Quote = 34,
  Return = 13,
  Semi = 59,
  Slash = 47,
  Space = 32,
  Star = 42,
  Tab = 9
}

function isWordChar(ch: number) {
  return (
    (ch >= 97 && ch <= 122) || (ch >= 65 && ch <= 90) || (ch >= 48 && ch <= 57) || ch == 95
  )
}

function isWordStart(ch: number) {
  return (ch >= 97 && ch <= 122) || (ch >= 65 && ch <= 90) || ch == 95
}

/// The three string literals. A backtick string and a `"""` string are raw and
/// may hold newlines; a `"` string reads escapes and stops at the end of the
/// line, so that one unclosed quote spoils one line rather than the rest of the
/// file.
export const strings = new ExternalTokenizer(input => {
  if (input.next == Ch.Backtick) {
    input.advance()
    while (input.next > -1 && (input.next as number) != Ch.Backtick) input.advance()
    if (input.next > -1) input.advance()
    input.acceptToken(StringToken)
    return
  }

  if (input.next != Ch.Quote) return

  if (input.peek(1) == Ch.Quote && input.peek(2) == Ch.Quote) {
    input.advance()
    input.advance()
    input.advance()
    while (input.next > -1) {
      if (
        input.next == Ch.Quote &&
        input.peek(1) == Ch.Quote &&
        input.peek(2) == Ch.Quote
      ) {
        input.advance()
        input.advance()
        input.advance()
        break
      }
      input.advance()
    }
    input.acceptToken(StringToken)
    return
  }

  input.advance()
  while (input.next > -1 && (input.next as number) != Ch.Newline) {
    if (input.next == Ch.Backslash) {
      input.advance()
      if (input.next > -1) input.advance()
      continue
    }
    if ((input.next as number) == Ch.Quote) {
      input.advance()
      break
    }
    input.advance()
  }
  input.acceptToken(StringToken)
})

/// `#ilASM{ ... }` and its relatives hold another language, with its own uses
/// for `[`, `%` and `;`, so the block is taken whole on matched braces and the
/// parser is told only where it ended.
///
/// A hash also opens a hexadecimal number, and `#ab` is a perfectly good one.
/// What separates them is the brace: a number is never followed by one, so the
/// word after the hash is read first and the token is only claimed if a brace
/// comes after it.
export const assembly = new ExternalTokenizer(input => {
  if (input.next != Ch.Hash || !isWordStart(input.peek(1))) return
  let offset = 1
  while (isWordChar(input.peek(offset))) offset++
  while (input.peek(offset) == Ch.Space || input.peek(offset) == Ch.Tab) offset++
  if (input.peek(offset) != Ch.BraceOpen) return

  for (let i = 0; i <= offset; i++) input.advance()
  let depth = 1
  while (input.next > -1) {
    if (input.next == Ch.BraceOpen) depth++
    else if (input.next == Ch.BraceClose && --depth == 0) {
      input.advance()
      break
    }
    input.advance()
  }
  input.acceptToken(AssemblyBlock)
})

// True when nothing but blanks separates this position from the token before
// it. The skip tokenizer has already eaten the whitespace by the time an
// external tokenizer runs, so the only way to ask whether a line ended is to
// read back over what was skipped.
// True when nothing but blanks separates this position from the token before
// it, and false where a statement could have ended. A semicolon counts as a
// line break, because `a = f(); ?a` puts two statements on one line and the
// second is as much at the start of something as if it were underneath.
function onSameLine(input: InputStream) {
  for (let offset = -1; ; offset--) {
    const ch = input.peek(offset)
    if (ch == Ch.Space || ch == Ch.Tab) continue
    return ch != Ch.Newline && ch != Ch.Return && ch != Ch.Semi && ch > -1
  }
}

/// Two clauses that run to the end of their line: the file an `include` names,
/// and everything a `with` or `without` is turning on.
///
/// Neither can be spelled as an expression. A path holds slashes and dots that
/// are not operators, and a `with` clause is open ended enough that reading it
/// as a list of identifiers would swallow the first word of the next line,
/// since no statement in this language has a terminator to stop at.
///
/// Both are only offered where the parser can already take one, which is what
/// keeps `with` in `switch x with fallthru do` out of their way.
///
/// They fall back rather than compete. Lezer stops at the first tokenizer that
/// hands the parser something it can use, and the ordinary one comes first, so
/// a path would arrive as the identifier `math` with `/std.e` left over. What
/// makes that not happen is that no ordinary token can be shifted after
/// `include` or `with`: the parser has nothing to do with the identifier, the
/// run carries on, and this reads the line instead.
export const lineTail = new ExternalTokenizer((input, stack) => {
  const wantsPath = stack.canShift(IncludePath)
  if (!wantsPath && !stack.canShift(WithBody)) return
  // A quoted path is a String, and a `with` on its own is a whole statement.
  if (input.next < 0 || input.next == Ch.Quote || input.next == Ch.Backtick) return
  if (!onSameLine(input)) return

  const start = input.pos
  while (input.next > -1 && (input.next as number) != Ch.Newline) {
    if (input.next == Ch.Dash && input.peek(1) == Ch.Dash) break
    if (input.next == Ch.Slash && (input.peek(1) == Ch.Slash || input.peek(1) == Ch.Star)) break
    // A path stops at the space before `as`; a with-clause takes the blanks
    // inside it, so that `warning {none}` arrives in one piece.
    if (wantsPath && (input.next == Ch.Space || (input.next as number) == Ch.Tab)) break
    input.advance()
  }
  let back = 0
  while (
    input.pos - back > start &&
    (input.peek(-1 - back) == Ch.Space || input.peek(-1 - back) == Ch.Tab)
  )
    back++
  if (input.pos - back > start) input.acceptToken(wantsPath ? IncludePath : WithBody, -back)
}, {fallback: true})

/// The two question marks. `?x` prints x and `a?b:c` chooses between b and c,
/// and after a statement that was itself an expression both are possible: the
/// line under `?sum(v)` may open with a `?` of its own, and the parser reading
/// it as a conditional would take the two lines for one.
///
/// Where only one of them fits, that is the answer. Where both do, the one
/// that starts a line is the statement, because nobody writes the middle of an
/// expression in the first column.
export const question = new ExternalTokenizer((input, stack) => {
  if (input.next != Ch.Query) return
  const prints = stack.canShift(PrintQuestion)
  const chooses = stack.canShift(TernaryQuestion)
  if (!prints && !chooses) return
  const opensLine = !onSameLine(input)
  input.advance()
  input.acceptToken(prints && (!chooses || opensLine) ? PrintQuestion : TernaryQuestion)
})
