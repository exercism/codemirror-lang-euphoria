// The grammar tests prove the tree is right. These prove the things a tree is
// for: that the highlighter attaches tags to it, that the indenter knows where
// a body sits, and that a body folds. A styleTags entry naming a node that does
// not exist fails silently, and the only way to catch it is to highlight a
// document and look at the classes.

import {test} from "node:test"
import assert from "node:assert"
import {euphoria, euphoriaLanguage, phixLanguage} from "../dist/index.js"
import {highlightTree, tagHighlighter, tags as t} from "@lezer/highlight"
import {EditorState} from "@codemirror/state"
import {foldable, getIndentation} from "@codemirror/language"

const probe = tagHighlighter([
  {tag: t.arithmeticOperator, class: "arithmetic"},
  {tag: t.atom, class: "atom"},
  {tag: t.blockComment, class: "comment"},
  {tag: t.character, class: "character"},
  {tag: t.compareOperator, class: "compare"},
  {tag: t.controlKeyword, class: "controlKeyword"},
  {tag: t.controlOperator, class: "controlOperator"},
  {tag: t.definition(t.variableName), class: "definition"},
  {tag: t.definitionKeyword, class: "definitionKeyword"},
  {tag: t.definitionOperator, class: "assign"},
  {tag: t.derefOperator, class: "deref"},
  {tag: t.function(t.definition(t.variableName)), class: "routineDefinition"},
  {tag: t.function(t.propertyName), class: "methodCall"},
  {tag: t.function(t.standard(t.variableName)), class: "builtin"},
  {tag: t.function(t.variableName), class: "functionCall"},
  {tag: t.labelName, class: "labelName"},
  {tag: t.lineComment, class: "comment"},
  {tag: t.logicOperator, class: "logic"},
  {tag: t.modifier, class: "modifier"},
  {tag: t.moduleKeyword, class: "moduleKeyword"},
  {tag: t.namespace, class: "namespace"},
  {tag: t.number, class: "number"},
  {tag: t.operator, class: "operator"},
  {tag: t.operatorKeyword, class: "operatorKeyword"},
  {tag: t.propertyName, class: "propertyName"},
  {tag: t.special(t.string), class: "special"},
  {tag: t.standard(t.typeName), class: "builtinType"},
  {tag: t.string, class: "string"},
  {tag: t.typeName, class: "typeName"},
  {tag: t.variableName, class: "variableName"}
])

/// Every classified stretch of the document, as `class:text`.
function classes(doc: string, language = phixLanguage) {
  const tree = language.parser.parse(doc)
  const found: string[] = []
  highlightTree(tree, probe, (from, to, cls) => found.push(`${cls}:${doc.slice(from, to)}`))
  return found
}

function has(doc: string, ...wanted: string[]) {
  const found = classes(doc)
  for (const want of wanted)
    assert.ok(found.includes(want), `${want} missing from ${JSON.stringify(found)}`)
}

test("keywords are coloured by what they do", () => {
  has(
    "if a then\n    b()\nend if\n",
    "controlKeyword:if",
    "controlKeyword:then",
    "controlKeyword:end",
    "controlKeyword:if"
  )
})

test("a word that declares is not a word that branches", () => {
  has(
    "global function twice(integer x)\n    return x*2\nend function\n",
    "modifier:global",
    "definitionKeyword:function",
    "routineDefinition:twice",
    "controlKeyword:return"
  )
})

test("an include is a module keyword and its path is not an expression", () => {
  has("include std/math.e as m\n", "moduleKeyword:include", "special:std/math.e", "namespace:m")
})

test("a with clause is taken whole", () => {
  has("with define BITS64\n", "operatorKeyword:with", "modifier:define BITS64")
})

test("every comment spelling", () => {
  has(
    "-- one\n// two\n/* three */\n--/* four --*/\n#[ five #]\n",
    "comment:-- one",
    "comment:// two",
    "comment:/* three */",
    "comment:--/* four --*/",
    "comment:#[ five #]"
  )
})

test("literals", () => {
  has(
    'x = {255,#FF,0b1010,1.5e10,\'q\',"text",`raw`}\n',
    "number:255",
    "number:#FF",
    "number:0b1010",
    "number:1.5e10",
    "character:'q'",
    'string:"text"',
    "string:`raw`"
  )
})

test("a name is coloured by the part it plays", () => {
  has(
    "integer total = 0\ntotal = length(s)\nn = math:floor(x)\n",
    "builtinType:integer",
    "definition:total",
    "builtin:length",
    "namespace:math"
  )
})

test("a user type is a type where a declaration puts it", () => {
  has("my_colour c = red\n", "typeName:my_colour", "definition:c", "variableName:red")
})

test("a call is a call and a field is a property", () => {
  has("window.redraw(id)\ny = rect.left\n", "methodCall:redraw", "propertyName:left")
})

test("operators", () => {
  has(
    "x = a+b\ny = a<=b and not c\nz = one & two\nx += 1\n",
    "arithmetic:+",
    "compare:<=",
    "logic:and",
    "logic:not",
    "operator:&",
    "assign:+="
  )
})

test("the print statement is punctuation and so is the last index", () => {
  has("?s[$]\n", "controlOperator:?", "atom:$")
})

test("inline assembly is marked as another language", () => {
  has("#ilASM{ mov eax,1 }\n", "special:#ilASM{ mov eax,1 }")
})

test("a dialect leaves the other one's words alone", () => {
  const phixNames = classes("integer label = 1\n")
  assert.ok(phixNames.includes("definition:label"), JSON.stringify(phixNames))
  const euphoriaNames = classes("integer class = 1\n", euphoriaLanguage)
  assert.ok(euphoriaNames.includes("definition:class"), JSON.stringify(euphoriaNames))
})

function state(doc: string) {
  return EditorState.create({doc, extensions: [euphoria()]})
}

test("a body is indented and the word that closes it is not", () => {
  const s = state("function f()\n\n")
  assert.equal(getIndentation(s, s.doc.line(2).from), 2)
  const closing = state("function f()\n    x = 1\nend\n")
  assert.equal(getIndentation(closing, closing.doc.line(3).from), 0)
})

test("a branch that divides a body sits with the word that opened it", () => {
  const s = state("if a then\n    x = 1\nelse\n")
  assert.equal(getIndentation(s, s.doc.line(3).from), 0)
})

test("an argument list indents to its bracket", () => {
  const s = state("x = f(a,\n")
  assert.equal(getIndentation(s, s.doc.line(2).from), 6)
})

test("a routine folds from its first line to its end", () => {
  const s = state("function f()\n    return 1\nend function\n")
  const range = foldable(s, 0, s.doc.line(1).to)
  assert.deepEqual(range, {from: 12, to: 26})
})

test("the language says how a line is commented out", () => {
  const s = state("x = 1\n")
  assert.deepEqual(s.languageDataAt("commentTokens", 0)[0], {
    line: "--",
    block: {open: "/*", close: "*/"}
  })
})

test("a call through a namespace is coloured as a call", () => {
  has("map:put(m, 1, 2)\n", "namespace:map", "functionCall:put")
})
