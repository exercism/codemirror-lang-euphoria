import {parser} from "./parser.js"
import {
  LRLanguage,
  LanguageSupport,
  continuedIndent,
  delimitedIndent,
  foldInside,
  foldNodeProp,
  indentNodeProp
} from "@codemirror/language"
import {styleTags, tags as t} from "@lezer/highlight"
import {SyntaxNode} from "@lezer/common"
import {EditorState} from "@codemirror/state"
import {completeFromList, CompletionSource} from "@codemirror/autocomplete"

// Every construct here closes with `end`, and the handle belongs on the line
// that opened it rather than on the first statement inside. A routine's `end`
// is a direct child, so the fold runs from the end of the opening line to it.
function foldToEnd(node: SyntaxNode, state: EditorState) {
  let end: SyntaxNode | null = null
  for (let child = node.firstChild; child; child = child.nextSibling)
    if (child.name == "end") end = child
  const first = state.doc.lineAt(node.from)
  return end && end.from > first.to ? {from: first.to, to: end.from} : null
}

// The words that close or divide a block sit level with the word that opened
// it, so a line starting with one of them does not take the body's indentation.
const closers =
  /^\s*(case\b|catch\b|default\b|else\b|elsedef\b|elsif\b|elsifdef\b|end\b|entry\b|until\b)/

/// A language provider based on the Lezer Euphoria parser in this package,
/// extended with highlighting, folding and indentation information. This is the
/// Euphoria dialect; `phixLanguage` is the other one.
export const euphoriaLanguage = LRLanguage.define({
  name: "euphoria",
  parser: parser.configure({
    dialect: "euphoria",
    props: [
      indentNodeProp.add({
        "ClassDefinition ForStatement IfStatement IfdefStatement LoopStatement":
          continuedIndent({except: closers}),
        "RoutineDefinition StructDefinition SwitchStatement TryStatement WhileStatement":
          continuedIndent({except: closers}),
        "CaseClause DefaultClause": continuedIndent({except: closers}),
        "ArgumentList Parameters ParenExpression": delimitedIndent({closing: ")"}),
        Sequence: delimitedIndent({closing: "}"}),
        IndexExpression: delimitedIndent({closing: "]"})
      }),
      foldNodeProp.add({
        "ClassDefinition ForStatement IfStatement IfdefStatement LoopStatement": foldToEnd,
        "RoutineDefinition StructDefinition SwitchStatement TryStatement WhileStatement":
          foldToEnd,
        "ArgumentList Parameters Sequence": foldInside
      }),
      styleTags({
        "case default do else elsedef elsif elsifdef end entry exit fallthru": t.controlKeyword,
        "for goto if ifdef loop retry return switch then to until while": t.controlKeyword,
        "break by catch continue in label try": t.controlKeyword,
        "abstract dynamic export final global local nested nullable": t.modifier,
        "override private public static virtual": t.modifier,
        "as class enum extends forward function namespace procedure struct type": t.definitionKeyword,
        "constant": t.definitionKeyword,
        "include": t.moduleKeyword,
        "with without": t.operatorKeyword,
        WithBody: t.modifier,
        IncludePath: t.special(t.string),
        "and not or xor": t.logicOperator,
        CompareOp: t.compareOperator,
        AssignOp: t.definitionOperator,
        "=": t.definitionOperator,
        "AddOp LengthOp MultOp ShiftOp": t.arithmeticOperator,
        ConcatOp: t.operator,
        ":=": t.definitionOperator,
        "PrintQuestion TernaryQuestion": t.controlOperator,
        "$ Ellipsis": t.atom,
        Builtin: t.function(t.standard(t.variableName)),
        BuiltinType: t.standard(t.typeName),
        TypeName: t.typeName,
        Namespace: t.namespace,
        PropertyName: t.propertyName,
        RoutineName: t.function(t.definition(t.variableName)),
        ArgumentName: t.labelName,
        LabelName: t.labelName,
        LabelRef: t.labelName,
        VariableName: t.variableName,
        DeclaredName: t.definition(t.variableName),
        "CallExpression/VariableName": t.function(t.variableName),
        "CallExpression/FieldExpression/PropertyName": t.function(t.propertyName),
        Number: t.number,
        String: t.string,
        Character: t.character,
        AssemblyBlock: t.special(t.string),
        LineComment: t.lineComment,
        BlockComment: t.blockComment,
        "( )": t.paren,
        "[ ]": t.squareBracket,
        "{ }": t.brace,
        "..": t.punctuation,
        "::": t.punctuation,
        "CaseColon , ; :": t.separator,
        ".": t.derefOperator
      })
    ]
  }),
  languageData: {
    commentTokens: {line: "--", block: {open: "/*", close: "*/"}},
    closeBrackets: {brackets: ["(", "[", "{", "'", '"', "`"]},
    indentOnInput: /^\s*(case|catch|default|else|elsedef|elsif|elsifdef|end|until)$/,
    wordChars: "_"
  }
})

/// The same parser reading Phix, which reserves `class`, `struct`, `try`,
/// `catch`, `forward` and `in`, leaves Euphoria's `label`, `loop`, `entry`,
/// `retry` and `routine` free for a program to use as names, and lets a block
/// comment hold another one.
export const phixLanguage = euphoriaLanguage.configure({dialect: "phix"}, "phix")

const keywordCompletions = (
  "and as break by case constant continue do else elsedef elsif elsifdef end " +
  "enum exit export fallthru for function global goto if ifdef include " +
  "namespace not or procedure public return switch then to type until while " +
  "with without xor"
)
  .split(" ")
  .map(label => ({label, type: "keyword"}))

// The types a declaration is most often written with. Everything else in the
// language is a routine, and a type is only a routine a declaration stands in
// front of.
const typeCompletions = ["atom", "integer", "object", "sequence", "string"].map(label => ({
  label,
  type: "type"
}))

// The routines the runtime provides, which is the half of the language that is
// not in the file being edited.
const builtinCompletions = (
  "abort and_bits append arctan c_func c_proc call call_func call_proc chdir " +
  "clear_screen close command_line compare cos date equal find floor free " +
  "get_key getc getenv gets iif insert join length log machine_func " +
  "machine_proc match max mem_copy mem_set min not_bits open or_bits peek " +
  "platform poke position power prepend print printf puts rand remainder " +
  "remove repeat replace routine_id seek sin sleep splice split sprintf sqrt " +
  "system system_exec tan text_color throw time wait_key where xor_bits"
)
  .split(" ")
  .map(label => ({label, type: "function"}))

/// Autocompletion for the keywords, the built-in types and the runtime
/// routines.
export const euphoriaCompletion: CompletionSource = completeFromList([
  ...keywordCompletions,
  ...typeCompletions,
  ...builtinCompletions
])

/// Euphoria language support, with completion for the built-in routines.
export function euphoria() {
  return new LanguageSupport(euphoriaLanguage, [
    euphoriaLanguage.data.of({autocomplete: euphoriaCompletion})
  ])
}

/// Phix language support. Phix and Euphoria are one grammar and differ only in
/// which words a program may use as names, so this is the same parser under
/// another dialect.
export function phix() {
  return new LanguageSupport(phixLanguage, [
    phixLanguage.data.of({autocomplete: euphoriaCompletion})
  ])
}

export {parser}
