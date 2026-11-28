// These check which options the completion offers at a given place. The `|`
// in each snippet marks the cursor.

import {test} from "node:test"
import assert from "node:assert"
import {euphoria} from "../dist/index.js"
import {EditorState} from "@codemirror/state"
import {ensureSyntaxTree} from "@codemirror/language"
import {CompletionContext} from "@codemirror/autocomplete"
import type {CompletionResult, CompletionSource} from "@codemirror/autocomplete"

function complete(code: string, explicit = true) {
  const pos = code.indexOf("|")
  const doc = code.slice(0, pos) + code.slice(pos + 1)
  let state = EditorState.create({doc, selection: {anchor: pos}, extensions: [euphoria()]})
  // EditorState.create only parses for a short time. Finish the parse, then
  // take the state the finished tree belongs to.
  ensureSyntaxTree(state, state.doc.length, 5000)
  state = state.update({}).state
  const context = new CompletionContext(state, pos, explicit)
  const sources = state.languageDataAt<CompletionSource>("autocomplete", pos)
  const labels: string[] = []
  for (const source of sources) {
    const result = source(context) as CompletionResult | null
    if (result) for (const option of result.options) labels.push(option.label)
  }
  return labels
}

function offers(code: string, ...labels: string[]) {
  const found = complete(code)
  for (const label of labels)
    assert.ok(found.includes(label), `${label} not offered in ${JSON.stringify(code)}: ${found.join(", ")}`)
}

function omits(code: string, ...labels: string[]) {
  const found = complete(code)
  for (const label of labels) assert.ok(!found.includes(label), `${label} offered in ${JSON.stringify(code)}`)
}

const program = `include std/math.e

constant LIMIT = 10
enum RED, GREEN

function square(integer n)
    integer result = n * n
    return result
end function

procedure show(sequence items)
    for i = 1 to length(items) do
        atom item = items[i]
        |
    end for
    |
end procedure

|
`

function at(n: number) {
  let index = -1
  for (let i = 0; i <= n; i++) index = program.indexOf("|", index + 1)
  return program.slice(0, index).replace(/\|/g, "") + "|" + program.slice(index + 1).replace(/\|/g, "")
}

test("keywords, types and built-in routines", () => {
  offers("pu|", "puts", "printf", "procedure", "sequence", "integer", "length", "append")
})

test("snippets", () => {
  const found = complete("f|")
  assert.ok(found.filter(label => label == "for").length >= 2)
  assert.ok(found.includes("function"))
})

test("common standard library routines", () => {
  offers("x = j|", "join", "reverse", "sort", "upper", "trim", "to_integer", "is_even", "test_equal", "TRUE")
})

test("routines from an included library", () => {
  omits("x = |", "new_from_kvpairs")
  offers("include std/map.e\nx = n|", "new_from_kvpairs", "put", "nested_get")
})

test("names after a namespace", () => {
  const found = complete("include std/map.e\nmap m = map:|")
  assert.ok(found.includes("put") && found.includes("new"))
  assert.ok(!found.includes("puts"), "a namespace offers only its own names")
  offers("x = stdseq:|", "join", "remove_all")
  offers("include std/regex.e as re\nx = re:|", "matches", "find_replace")
})

test("standard library paths after include", () => {
  offers("include |", "std/sequence.e", "std/math.e", "std/map.e")
  offers("include std/ma|", "std/math.e")
})

test("names declared in the file, where they are in scope", () => {
  const inLoop = complete(at(0))
  for (const name of ["i", "item", "items", "square", "show", "LIMIT", "RED", "GREEN"])
    assert.ok(inLoop.includes(name), `${name} not offered in the loop`)
  assert.ok(!inLoop.includes("result"), "a local of another routine is offered")
  assert.ok(!inLoop.includes("n"), "a parameter of another routine is offered")

  const afterLoop = complete(at(1))
  assert.ok(afterLoop.includes("items"))
  assert.ok(!afterLoop.includes("i") && !afterLoop.includes("item"), "loop names are offered after the loop")

  const top = complete(at(2))
  assert.ok(top.includes("square") && top.includes("LIMIT"))
  assert.ok(!top.includes("items"), "a parameter is offered outside its routine")
})

test("a variable is offered after its declaration", () => {
  offers("integer a = 1\nx = |", "a")
  omits("x = |\ninteger later = 1", "later")
  offers("x = sq|\nfunction square(integer n)\n    return n * n\nend function", "square")
})

test("names unpacked from a sequence", () => {
  offers("sequence {first, second} = {1, 2}\nx = |", "first", "second")
})

test("an enum type and its members", () => {
  offers("enum type colour RED, GREEN end type\ncolour c = |", "colour", "RED", "GREEN")
})

test("nothing inside strings or comments", () => {
  assert.deepStrictEqual(complete('puts(1, "pu|")'), [])
  assert.deepStrictEqual(complete("-- pu|"), [])
})

test("nothing while naming something new", () => {
  assert.deepStrictEqual(complete("integer coun|"), [])
  assert.deepStrictEqual(complete("function squ|"), [])
})

test("typing a word opens the list without asking", () => {
  const found = complete("x = len|", false)
  assert.ok(found.includes("length"))
  assert.deepStrictEqual(complete("x = |", false), [])
})
