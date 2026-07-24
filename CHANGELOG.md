# Changelog

All notable changes to the Dating Profile Vocabulary. This project follows semantic versioning. While at `0.x`, breaking changes ship as minor versions.

Retired IRIs are never reused for a different meaning and are never deleted from [`vocab.ttl`](vocab.ttl) — they stay, marked `owl:deprecated`, with a `dcterms:isReplacedBy` pointer.

## 0.2.0 — 2026-07-24

The first review pass over 0.1.0. Several properties are renamed or moved; see [Migration](#migration-from-010) below.

### Added

- **[`vocab.ttl`](vocab.ttl)** — an RDFS/OWL ontology defining every class and property with domains, ranges, and controlled values. The namespace previously resolved to a landing page with no machine-readable definition behind it. This file is now the source of truth; `SPEC.md` is its prose rendering.
- **`Constraint`** class, with `constrainedProperty`, `requires`, `excludes`, and `unknownSatisfies` — makes `dealbreakers` machine-evaluable.
- **`relationshipStructure`** — split out of `relationshipIntent`, which mixed two orthogonal axes.
- **`transgender`** — an optional boolean, replacing the trans status folded into the gender enum.
- **`withinDistance`** — a search radius, so `location` can actually be matched.
- **`Pet`** class, so pets are a typed node rather than an anonymous object.
- **A test suite** (`npm test`, no dependencies) that checks the ontology, context, spec, and examples against each other.
- **Privacy and safety** guidance in the spec, and a matching algorithm precise enough to implement.
- **`context-0.1.0.jsonld`** — a frozen copy of the 0.1.0 context for publishers who want to pin.

### Changed

- **`context.jsonld` is now usable.** In 0.1.0 nothing referenced it, and merging it with Schema.org would have silently redefined `gender`, `location`, and `contactPoint` on the `Person` node. Preference-only terms now live in property-scoped contexts, and the context is `@protected`, so a context merged after it raises an error instead of quietly changing meaning.
- **`dating:seeking`** no longer declares `"@type": "@id"`, which wrongly implied its value was an IRI reference rather than an embedded node.
- **`genderIdentity` values** are now `man`, `woman`, `non-binary`, `agender`, `genderfluid`. The 0.1.0 enum (`cis-male`, `trans-male`, …) meant a trans person could not use the controlled vocabulary without publishing their trans status.
- **`openToPartnersWithChildren`** moved from the profile into `seeking`, where the other preferences live.
- **`location`** takes a `Place` with `schema:geo` or `schema:address`. Plain text still parses but is not matchable. Omitting it means anywhere; the magic string `"anywhere"` is gone.
- **`dealbreakers`** take `Constraint` objects. Plain strings still parse, but consumers must not filter on them.
- **`strict`** is documented as applying only to the `ageRange` node. 0.1.0 said "or other preference values", which was unimplementable — a JSON-LD string literal cannot carry a property.
- **`schema:dateModified`** is required, as a full ISO 8601 date. Every 0.1.0 example already used it, but the spec never mentioned it, and the values were year-month.
- **Matching is specified as mutual** in both directions, with defined behaviour for undecidable tests rather than a one-line rule.

### Deprecated

| Retired | Use instead |
| --- | --- |
| `dating:pronouns` | `schema:pronouns` — Schema.org added it after 0.1.0 was written |
| `dating:contactPoint` | `schema:contactPoint` on the `Person`; social links via `schema:sameAs` |
| `dating:gender` | `dating:genderIdentity`, the same term used on the profile |

### Migration from 0.1.0

The full mapping table is in [SPEC.md](SPEC.md#migrating-from-010). In short:

```diff
-"dating:pronouns": "he/him/his",                              (on the profile)
+"pronouns": "he/him/his",                                     (on the Person)
-"dating:genderIdentity": "cis-male",
+"genderIdentity": "man",
-"dating:relationshipIntent": ["long-term", "monogamous"],
+"relationshipIntent": ["long-term"],
+"relationshipStructure": ["monogamous"],
-"dating:seeking": { "dating:gender": "cis-male" }
+"seeking": { "genderIdentity": ["man"] }
```

Consumers reading 0.1.0 profiles should apply that table in reverse: treat `monogamous`/`non-monogamous` found in `relationshipIntent` as `relationshipStructure`, map the `cis-`/`trans-` gender values onto the new enum, and read text-valued `location` as an unmatchable hint.

### Known gaps

- `https://w3id.org/dating-profile` does not content-negotiate: requesting `text/turtle` returns the HTML landing page rather than `vocab.ttl`. Fixing this needs a change to the redirect rules in the [w3id.org](https://github.com/perma-id/w3id.org) repository.
- Soft preferences exist only on `ageRange`. If the `strict` idea generalises, it belongs on `Constraint`.

## 0.1.0

Initial draft: spec, JSON-LD context, and three example profiles.
