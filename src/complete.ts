import {syntaxTree} from "@codemirror/language"
import {
  Completion,
  CompletionContext,
  CompletionResult,
  CompletionSource,
  completeFromList,
  snippetCompletion
} from "@codemirror/autocomplete"
import {SyntaxNode} from "@lezer/common"
import {EditorState, Text} from "@codemirror/state"
import {libraries, type Library} from "./libraries.js"

/// Snippets for the constructs people type most: the three kinds of routine,
/// conditionals, the loops, `switch`, `include` and `enum`.
export const snippets: readonly Completion[] = [
  snippetCompletion("function ${name}(${params})\n\t${}\n\treturn ${result}\nend function", {
    label: "function", detail: "definition", type: "keyword"
  }),
  snippetCompletion("procedure ${name}(${params})\n\t${}\nend procedure", {
    label: "procedure", detail: "definition", type: "keyword"
  }),
  snippetCompletion("type ${name}(object ${x})\n\treturn ${condition}\nend type", {
    label: "type", detail: "definition", type: "keyword"
  }),
  snippetCompletion("if ${condition} then\n\t${}\nend if", {
    label: "if", detail: "block", type: "keyword"
  }),
  snippetCompletion("if ${condition} then\n\t${}\nelse\n\t${}\nend if", {
    label: "if", detail: "/ else block", type: "keyword"
  }),
  snippetCompletion("if ${condition} then\n\t${}\nelsif ${condition} then\n\t${}\nelse\n\t${}\nend if", {
    label: "if", detail: "/ elsif / else block", type: "keyword"
  }),
  snippetCompletion("for ${i} = ${1} to ${n} do\n\t${}\nend for", {
    label: "for", detail: "loop", type: "keyword"
  }),
  snippetCompletion("for ${i} = ${n} to ${1} by -1 do\n\t${}\nend for", {
    label: "for", detail: "loop counting down", type: "keyword"
  }),
  snippetCompletion("for ${i} = 1 to length(${s}) do\n\t${}\nend for", {
    label: "for", detail: "loop over a sequence", type: "keyword"
  }),
  snippetCompletion("while ${condition} do\n\t${}\nend while", {
    label: "while", detail: "loop", type: "keyword"
  }),
  snippetCompletion("loop do\n\t${}\n\tuntil ${condition}\nend loop", {
    label: "loop", detail: "until loop", type: "keyword"
  }),
  snippetCompletion("switch ${value} do\n\tcase ${1} then\n\t\t${}\n\tcase else\n\t\t${}\nend switch", {
    label: "switch", detail: "statement", type: "keyword"
  }),
  snippetCompletion("enum ${A}, ${B}", {label: "enum", detail: "constants", type: "keyword"}),
  snippetCompletion("include std/${sequence}.e", {label: "include", detail: "a standard library", type: "keyword"})
]

// OpenEuphoria's reserved words, from include/euphoria/keywords.e.
const keywords: Completion[] = (
  "and as break by case constant continue deprecate do else elsedef elsif " +
  "elsifdef end entry enum exit export fallthru for function global goto if " +
  "ifdef include label loop namespace not or override procedure public retry " +
  "return routine switch then to type until while with without xor"
)
  .split(" ")
  .map(label => ({label, type: "keyword"}))

const types: Completion[] = ["atom", "integer", "object", "sequence"].map(label => ({
  label, type: "type", detail: "built-in"
}))

// The routines the interpreter provides, from include/euphoria/keywords.e.
const builtins: Completion[] = (
  "abort and_bits append arctan c_func c_proc call call_func call_proc " +
  "clear_screen close command_line compare cos date delete delete_routine " +
  "equal find floor get_key getc getenv gets hash head include_paths insert " +
  "length log machine_func machine_proc match mem_copy mem_set not_bits open " +
  "option_switches or_bits peek peek2s peek2u peek4s peek4u peek8s peek8u " +
  "peek_longs peek_longu peek_pointer peeks peek_string pixel platform poke " +
  "poke2 poke4 poke8 poke_long poke_pointer position power prepend print " +
  "printf puts rand remainder remove repeat replace routine_id sin sizeof " +
  "splice sprintf sqrt system system_exec tail tan task_clock_start " +
  "task_clock_stop task_create task_list task_schedule task_self task_status " +
  "task_suspend task_yield time trace xor_bits"
)
  .split(" ")
  .map(label => ({label, type: "function", detail: "built-in"}))

