# Dating Profile Vocabulary — Specification

**Version 0.2.0 (draft)**
Namespace: `https://w3id.org/dating-profile#`
Suggested prefix: `dating`
Context: `https://w3id.org/dating-profile/context.jsonld`
Ontology: [`vocab.ttl`](vocab.ttl) — the machine-readable source of truth for this document

This vocabulary extends [Schema.org](https://schema.org) with the fields a typical dating app collects — identity, lifestyle, family intent, and partner preferences — so dating profiles published on independent websites can be discovered, indexed, and matched without a centralized platform.

> **0.2.0 renames and moves properties published in 0.1.0.** If you already publish a profile, see [Migrating from 0.1.0](#migrating-from-010). Nothing is silently reinterpreted: every retired IRI is still defined in `vocab.ttl` and marked deprecated.

## Usage

Publish a JSON-LD block on your profile page. Use standard Schema.org properties wherever they exist and this namespace for the dating-specific fields. Declare the profile node as both Schema.org `ProfilePage` (which search engines understand today) and `DatingProfile` (which dating-aware consumers can query for), with `schema:mainEntity` pointing at the Schema.org `Person` being profiled.

Free text is for humans; the controlled values below are for machines. Use the controlled values where they're defined so profiles stay filterable across sites — every controlled value is lowercase and hyphen-separated.

### Authoring styles

Two styles are supported. They produce identical RDF; pick one per document.

**Bare terms** — reference the hosted context, then write unprefixed property names:

```json
"@context": ["https://schema.org", "https://w3id.org/dating-profile/context.jsonld"],
"age": 42,
"seeking": { "@type": "PartnerPreferences", "genderIdentity": ["man"] }
```

**Prefixed** — declare the namespace inline and write every vocabulary term out. Nothing is dereferenced at parse time, which suits publishers who don't want a runtime dependency on a remote context:

```json
"@context": ["https://schema.org", { "dating": "https://w3id.org/dating-profile#" }],
"dating:age": 42,
"dating:seeking": { "@type": "dating:PartnerPreferences", "dating:genderIdentity": ["man"] }
```

List `https://schema.org` **first**. The hosted context is `@protected`, so a context merged after it that redefines a term raises a JSON-LD error rather than silently changing what your properties mean.

Three preference terms — `location`, `strict`, and the `Constraint` properties — are defined in *property-scoped* contexts rather than at the top level, because `location` would otherwise shadow `schema:location` on the `Person`. This is invisible when authoring: they simply work inside `seeking` and are undefined outside it.

## Classes

| Class | Description |
| --- | --- |
| `DatingProfile` | A dating profile page. Declared alongside Schema.org `ProfilePage`. |
| `PartnerPreferences` | What the person is seeking — the value of `seeking`. |
| `Constraint` | A machine-evaluable condition on a candidate, used in `dealbreakers`. |
| `Pet` | An animal living with the person. |

## DatingProfile properties

| Property | Type | Values / Notes |
| --- | --- | --- |
| `age` | Integer | Age in whole years at `schema:dateModified`. Preferred over `schema:birthDate` for privacy. |
| `genderIdentity` | Text | Recommended: `man`, `woman`, `non-binary`, `agender`, `genderfluid`. Free text welcome. Does not encode trans status. |
| `transgender` | Boolean | Optional, and safe to omit — see [Privacy and safety](#privacy-and-safety). Absence means nothing. |
| `sexualOrientation` | Text | Recommended: `gay`, `lesbian`, `straight`, `bisexual`, `pansexual`, `asexual`, `queer`. Free text welcome. |
| `relationshipStatus` | Text | One of: `single`, `partnered`, `married`, `divorced`, `widowed`, `separated` |
| `relationshipIntent` | Text array | Timeline only. Any of: `casual`, `dating`, `long-term`, `marriage`, `friendship` |
| `relationshipStructure` | Text array | Structure only. Any of: `monogamous`, `non-monogamous`, `polyamorous`, `open`, `relationship-anarchy`, `undecided` |
| `hasChildren` | Boolean | A boolean rather than `schema:children`, which would publish data about minors. |
| `wantsChildren` | Text | One of: `yes`, `no`, `open`, `someday` |
| `pets` | `Pet` array | Each with `species` and `schema:name` |
| `species` | Text | On `Pet`. Plain language: `dog`, `cat`, `horse`. |
| `smoking` | Text | One of: `never`, `rarely`, `socially`, `regularly` |
| `drinking` | Text | One of: `never`, `rarely`, `socially`, `regularly` |
| `drugs` | Text | One of: `never`, `rarely`, `socially`, `regularly` |
| `spirituality` | Text | Free text. Common values: `spiritual-not-religious`, `christian`, `jewish`, `muslim`, `hindu`, `buddhist`, `agnostic`, `atheist`, `secular` |
| `interests` | Text array | Free text. A ranking signal, never a filter. |
| `seeking` | `PartnerPreferences` | What you're looking for |

`schema:dateModified` is **required** on the profile node, as a full ISO 8601 date (`2026-07-24`, not `2026-07`). Consumers use it to decide whether a profile is still live, and `age` cannot be recomputed without it — see [Freshness](#freshness).

### What belongs on the Person, not here

| Property | Notes |
| --- | --- |
| `schema:name`, `schema:image` | Name and profile photos |
| `schema:pronouns` | e.g. `he/him/his`, `she/her/hers`, `they/them/theirs`. Schema.org added this property; do not mint your own. |
| `schema:height`, `schema:weight` | As `QuantitativeValue` with metric unit codes `CMT`, `KGM` |
| `schema:homeLocation` | Where you live, as a `Place`. Add `schema:geo` to make distance matching work. |
| `schema:contactPoint` | `ContactPoint` objects — how to reach you |
| `schema:sameAs` | Social and fediverse profiles. This is the idiomatic home for them, not `contactPoint`. |
| `schema:knowsLanguage` | Languages you speak |

Do not also publish `schema:gender` alongside `genderIdentity`. Two properties for one fact drift apart, and they use different value spaces. If a legacy profile carries both, consumers MUST prefer `genderIdentity`.

## PartnerPreferences properties

The `seeking` block — what dating apps call filters. This is what makes a profile *matchable* rather than just descriptive.

| Property | Type | Values / Notes |
| --- | --- | --- |
| `genderIdentity` | Text array | Same values as on the profile. Omit entirely to express no preference. |
| `sexualOrientation` | Text array | Same values as on the profile |
| `relationshipStatus` | Text array | Same values as on the profile; usually `single` |
| `relationshipIntent` | Text array | Same values as on the profile |
| `relationshipStructure` | Text array | Same values as on the profile |
| `ageRange` | QuantitativeValue | `schema:minValue` and `schema:maxValue` in years; add `strict` to soften it |
| `strict` | Boolean | On the `ageRange` node only. `false` marks a soft preference. Defaults to `true`. |
| `openToPartnersWithChildren` | Boolean | Whether you'll consider a partner who has children |
| `location` | `Place` array | Where you're looking. Give `schema:geo` or `schema:address` so distance can be computed. Omit entirely to mean anywhere. |
| `withinDistance` | QuantitativeValue | Radius around `location`, with a length `unitCode` such as `KMT` or `SMI` |
| `openToLongDistance` | Boolean | Whether you'll consider partners outside `location` |
| `qualities` | Text array | Traits you're drawn to. A ranking signal, never a filter. |
| `dealbreakers` | `Constraint` array | Hard conditions. Plain strings are tolerated but are not machine-actionable. |

`strict` applies **only** to the `ageRange` node. A JSON-LD string literal cannot carry a property, so there is nowhere to hang it on the text-valued preferences; express a hard condition on those with a `Constraint` instead.

## Constraint properties

`dealbreakers` in 0.1.0 were free text — `"doesn't want kids"` — which the spec called a hard filter but no consumer could evaluate. A `Constraint` names a property and the values that pass.

| Property | Type | Values / Notes |
| --- | --- | --- |
| `constrainedProperty` | Text | A term name from this vocabulary, e.g. `smoking` |
| `requires` | Text array | The candidate's value must be one of these |
| `excludes` | Text array | The candidate's value must not be any of these |
| `unknownSatisfies` | Boolean | Whether a candidate that omits the property passes. Defaults to `false`. |

```json
"dealbreakers": [
    { "@type": "Constraint", "constrainedProperty": "wantsChildren", "requires": ["yes", "someday", "open"] },
    { "@type": "Constraint", "constrainedProperty": "smoking", "requires": ["never"], "unknownSatisfies": true }
]
```

Not everything reduces to a constraint. `"significant financial debt"` has no property to point at, so it stays a plain string in the same array — consumers MUST NOT filter on string entries and SHOULD show them to human readers.

## Consuming profiles

A consumer (crawler, directory, matchmaking agent) should:

1. Look for JSON-LD nodes typed `dating:DatingProfile` in any script block on the page. Nodes sharing an `@id` merge across blocks.
2. Resolve `schema:mainEntity` to the Schema.org `Person` for name, photos, pronouns, location, and stats.
3. Treat unknown properties as ignorable — publishers may extend profiles with their own fields.
4. Treat `interests` and `qualities` as ranking signals only, never filters.
5. Treat `http://schema.org/` and `https://schema.org/` IRIs as the same term. Schema.org's hosted context still declares `"@vocab": "http://schema.org/"`, so a profile written against `"@context": "https://schema.org"` expands its Schema.org properties to **http** IRIs, while this vocabulary's `vocab.ttl` refers to them as **https**. Both spellings mean the same property; a consumer that matches on only one will silently drop half the data it is given.

### Matching

A candidate C **satisfies** the preferences P of profile A when every one of these holds. An absent preference is not a preference: it imposes no condition.

1. If `P.genderIdentity` is present, `C.genderIdentity` is one of its values. Consumers MUST NOT consult `transgender` here: `woman` matches every woman.
2. If `P.sexualOrientation`, `P.relationshipStatus`, `P.relationshipIntent`, or `P.relationshipStructure` is present, it shares at least one value with C's corresponding property.
3. If `P.ageRange` is present and its `strict` is not `false`, `C.age` falls within `minValue`–`maxValue` inclusive. When `strict` is `false`, distance outside the range is a ranking penalty, not a rejection.
4. If `P.openToPartnersWithChildren` is `false`, `C.hasChildren` is not `true`.
5. If `P.location` is present and `P.openToLongDistance` is not `true`, C's `schema:homeLocation` lies within `P.withinDistance` of one of the locations. This requires `schema:geo` on both sides; if either is missing, the test is **undecidable** — do not reject, and rank the candidate lower.
6. Every `Constraint` in `P.dealbreakers` is satisfied.

A `Constraint` K is satisfied by C when:

- C has no value for `K.constrainedProperty` → satisfied if and only if `K.unknownSatisfies` is `true`.
- `K.requires` is present → at least one of C's values appears in it.
- `K.excludes` is present → none of C's values appears in it.
- The consumer does not understand `K.constrainedProperty` → **undecidable**. Do not present the candidate as a confirmed match; surface it for human review instead.

**Matching is mutual.** A and C match only if C satisfies A's preferences *and* A satisfies C's preferences. Neither direction alone is a match.

### Freshness

`age` is a snapshot, not a birth date, so a profile that stops being republished becomes quietly wrong. Publishers SHOULD update `schema:dateModified` and `age` at least annually. Consumers SHOULD treat a profile whose `dateModified` is more than 12 months old as stale: keep displaying it if you like, but flag it, and do not treat `age` as exact.

## Privacy and safety

A profile published with this vocabulary is a structured, machine-readable, bulk-harvestable record. That is the entire point of the format, and it is also its main risk. Publishers should decide what to include with that clearly in mind.

**This data is unusually sensitive.** `sexualOrientation`, `transgender`, and `spirituality` are special-category personal data under GDPR Article 9, and `drugs`, `drinking`, and `smoking` are close to it. Combined with `schema:image` and a precise `schema:homeLocation`, a profile is enough to identify and locate someone. In jurisdictions that criminalize same-sex relationships or gender transition, publishing these fields carries real physical risk. The vocabulary cannot mitigate that; only the publisher can.

**Publication is effectively permanent.** Search engines, archives, and scrapers copy structured data quickly and do not reliably forget. Deleting the block from your page does not retract what has already been collected. Treat every field as though it cannot be unpublished.

Concretely:

- **Publish the minimum that makes you matchable.** Every property in this vocabulary is optional. A profile with `age`, `genderIdentity`, `relationshipIntent`, and a `seeking` block is fully matchable.
- **Coarsen `schema:homeLocation`.** A city or region is enough for distance matching. A neighbourhood or street address is not needed and is not safe.
- **`transgender` is opt-in and defaults to absent.** 0.1.0 folded trans status into the gender enum as `trans-male` and `trans-female`, which meant a trans person could not use the controlled vocabulary without disclosing. That was a defect and 0.2.0 removes it. Consumers MUST NOT infer cisgender status from absence, and MUST NOT filter on this property by default.
- **Expect your contact address to be harvested.** A `schema:contactPoint` in machine-readable form will be scraped for spam. Prefer a per-purpose alias or a contact form URL over your primary address.
- **Decide about crawlers deliberately.** If you want discovery, you want crawlers. If you want to limit reach, `robots.txt` and `noindex` govern the well-behaved ones and nothing governs the rest.
- **Photos carry metadata.** Strip EXIF, especially GPS, before publishing images referenced from a profile.

Consumers have obligations too: do not aggregate these profiles into a searchable index of people by orientation or trans status, do not re-publish profiles whose source page has gone away, and honour removal requests promptly.

## Versioning

The vocabulary follows semantic versioning. Property additions are minor versions. Renaming or removing a property is a breaking change, and while at `0.x` those ship as minor versions, a retired IRI is never reused for a different meaning and never deleted from `vocab.ttl` — namespace URIs published in the wild are forever.

`https://w3id.org/dating-profile/context.jsonld` always serves the current release. Publishers who want to pin can reference a frozen copy such as `context-0.1.0.jsonld`.

### Migrating from 0.1.0

| 0.1.0 | 0.2.0 |
| --- | --- |
| `dating:pronouns` on the profile | `schema:pronouns` on the `Person` |
| `dating:contactPoint` on the profile | `schema:contactPoint` on the `Person`; social links via `schema:sameAs` |
| `dating:gender` in `seeking` | `dating:genderIdentity`, matching the profile property |
| `dating:genderIdentity: "cis-male"` | `"man"` |
| `dating:genderIdentity: "trans-male"` | `"man"`, plus `dating:transgender: true` only if you choose to disclose |
| `dating:relationshipIntent: ["long-term", "monogamous"]` | `dating:relationshipIntent: ["long-term"]` and `dating:relationshipStructure: ["monogamous"]` |
| `dating:openToPartnersWithChildren` on the profile | the same property inside `seeking` |
| `dating:location: "Lisbon, Portugal"` | a `Place` with `schema:geo`, plus `dating:withinDistance` |
| `dating:dealbreakers: ["smoking"]` | a `Constraint` naming the property; plain strings still parse but never filter |

Consumers reading 0.1.0 profiles SHOULD apply this table in reverse: treat `monogamous` and `non-monogamous` found in `relationshipIntent` as `relationshipStructure`, map the `cis-`/`trans-` gender values to the new enum, and read text-valued `location` as an unmatchable hint.

## License

Public domain — [CC0 1.0](LICENSE).
