// The parse specs. A file named after a dialect is read by that dialect alone;
// everything else is read by both, because a construct neither language
// disagrees about should not quietly become one dialect's.

import {euphoriaLanguage, phixLanguage} from "../dist/index.js"
import {fileTests} from "@lezer/generator/test"
import {readdirSync, readFileSync} from "fs"
import {fileURLToPath} from "url"
import {dirname, join} from "path"
import {test} from "node:test"

const here = dirname(fileURLToPath(import.meta.url))

const dialects = {euphoria: euphoriaLanguage.parser, phix: phixLanguage.parser}

for (const file of readdirSync(here).filter(f => f.endsWith(".txt"))) {
  const contents = readFileSync(join(here, file), "utf8")
  const only = Object.keys(dialects).find(name => file.startsWith(name))
  for (const [name, parser] of Object.entries(dialects)) {
    if (only && only != name) continue
    for (const spec of fileTests(contents, file))
      test(`${name} ${file}: ${spec.name}`, () => spec.run(parser))
  }
}
