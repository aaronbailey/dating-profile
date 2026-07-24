# Dating Profile Vocabulary — Specification

**Version 0.1.0 (draft)**
Namespace: `https://w3id.org/dating-profile#`
Suggested prefix: `dating`

This vocabulary extends [Schema.org](https://schema.org) with the fields a typical dating app collects — identity, lifestyle, family intent, and partner preferences — so dating profiles published on independent websites can be discovered, indexed, and matched without a centralized platform.

## Usage

Publish a JSON-LD block on your profile page. Use standard Schema.org properties wherever they exist and this namespace for the dating-specific fields. Declare the profile node as both Schema.org `ProfilePage` (which search engines understand today) and `dating:DatingProfile` (which dating-aware consumers can query for), with `mainEntity` pointing at the Schema.org `Person` being profiled.

Free text is for humans; the enumerated values below are for machines. Use the controlled values where they're defined so profiles stay filterable across sites — every controlled value is lowercase and hyphen-separated.

## Classes

| Class | Description |
| --- | --- |
| `DatingProfile` | A dating profile page. Declared alongside Schema.org `ProfilePage`. |
| `PartnerPreferences` | What the person is seeking — the value of the `seeking` property. |

## DatingProfile properties

| Property | Type | Values / Notes |
| --- | --- | --- |
| `age` | Integer | Age in years. Preferred over Schema.org `birthDate` for privacy. |
| `genderIdentity` | Text | Recommended: `cis-male`, `cis-female`, `trans-male`, `trans-female`, `non-binary`. Free text welcome. |
| `pronouns` | Text | e.g. `he/him/his`, `she/her/hers`, `they/them/theirs` |
| `sexualOrientation` | Text | Recommended: `gay`, `lesbian`, `straight`, `bisexual`, `pansexual`, `asexual`, `queer`. Free text welcome. |
| `relationshipStatus` | Text | One of: `single`, `partnered`, `married`, `divorced`, `widowed`, `separated` |
| `relationshipIntent` | Text array | Any of: `casual`, `dating`, `long-term`, `marriage`, `monogamous`, `non-monogamous`, `friendship` |
| `hasChildren` | Boolean | |
| `wantsChildren` | Text | One of: `yes`, `no`, `open`, `someday` |
| `openToPartnersWithChildren` | Boolean | |
| `pets` | Object array | Objects with `species` (text) and Schema.org `name` |
| `smoking` | Text | One of: `never`, `rarely`, `socially`, `regularly` |
| `drinking` | Text | One of: `never`, `rarely`, `socially`, `regularly` |
| `drugs` | Text | One of: `never`, `rarely`, `socially`, `regularly` |
| `spirituality` | Text | Free text, e.g. `spiritual-not-religious`, `christian`, `jewish`, `muslim`, `buddhist`, `atheist` |
| `interests` | Text array | Free text list |
| `seeking` | `PartnerPreferences` | What you're looking for |
| `contactPoint` | ContactPoint array | Schema.org `ContactPoint` objects — how to reach you |

Physical stats belong on the Schema.org `Person`: use `height` and `weight` as `QuantitativeValue` (metric unit codes `CMT`, `KGM`), `homeLocation` for where you live, and `image` for profile photos.

## PartnerPreferences properties

The `seeking` block — what dating apps call filters. This is what makes a profile *matchable* rather than just descriptive.

| Property | Type | Values / Notes |
| --- | --- | --- |
| `gender` | Text or array | Same recommended values as `genderIdentity` |
| `sexualOrientation` | Text or array | Same recommended values as `sexualOrientation` |
| `ageRange` | QuantitativeValue | Schema.org `minValue` and `maxValue` in years; add `strict: false` if it's a soft preference |
| `relationshipStatus` | Text | Same values as `relationshipStatus`; usually `single` |
| `relationshipIntent` | Text array | Same values as `relationshipIntent` |
| `location` | Text | A place name, or `anywhere` |
| `openToLongDistance` | Boolean | |
| `qualities` | Text array | Traits you're drawn to |
| `dealbreakers` | Text array | Hard nos, stated plainly |
| `strict` | Boolean | On `ageRange` (or other preference values): `false` marks a soft preference. Defaults to `true` if omitted. |

## Consuming profiles

A consumer (crawler, directory, matchmaking agent) should:

1. Look for JSON-LD nodes typed `dating:DatingProfile` (in any script block on the page — nodes sharing an `@id` merge across blocks).
2. Resolve `mainEntity` to the Schema.org `Person` for name, photos, location, and stats.
3. Treat unknown properties as ignorable — publishers may extend profiles with their own fields.
4. Match `seeking` blocks bidirectionally: A matches B only if B also satisfies A's preferences. `dealbreakers` are hard filters; `qualities` are ranking signals.

## Versioning

The vocabulary follows semantic versioning. Property additions are minor versions; renamed or removed properties are major versions and will be avoided — namespace URIs published in the wild are forever.

## License

Public domain — [CC0 1.0](LICENSE).