function libraryOptions(library: Library): Completion[] {
  const detail = library.path
  return [
    ...library.routines.map(label => ({label, type: "function", detail})),
    ...library.types.map(label => ({label, type: "type", detail})),
    ...library.constants.map(label => ({label, type: "constant", detail}))
  ]
}

// A name a library shares with the runtime or with another library is offered
// once, by whichever comes first. Snippets are kept, because several share a
// label such as `for`.
function unique(options: readonly Completion[]) {
  const seen = new Set<string>()
  return options.filter(option => {
    if (option.apply) return true
    const key = option.label + "/" + option.type
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

const commonLibraries = libraries.filter(library => library.common)

const fixedOptions = unique([
  ...snippets,
  ...keywords,
  ...types,
  ...builtins,
  ...commonLibraries.flatMap(libraryOptions)
])

// Nothing is offered inside these nodes. A string or a comment is prose, and
// a DeclaredName or RoutineName is a new name being typed.
const dontComplete = [
  "String", "Character", "HexString", "LineComment", "BlockComment", "AssemblyBlock",
  "DeclaredName", "RoutineName", "LabelName", "ArgumentName", "WithBody", "IncludePath",
  "PropertyName", "."
]

const identifier = /^[A-Za-z_¡-￿][\w¡-￿]*$/

// A library's routines are offered without a namespace once the file includes
// it. The common ones are offered either way, because a solution often calls
// a routine before its include line is written.
function includedLibraries(state: EditorState) {
  const found: {library: Library, alias: string | null}[] = []
  const text = state.doc.toString()
  const include = /^[ \t]*(?:public[ \t]+|export[ \t]+)?include[ \t]+(std[\/\\][\w\/\\]+\.e)(?:[ \t]+as[ \t]+(\w+))?/gm
  for (let match; (match = include.exec(text)); ) {
    const path = match[1].replace(/\\/g, "/")
    const library = libraries.find(library => library.path == path)
    if (library) found.push({library, alias: match[2] || null})
  }
  return found
}

function libraryForNamespace(state: EditorState, namespace: string) {
  for (const {library, alias} of includedLibraries(state))
    if (alias == namespace) return library
  return libraries.find(library => library.namespace == namespace) || null
}

const fromList = completeFromList(fixedOptions)

/// Keywords, snippets, the built-in types and routines, and the routines and
/// constants of the standard libraries. After `include` it offers the
/// standard library paths, and after `namespace:` the names in that library.
export const euphoriaCompletion: CompletionSource = (context: CompletionContext) => {
  const line = context.state.doc.lineAt(context.pos)
  const before = line.text.slice(0, context.pos - line.from)

  const include = /^\s*(?:public\s+|export\s+)?include\s+([\w\/\\.]*)$/.exec(before)
  if (include) {
    return {
      from: context.pos - include[1].length,
      options: libraries.map(library => ({label: library.path, type: "namespace"})),
      validFor: /^[\w\/\\.]*$/
    }
  }
  const inner = syntaxTree(context.state).resolveInner(context.pos, -1)
  if (dontComplete.includes(inner.name)) return null

  const qualified = /\b([A-Za-z_]\w*):(\w*)$/.exec(before)
  if (qualified) {
    const library = libraryForNamespace(context.state, qualified[1])
    if (library) {
      return {
        from: context.pos - qualified[2].length,
        options: libraryOptions(library),
        validFor: /^\w*$/
      }
    }
  }

  const result = fromList(context) as CompletionResult | null
  const extra = includedLibraries(context.state)
    .map(({library}) => library)
    .filter(library => !library.common)
  if (!extra.length) return result
  const word = context.matchBefore(/\w*/)
  if (!result && (!word || (word.from == word.to && !context.explicit))) return null
  return {
    from: result ? result.from : word!.from,
    options: unique([...(result ? result.options : []), ...extra.flatMap(libraryOptions)]),
    validFor: /^\w*$/
  }
}

// The nodes that hold their own names. Euphoria scopes a variable to the
// routine or block it is declared in.
const scopeNodes = new Set([
  "Script", "RoutineDefinition", "ForStatement", "WhileStatement", "LoopStatement",
  "DoStatement", "IfStatement", "IfdefStatement", "SwitchStatement", "CaseClause",
  "DefaultClause", "ElseClause", "TryStatement", "ClassDefinition", "StructDefinition"
])

function names(doc: Text, scope: SyntaxNode, pos: number): Completion[] {
  const options: Completion[] = []
  const add = (node: SyntaxNode | null, type: string) => {
    if (node) options.push({label: doc.sliceString(node.from, node.to), type})
  }
  // The names unpacked by `integer {a, b} = f()`, which may nest.
  const unpacked = (node: SyntaxNode) => {
    for (let child = node.firstChild; child; child = child.nextSibling) {
      if (child.name == "VariableName" || child.name == "DeclaredName") add(child, "variable")
      else if (child.name == "Sequence" || child.name == "TypedElement") unpacked(child)
    }
  }
  const declarators = (node: SyntaxNode, type: string) => {
    for (const declarator of node.getChildren("Declarator")) {
      const first = declarator.firstChild
      if (first?.name == "DeclaredName") add(first, type)
      else if (first?.name == "Sequence") unpacked(first)
    }
  }

  // The names a block introduces in its header: a routine's parameters, a
  // loop's variable and the name a `catch` binds.
  if (scope.name == "RoutineDefinition") {
    for (const parameter of scope.getChild("Parameters")?.getChildren("Parameter") || [])
      add(parameter.getChild("DeclaredName"), "variable")
  } else if (scope.name == "ForStatement" || scope.name == "TryStatement") {
    for (const name of scope.getChildren("DeclaredName")) add(name, "variable")
  }

  for (let child = scope.firstChild; child; child = child.nextSibling) {
    switch (child.name) {
      case "RoutineDefinition":
      case "ForwardDeclaration": {
        // A routine can be called from anywhere in the file, even above it.
        const kind = child.getChild("type") ? "type" : "function"
        add(child.getChild("RoutineName"), kind)
        break
      }
      case "ClassDefinition":
      case "StructDefinition":
        add(child.getChild("TypeName"), "class")
        break
      // A variable or constant exists from the line that declares it.
      case "VariableDeclaration":
        if (child.from < pos) declarators(child, "variable")
        break
      case "ConstantDeclaration":
        if (child.from < pos) declarators(child, "constant")
        break
      case "EnumDeclaration":
        if (child.from < pos) {
          add(child.getChild("TypeName"), "type")
          declarators(child, "constant")
        }
        break
    }
  }
  return options
}

/// Completes the names declared in the file (routines, types, variables,
/// constants, enum members and parameters) where they are in scope.
export const localCompletionSource: CompletionSource = context => {
  const tree = syntaxTree(context.state)
  const inner = tree.resolveInner(context.pos, -1)
  if (dontComplete.includes(inner.name)) return null
  const word = context.matchBefore(/[A-Za-z_¡-￿][\w¡-￿]*/)
  if (!word && !context.explicit) return null
  // A name after `ns:` belongs to that namespace.
  const charBefore = context.state.sliceDoc((word ? word.from : context.pos) - 1, word ? word.from : context.pos)
  if (charBefore == ":" || charBefore == ".") return null
  let options: Completion[] = []
  for (let node: SyntaxNode | null = inner; node; node = node.parent)
    if (scopeNodes.has(node.name)) options = options.concat(names(context.state.doc, node, context.pos))
  return {
    from: word ? word.from : context.pos,
    options: unique(options),
    validFor: identifier
  }
}
