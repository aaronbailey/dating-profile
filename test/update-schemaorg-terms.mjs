#!/usr/bin/env node
// Regenerates test/schemaorg-terms.json, the vendored list of Schema.org property
// and type names. It is vendored so that `npm test` runs offline; refresh it when
// Schema.org releases a new version.

import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const SOURCE = 'https://schema.org/version/latest/schemaorg-current-https.jsonld'
const OUT = join(dirname(fileURLToPath(import.meta.url)), 'schemaorg-terms.json')

const res = await fetch(SOURCE)
if (!res.ok) throw new Error(`${SOURCE} responded ${res.status}`)

const properties = new Set()
const types = new Set()

for (const node of (await res.json())['@graph']) {
  const id = node['@id'] ?? ''
  if (!id.startsWith('schema:')) continue
  const kinds = [].concat(node['@type'] ?? [])
  const name = id.slice('schema:'.length)
  if (kinds.includes('rdf:Property')) properties.add(name)
  else if (kinds.includes('rdfs:Class')) types.add(name)
}

writeFileSync(OUT, JSON.stringify({
  source: SOURCE,
  properties: [...properties].sort(),
  types: [...types].sort()
}, null, 0) + '\n')

console.log(`wrote ${properties.size} properties and ${types.size} types`)
