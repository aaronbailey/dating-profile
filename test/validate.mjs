#!/usr/bin/env node
// Validates the vocabulary against itself: context.jsonld, vocab.ttl, SPEC.md and
// examples/ must all agree. Runs offline — the Schema.org term list is vendored in
// schemaorg-terms.json so that a typo'd term can be caught rather than silently
// absorbed by Schema.org's "@vocab".

import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const NS = 'https://w3id.org/dating-profile#'
const CONTEXT_URL = 'https://w3id.org/dating-profile/context.jsonld'
const SCHEMA_NS = 'https://schema.org/'

const errors = []
const warnings = []
const fail = (where, msg) => errors.push(`${where}: ${msg}`)
const warn = (where, msg) => warnings.push(`${where}: ${msg}`)

const read = (p) => readFileSync(join(ROOT, p), 'utf8')
const readJson = (p) => JSON.parse(read(p))

// ---------------------------------------------------------------- vocab.ttl

// Tolerant parser for the regular subset of Turtle this repo emits: one subject
// per block, block starts in column 0, predicates indented beneath it.
function parseVocab (ttl) {
  const body = ttl.replace(/^\s*#.*$/gm, '')
  const blocks = body.split(/\n(?=\S)/).filter((b) => b.trim())
  const terms = new Map()

  for (const block of blocks) {
    if (block.startsWith('@prefix')) continue
    const subject = block.match(/^(\S+)\s/)?.[1]
    if (!subject?.startsWith('dating:')) continue
    const name = subject.slice('dating:'.length)

    const strings = (pred) => {
      const m = block.match(new RegExp(`${pred}\\s+((?:"[^"]*"\\s*,\\s*)*"[^"]*")`))
      return m ? [...m[1].matchAll(/"([^"]*)"/g)].map((x) => x[1]) : []
    }
    const iris = (pred) => {
      const m = block.match(new RegExp(`${pred}\\s+((?:[\\w:]+\\s*,\\s*)*[\\w:]+)\\s*[;.]`))
      return m ? m[1].split(',').map((x) => x.trim()) : []
    }

    terms.set(name, {
      name,
      isProperty: /a\s+rdf:Property/.test(block),
      isClass: /a\s+rdfs:Class/.test(block),
      isAnnotation: /a\s+owl:AnnotationProperty/.test(block),
      deprecated: /owl:deprecated\s+true/.test(block),
      replacedBy: block.match(/dcterms:isReplacedBy\s+(\S+)\s*[;.]/)?.[1] ?? null,
      domains: iris('schema:domainIncludes'),
      ranges: iris('schema:rangeIncludes'),
      permitted: strings('dating:permittedValue'),
      closed: /dating:closedValues\s+true/.test(block)
    })
  }
  return terms
}

const vocab = parseVocab(read('vocab.ttl'))
const liveTerms = [...vocab.values()].filter((t) => !t.deprecated && !t.isAnnotation)
const liveProps = liveTerms.filter((t) => t.isProperty)

if (vocab.size === 0) fail('vocab.ttl', 'parsed zero terms — the parser and the file have diverged')

for (const t of vocab.values()) {
  if (t.deprecated && !t.replacedBy) {
    fail('vocab.ttl', `${t.name} is deprecated but has no dcterms:isReplacedBy`)
  }
  if (t.closed && t.permitted.length === 0) {
    fail('vocab.ttl', `${t.name} declares closedValues true but lists no permitted values`)
  }
}

// ------------------------------------------------------- schema.org term list

const schemaTerms = readJson('test/schemaorg-terms.json')
const schemaProps = new Set(schemaTerms.properties)
const schemaTypes = new Set(schemaTerms.types)
const isSchemaTerm = (t) => schemaProps.has(t) || schemaTypes.has(t)

// ------------------------------------------------------------ context.jsonld

const contextDoc = readJson('context.jsonld')['@context']

// A term whose definition shadows a Schema.org term of the same name is only safe
// inside a scoped context, where it cannot reach the Person node.
for (const [term, def] of Object.entries(contextDoc)) {
  if (term.startsWith('@') || typeof def === 'string' && !def.startsWith('dating:')) continue
  if (isSchemaTerm(term)) {
    fail('context.jsonld', `top-level term "${term}" shadows schema:${term} — scope it inside the property it belongs to`)
  }
}

if (contextDoc['@protected'] !== true) {
  warn('context.jsonld', '@protected is not set; a context merged after this one can silently redefine terms')
}

// Every term the context defines must exist in vocab.ttl, and vice versa.
function collectTermDefs (ctx, path = 'top level', out = []) {
  for (const [term, def] of Object.entries(ctx)) {
    if (term.startsWith('@')) continue
    const id = typeof def === 'string' ? def : def['@id']
    out.push({ term, id, path })
    if (typeof def === 'object' && def['@context']) {
      collectTermDefs(def['@context'], `scoped under "${term}"`, out)
    }
  }
  return out
}

const ctxDefs = collectTermDefs(contextDoc).filter((d) => d.id?.startsWith('dating:'))
const ctxNames = new Set()

for (const { term, id, path } of ctxDefs) {
  const name = id.slice('dating:'.length)
  ctxNames.add(name)
  const t = vocab.get(name)
  if (!t) fail('context.jsonld', `${path}: "${term}" maps to ${id}, which vocab.ttl does not define`)
  else if (t.deprecated) fail('context.jsonld', `${path}: "${term}" maps to deprecated ${id}`)
}

for (const t of liveTerms) {
  if (!ctxNames.has(t.name)) {
    fail('context.jsonld', `vocab.ttl defines dating:${t.name} but the context has no term for it`)
  }
}

// --------------------------------------------------------------- SPEC.md

const spec = read('SPEC.md')
const specProps = new Set([...spec.matchAll(/^\|\s*`([a-zA-Z]+)`\s*\|/gm)].map((m) => m[1]))

for (const t of liveProps) {
  if (!specProps.has(t.name)) fail('SPEC.md', `vocab.ttl defines dating:${t.name} but no SPEC table documents it`)
}
for (const name of specProps) {
  const t = vocab.get(name)
  if (!t) fail('SPEC.md', `documents "${name}", which vocab.ttl does not define`)
  else if (t.deprecated) fail('SPEC.md', `documents "${name}", which is deprecated`)
}

// Every controlled value in vocab.ttl should appear in the SPEC prose.
for (const t of liveProps) {
  for (const v of t.permitted) {
    if (!spec.includes(`\`${v}\``)) fail('SPEC.md', `does not list controlled value "${v}" of ${t.name}`)
  }
}

// --------------------------------------------------------------- expansion

// Minimal JSON-LD term resolution: enough to know which IRI every key in an
// example expands to, including property-scoped contexts.
function buildTermMap (ctxArray) {
  const map = new Map()
  const prefixes = new Map([['dating', NS], ['schema', SCHEMA_NS], ['xsd', 'http://www.w3.org/2001/XMLSchema#']])
  let vocabFallback = null

  for (const entry of [].concat(ctxArray)) {
    if (entry === 'https://schema.org' || entry === 'https://schema.org/') {
      vocabFallback = SCHEMA_NS
    } else if (entry === CONTEXT_URL) {
      for (const [term, def] of Object.entries(contextDoc)) {
        if (!term.startsWith('@')) map.set(term, def)
      }
    } else if (typeof entry === 'object') {
      for (const [k, v] of Object.entries(entry)) {
        if (typeof v === 'string' && /^https?:/.test(v)) prefixes.set(k, v)
        else if (!k.startsWith('@')) map.set(k, v)
      }
    } else {
      warn('example', `unrecognised @context entry ${JSON.stringify(entry)}`)
    }
  }
  return { map, prefixes, vocabFallback }
}

// Schema.org's hosted context still uses "@vocab": "http://schema.org/", so both
// spellings arrive in the wild and mean the same term.
const HTTP_SCHEMA_NS = 'http://schema.org/'
const normalize = (iri) =>
  iri?.startsWith(HTTP_SCHEMA_NS) ? SCHEMA_NS + iri.slice(HTTP_SCHEMA_NS.length) : iri

function resolve (key, ctx) {
  return normalize(resolveRaw(key, ctx))
}

function resolveRaw (key, { map, prefixes, vocabFallback }) {
  if (key.includes(':')) {
    const [pfx, rest] = key.split(':', 2)
    if (prefixes.has(pfx)) return prefixes.get(pfx) + rest
    if (/^https?:/.test(key)) return key
    return key
  }
  const def = map.get(key)
  if (def) {
    const id = typeof def === 'string' ? def : def['@id']
    if (id?.startsWith('dating:')) return NS + id.slice('dating:'.length)
    if (id?.startsWith('schema:')) return SCHEMA_NS + id.slice('schema:'.length)
    return id ?? key
  }
  return vocabFallback ? vocabFallback + key : null
}

const localName = (iri) => (iri?.startsWith(NS) ? iri.slice(NS.length) : null)

// Walks a node, resolving each key and recording the dating: statements found.
function walk (node, ctx, file, statements) {
  if (Array.isArray(node)) {
    for (const item of node) walk(item, ctx, file, statements)
    return
  }
  if (node === null || typeof node !== 'object') return

  const types = [].concat(node['@type'] ?? []).map((t) => resolve(t, ctx))

  for (const [key, value] of Object.entries(node)) {
    if (key === '_comment') continue
    if (key.startsWith('@')) {
      if (key === '@type') {
        for (const t of types) {
          const name = localName(t)
          if (name && !vocab.has(name)) fail(file, `@type ${t} is not defined in vocab.ttl`)
          else if (name && vocab.get(name).deprecated) fail(file, `@type ${t} is deprecated`)
          else if (t?.startsWith(SCHEMA_NS) && !schemaTypes.has(t.slice(SCHEMA_NS.length))) {
            fail(file, `@type "${t}" is not a Schema.org type`)
          }
        }
      }
      continue
    }

    const iri = resolve(key, ctx)
    if (iri === null) {
      fail(file, `term "${key}" resolves to nothing — no context defines it`)
      continue
    }

    const name = localName(iri)
    if (name) {
      const t = vocab.get(name)
      if (!t) fail(file, `uses dating:${name}, which vocab.ttl does not define`)
      else if (t.deprecated) {
        fail(file, `uses deprecated dating:${name}${t.replacedBy ? ` — use ${t.replacedBy}` : ''}`)
      } else {
        statements.push({ prop: t, value, types, file })
      }
    } else if (iri.startsWith(SCHEMA_NS)) {
      const term = iri.slice(SCHEMA_NS.length)
      if (!isSchemaTerm(term)) fail(file, `"${key}" is not a Schema.org term and nothing else defines it`)
    }

    // Descend, applying a property-scoped context if the term declares one.
    const def = ctx.map.get(key)
    const scoped = typeof def === 'object' ? def['@context'] : null
    let childCtx = ctx
    if (scoped) {
      childCtx = { ...ctx, map: new Map(ctx.map) }
      for (const [k, v] of Object.entries(scoped)) if (!k.startsWith('@')) childCtx.map.set(k, v)
    }
    walk(value, childCtx, file, statements)
  }
}

// ------------------------------------------------------------ example checks

const exampleFiles = readdirSync(join(ROOT, 'examples')).filter((f) => f.endsWith('.jsonld'))
if (exampleFiles.length === 0) fail('examples/', 'no examples found')

for (const file of exampleFiles) {
  const where = `examples/${file}`
  let doc
  try {
    doc = readJson(`examples/${file}`)
  } catch (e) {
    fail(where, `invalid JSON — ${e.message}`)
    continue
  }

  const ctx = buildTermMap(doc['@context'])
  const statements = []
  walk(doc['@graph'] ?? doc, ctx, where, statements)

  // Controlled values.
  for (const { prop, value } of statements) {
    if (!prop.closed || prop.permitted.length === 0) continue
    for (const v of [].concat(value)) {
      if (typeof v !== 'string') continue
      if (!prop.permitted.includes(v)) {
        fail(where, `${prop.name}: "${v}" is not a permitted value (${prop.permitted.join(', ')})`)
      }
    }
  }

  // Constraints must name a real property and use its permitted values.
  for (const { prop, value } of statements) {
    if (prop.name !== 'dealbreakers') continue
    for (const c of [].concat(value)) {
      if (typeof c === 'string') continue
      const target = c.constrainedProperty ?? c['dating:constrainedProperty']
      if (!target) {
        fail(where, 'a dealbreaker Constraint has no constrainedProperty')
        continue
      }
      const t = vocab.get(target)
      if (!t || t.deprecated) {
        fail(where, `Constraint targets "${target}", which is not a live vocabulary property`)
        continue
      }
      const listed = [].concat(c.requires ?? c['dating:requires'] ?? [], c.excludes ?? c['dating:excludes'] ?? [])
      if (listed.length === 0) fail(where, `Constraint on "${target}" has neither requires nor excludes`)
      if (t.closed) {
        for (const v of listed) {
          if (!t.permitted.includes(v)) {
            fail(where, `Constraint on "${target}" uses "${v}", not a permitted value (${t.permitted.join(', ')})`)
          }
        }
      }
    }
  }

  // Required shape of the profile node.
  const nodes = [].concat(doc['@graph'] ?? doc)
  const profile = nodes.find((n) => [].concat(n['@type'] ?? []).some((t) => resolve(t, ctx) === `${NS}DatingProfile`))
  if (!profile) {
    fail(where, 'no node is typed dating:DatingProfile')
    continue
  }

  const typeIris = [].concat(profile['@type']).map((t) => resolve(t, ctx))
  if (!typeIris.includes(`${SCHEMA_NS}ProfilePage`)) {
    fail(where, 'the DatingProfile node is not also typed schema:ProfilePage')
  }
  if (!profile.mainEntity) fail(where, 'the DatingProfile node has no mainEntity')
  else {
    const id = profile.mainEntity['@id']
    const person = nodes.find((n) => n['@id'] === id)
    if (!person) fail(where, `mainEntity points at ${id}, which is not in the graph`)
    else if (![].concat(person['@type']).includes('Person')) fail(where, 'mainEntity does not resolve to a Person')
  }

  if (!profile.dateModified) fail(where, 'the DatingProfile node has no dateModified')
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(profile.dateModified)) {
    fail(where, `dateModified "${profile.dateModified}" is not a full ISO 8601 date`)
  }

  // The seeking block should not repeat facts that belong on the profile.
  const seeking = profile.seeking ?? profile['dating:seeking']
  if (seeking) {
    for (const k of ['age', 'hasChildren', 'transgender']) {
      if (seeking[k] ?? seeking[`dating:${k}`]) fail(where, `seeking contains "${k}", which is a profile property`)
    }
  }
}

// ------------------------------------------------------------------ report

for (const w of warnings) console.warn(`warn  ${w}`)
for (const e of errors) console.error(`FAIL  ${e}`)

const counts = `${vocab.size} terms, ${exampleFiles.length} examples`
if (errors.length) {
  console.error(`\n${errors.length} error(s) across ${counts}.`)
  process.exit(1)
}
console.log(`ok    ${counts}, ${warnings.length} warning(s).`)
