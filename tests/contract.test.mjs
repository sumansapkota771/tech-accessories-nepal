// Checks every Supabase query in the app against the schema the migrations build:
// tables, columns, embedded relations, function names and parameters, and the
// column permissions signed-in users actually have.
import { test, before, after } from "node:test"
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { join, relative } from "node:path"
import { fileURLToPath } from "node:url"
import ts from "typescript"
import { createDb, rows } from "./helpers/db.mjs"

const ROOT = fileURLToPath(new URL("..", import.meta.url))
const COLUMN_METHODS = new Set(["eq", "neq", "gt", "gte", "lt", "lte", "like", "ilike", "is", "in", "order", "not", "contains"])

let db
const columns = new Map() // table -> Set of columns
const foreignKeys = [] // { name, table, column, target }
const functions = new Map() // name -> [{ args, required }]
const hiddenFromClients = new Map() // table -> Set of columns authenticated can't read

before(async () => {
  db = await createDb()
  for (const row of await rows(
    db,
    `SELECT table_name, column_name,
       has_column_privilege('authenticated', format('public.%I', table_name), column_name, 'SELECT') AS readable
     FROM information_schema.columns WHERE table_schema = 'public'`,
  )) {
    if (!columns.has(row.table_name)) columns.set(row.table_name, new Set())
    columns.get(row.table_name).add(row.column_name)
    if (!row.readable) {
      if (!hiddenFromClients.has(row.table_name)) hiddenFromClients.set(row.table_name, new Set())
      hiddenFromClients.get(row.table_name).add(row.column_name)
    }
  }
  foreignKeys.push(
    ...(await rows(
      db,
      `SELECT c.conname AS name, t.relname AS table, a.attname AS column, f.relname AS target
       FROM pg_constraint c
       JOIN pg_class t ON t.oid = c.conrelid
       JOIN pg_class f ON f.oid = c.confrelid
       JOIN pg_namespace n ON n.oid = f.relnamespace
       JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
       WHERE c.contype = 'f' AND n.nspname = 'public'`,
    )),
  )
  for (const row of await rows(
    db,
    `SELECT p.proname AS name, COALESCE(p.proargnames, '{}') AS names, p.pronargs AS total,
       p.pronargdefaults AS defaults,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') AS callable
     FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public'`,
  )) {
    const args = row.names.slice(0, row.total)
    const overloads = functions.get(row.name) ?? []
    overloads.push({ args, required: args.slice(0, row.total - row.defaults), callable: row.callable })
    functions.set(row.name, overloads)
  }
})
after(() => db.close())

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? sourceFiles(join(dir, entry.name))
      : /\.tsx?$/.test(entry.name)
        ? [join(dir, entry.name)]
        : [],
  )
}

// "a, b:rel!hint(c, d)" -> top-level items
function splitSelect(select) {
  const items = []
  let depth = 0
  let current = ""
  for (const char of select) {
    if (char === "(") depth++
    if (char === ")") depth--
    if (char === "," && depth === 0) {
      items.push(current)
      current = ""
    } else current += char
  }
  items.push(current)
  return items.map((item) => item.trim()).filter(Boolean)
}

function checkSelect(table, select, report, privileged) {
  for (const item of splitSelect(select)) {
    const embed = item.match(/^(?:(\w+)\s*:\s*)?(\w+)((?:\s*!\s*\w+)*)\s*\(([\s\S]*)\)$/)
    if (embed) {
      const [, , name, hintText, inner] = embed
      const hints = hintText.split("!").map((h) => h.trim()).filter((h) => h && h !== "inner" && h !== "left")
      if (!columns.has(name)) {
        report(`embeds unknown table "${name}" in "${table}"`)
        continue
      }
      let links = foreignKeys.filter(
        (fk) => (fk.table === table && fk.target === name) || (fk.table === name && fk.target === table),
      )
      if (hints.length) links = links.filter((fk) => hints.includes(fk.name) || hints.includes(fk.column))
      if (links.length === 0) report(`no foreign key links "${table}" to "${name}"`)
      if (links.length > 1) report(`"${table}" to "${name}" is ambiguous; name the constraint`)
      if (inner.trim() !== "count") checkSelect(name, inner, report, privileged)
      continue
    }
    if (item === "count") continue
    if (item === "*") {
      if (!privileged && hiddenFromClients.has(table)) report(`select("*") on "${table}", which has private columns`)
      continue
    }
    checkColumn(table, item.split(/::|->/)[0].split(":").pop().trim(), report, privileged)
  }
}

