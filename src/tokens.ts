import {ExternalTokenizer, InputStream} from "@lezer/lr"
import {
  AssemblyBlock,
  BlockComment,
  CaseColon,
  IncludePath,
  LineComment,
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
  Colon = 58,
  Dash = 45,
  Hash = 35,
  Newline = 10,
  Query = 63,
  ParenClose = 41,
  ParenOpen = 40,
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

// One level of a block comment, the body already entered. Two pairs open and
// two shut, and either closer shuts either opener, because both compilers scan
// a block with a single routine that knows nothing about which pair let it in.
function skipBlock(input: InputStream) {
  for (let depth = 1; input.next > -1; ) {
    const ch = input.next
    const next = input.peek(1)
    if ((ch == Ch.Star && next == Ch.Slash) || (ch == Ch.Hash && next == Ch.BracketClose)) {
      input.advance(2)
      if (--depth == 0) break
    } else if ((ch == Ch.Slash && next == Ch.Star) || (ch == Ch.Hash && next == Ch.BracketOpen)) {
      input.advance(2)
      depth++
    } else {
      input.advance()
    }
  }
  input.acceptToken(BlockComment)
}

function skipLine(input: InputStream) {
  while (input.next > -1 && (input.next as number) != Ch.Newline) input.advance()
  input.acceptToken(LineComment)
}

/// Every comment in both languages. A line runs from `--`, `//` or `#!` to the
/// end of it, and a block from `/`+`*`, `--` in front of the same pair, or `#[`
/// to the closer that matches.
///
/// A block nests, which is why this is written out rather than spelled as a
/// token. Both compilers count: OpenEuphoria's scanner keeps a level and Phix's
/// calls itself, so a region already holding comments can be commented out
/// whole, and that is what the dashed opener is for. A file says *this line is
/// code in Phix and a comment in Euphoria* by putting an opener and a closer in
/// front of it, and it says *this whole passage is Euphoria's* by opening
/// alone. A scanner that stopped at the first closer would take the second of
/// those for the first and read the rest of the file at the wrong level.
export const comments = new ExternalTokenizer(input => {
  const ch = input.next
  const next = input.peek(1)
  if (ch == Ch.Dash) {
    if (next != Ch.Dash) return
    if (input.peek(2) == Ch.Slash && input.peek(3) == Ch.Star) {
      input.advance(4)
      return skipBlock(input)
    }
    return skipLine(input)
  }
  if (ch == Ch.Slash) {
    if (next == Ch.Slash) return skipLine(input)
    if (next != Ch.Star) return
    input.advance(2)
    return skipBlock(input)
  }
  if (ch == Ch.Hash) {
    if (next == Ch.Bang) return skipLine(input)
    if (next != Ch.BracketOpen) return
    input.advance(2)
    return skipBlock(input)
  }
})

/// The colon that stands in for `then`. A case label may end with one, and a
/// case label may also be a name a namespace qualifies, so `case reserved:MULTIPLY
/// then` and `case 1: x = 1` put the same character in the same place with two
/// meanings and a parser looking one token ahead sees no difference.
///
/// What tells them apart is the space around it. A qualifier is written tight
/// against the name it qualifies, and a label's colon is followed by the end of
/// the line or by the statement it introduces.
export const caseColon = new ExternalTokenizer((input, stack) => {
  if (input.next != Ch.Colon || !stack.canShift(CaseColon)) return
  if (isWordStart(input.peek(1)) && isWordChar(input.peek(-1))) return
  input.advance()
  input.acceptToken(CaseColon)
})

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
  // The one thing in a with-clause that outlives the line is the braced list a
  // warning set is written as, and the compiler reads it to the closing brace
  // however many lines that takes. A brace nobody closes is a file already
  // broken, and takes the rest of it either way.
  let depth = 0
  while (input.next > -1) {
    const ch = input.next as number
    if (ch == Ch.Newline) {
      if (depth == 0) break
      input.advance()
      continue
    }
    if (ch == Ch.Dash && input.peek(1) == Ch.Dash) break
    if (ch == Ch.Slash && (input.peek(1) == Ch.Slash || input.peek(1) == Ch.Star)) break
    // A path stops at the space before `as`; a with-clause takes the blanks
    // inside it, so that `warning {none}` arrives in one piece.
    if (wantsPath && (ch == Ch.Space || ch == Ch.Tab)) break
    if (!wantsPath && ch == Ch.BraceOpen) depth++
    else if (!wantsPath && ch == Ch.BraceClose && depth > 0) depth--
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
/// Where only one of them fits, that is the answer. Where both do, two things
/// are asked. A question mark that opens a line is the statement, because
/// nobody writes the middle of an expression in the first column. Otherwise it
/// is the statement unless a colon follows it on the same line, since a
/// conditional always has one and `s = f(x) ?s` does not.
export const question = new ExternalTokenizer((input, stack) => {
  if (input.next != Ch.Query) return
  const prints = stack.canShift(PrintQuestion)
  const chooses = stack.canShift(TernaryQuestion)
  if (!prints && !chooses) return
  const statement = prints && (!chooses || !onSameLine(input) || !colonAhead(input))
  input.advance()
  input.acceptToken(statement ? PrintQuestion : TernaryQuestion)
})

// Whether a colon turns up before this line ends, at the bracket depth the
// question mark is at or inside it. A conditional's two branches are parted by
// one; a printed expression has none to find.
function colonAhead(input: InputStream) {
  let depth = 0
  for (let offset = 1; ; offset++) {
    const ch = input.peek(offset)
    if (ch < 0 || ch == Ch.Newline) return false
    if (ch == Ch.ParenOpen || ch == Ch.BracketOpen || ch == Ch.BraceOpen) depth++
    else if (ch == Ch.ParenClose || ch == Ch.BracketClose || ch == Ch.BraceClose) {
      if (--depth < 0) return false
    } else if (ch == Ch.Colon && depth >= 0) return true
  }
}