function checkColumn(table, column, report, privileged) {
  if (!columns.get(table)?.has(column)) report(`unknown column "${table}.${column}"`)
  else if (!privileged && hiddenFromClients.get(table)?.has(column)) report(`private column "${table}.${column}"`)
}

function analyse(file) {
  const text = readFileSync(file, "utf8")
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true)
  // Service-role code bypasses permissions.
  const privileged = text.includes("createServiceClient")
  const constants = new Map()
  const problems = []
  let checked = 0

  const literal = (node) =>
    node && ts.isStringLiteralLike(node) ? node.text : node && ts.isIdentifier(node) ? constants.get(node.text) : undefined

  const keysOf = (node) => {
    if (node && ts.isArrayLiteralExpression(node)) return node.elements.flatMap(keysOf)
    if (!node || !ts.isObjectLiteralExpression(node)) return []
    return node.properties.flatMap((p) => (p.name && !ts.isComputedPropertyName(p.name) ? [p.name.getText().replace(/["']/g, "")] : []))
  }

  // The methods chained after a from()/rpc() call.
  const chain = (call) => {
    const links = []
    let node = call
    while (ts.isPropertyAccessExpression(node.parent) && ts.isCallExpression(node.parent.parent)) {
      links.push({ method: node.parent.name.text, args: node.parent.parent.arguments })
      node = node.parent.parent
    }
    return links
  }

  const visit = (node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer && ts.isStringLiteralLike(node.initializer)) {
      constants.set(node.name.text, node.initializer.text)
    }
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
      const method = node.expression.name.text
      const target = literal(node.arguments[0])
      const line = source.getLineAndCharacterOfPosition(node.getStart()).line + 1
      const report = (message) => problems.push(`${relative(ROOT, file)}:${line} ${message}`)
      const isStorage = node.expression.expression.getText().endsWith(".storage")

      if (method === "from" && target && !isStorage && /supabase|service|admin|\bdb\b|createClient|createBrowserClient/i.test(node.expression.expression.getText())) {
        checked++
        if (!columns.has(target)) report(`unknown table "${target}"`)
        else {
          for (const link of chain(node)) {
            if (link.method === "select") checkSelect(target, literal(link.args[0]) ?? "*", report, privileged)
            else if (["insert", "update", "upsert"].includes(link.method)) {
              for (const key of keysOf(link.args[0])) if (!columns.get(target).has(key)) report(`writes unknown column "${target}.${key}"`)
              const conflict = link.args[1]?.getText().match(/onConflict:\s*["']([^"']+)["']/)
              if (conflict) for (const key of conflict[1].split(",")) checkColumn(target, key.trim(), report, true)
            } else if (COLUMN_METHODS.has(link.method)) {
              const column = literal(link.args[0])
              if (column && !column.includes(".") && !column.includes("->")) checkColumn(target, column, report, privileged)
            }
          }
        }
      }

      if (method === "rpc" && target) {
        checked++
        const overloads = functions.get(target)
        const given = keysOf(node.arguments[1])
        if (!overloads) report(`unknown function "${target}"`)
        else {
          const match = overloads.find((o) => given.every((k) => o.args.includes(k)) && o.required.every((k) => given.includes(k)))
          if (!match) report(`"${target}" does not take (${given.join(", ")})`)
          else if (!privileged && !match.callable) report(`signed-in users may not call "${target}"`)
        }
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return { problems, checked }
}

test("every query in the app matches the database", () => {
  const results = ["app", "components", "lib", "hooks"].flatMap((dir) => sourceFiles(join(ROOT, dir))).map(analyse)
  const problems = results.flatMap((r) => r.problems)
  const checked = results.reduce((sum, r) => sum + r.checked, 0)
  assert.ok(checked > 150, `only ${checked} queries found`)
  assert.deepEqual(problems, [], `\n${problems.join("\n")}\n`)
})
