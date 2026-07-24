# Dating Profile Vocabulary

**An open vocabulary for publishing machine-readable dating profiles on personal websites.**

Namespace: `https://w3id.org/dating-profile#`
Context: `https://w3id.org/dating-profile/context.jsonld`

Dating apps own your profile, your matches, and your reach. This vocabulary inverts that: publish your dating profile as [JSON-LD](https://json-ld.org) on a website you own, using [Schema.org](https://schema.org) for everything it covers (name, photos, pronouns, location, height) and this vocabulary for the fields it doesn't — orientation, relationship intent, lifestyle, and partner preferences. Any crawler, aggregator, matchmaking agent, or search engine that understands the vocabulary can then discover and match profiles across independent sites. **Decentralized dating.**

## Quick start

Add a JSON-LD block to your profile page:

```json
{
    "@context": [
        "https://schema.org",
        "https://w3id.org/dating-profile/context.jsonld"
    ],
    "@graph": [
        {
            "@type": "Person",
            "@id": "https://example.com/#person",
            "name": "Your Name",
            "pronouns": "they/them/theirs",
            "homeLocation": { "@type": "Place", "name": "Your City" },
            "image": ["https://example.com/photos/you.jpg"]
        },
        {
            "@type": ["ProfilePage", "DatingProfile"],
            "@id": "https://example.com/dating/",
            "mainEntity": { "@id": "https://example.com/#person" },
            "dateModified": "2026-07-24",
            "age": 42,
            "genderIdentity": "man",
            "sexualOrientation": "gay",
            "relationshipStatus": "single",
            "relationshipIntent": ["long-term"],
            "relationshipStructure": ["monogamous"],
            "seeking": {
                "@type": "PartnerPreferences",
                "genderIdentity": ["man"],
                "ageRange": {
                    "@type": "QuantitativeValue",
                    "minValue": 35,
                    "maxValue": 55
                }
            }
        }
    ]
}
```

List `https://schema.org` first — the hosted context is `@protected` and will raise an error rather than let a later context quietly change what your properties mean.

- **[SPEC.md](SPEC.md)** — every property, type, controlled value, and the matching rules
- **[vocab.ttl](vocab.ttl)** — the RDFS/OWL ontology; the machine-readable source of truth
- **[context.jsonld](context.jsonld)** — the JSON-LD context served at the namespace
- **[examples/](examples/)** — complete example profiles
- **[CHANGELOG.md](CHANGELOG.md)** — what changed, and how to migrate

## Design principles

- **Schema.org first.** Anything Schema.org already models (`Person`, `pronouns`, `height`, `weight`, `homeLocation`, `image`, `ContactPoint`, `sameAs`) stays in Schema.org, so mainstream search engines get maximum value today. This vocabulary only adds what's missing, and gives a property back the moment Schema.org covers it.
- **Enums for matching, prose for humans.** Controlled values (`smoking: "never" | "rarely" | "socially" | "regularly"`) keep profiles filterable across sites. Your actual bio stays human prose on the page.
- **If it's a filter, make it machine-evaluable.** `dealbreakers` are `Constraint` objects naming a property and the values that pass — not free text a consumer has to guess at. One axis per property, so that an omitted value is never ambiguous.
- **Minimal disclosure.** Every property is optional, `age` is published instead of `birthDate`, `hasChildren` is a boolean rather than data about your kids, and trans status is opt-in rather than baked into the gender enum. What you publish is still public, permanent, and bulk-harvestable — see [Privacy and safety](SPEC.md#privacy-and-safety) before you decide what goes in.
- **Preferences are first-class.** The `seeking` block is what makes a profile *matchable* rather than just descriptive, and matching is mutual: both sides' preferences have to be satisfied.

## Validating your profile

```sh
npm test
```

No dependencies. The suite checks that `vocab.ttl`, `context.jsonld`, `SPEC.md`, and every example agree with each other: no undefined or deprecated terms, no controlled value that isn't in the vocabulary, no term that shadows a Schema.org property, and no profile missing `dateModified` or `mainEntity`. The Schema.org term list is vendored so it runs offline; refresh it with `npm run update-schema-terms`.

## Profiles in the wild

- [Aaron Bailey](https://aaronbailey.com/dating/) — the first one

Publishing a profile with this vocabulary? Open a PR to add yourself here.

## Status & contributing

Version **0.2.0** — early draft, seeking feedback and implementations. 0.2.0 renames properties published in 0.1.0; see [CHANGELOG.md](CHANGELOG.md) if you already publish a profile. Open an [issue](../../issues) to propose properties, values, or changes. The spec text is dedicated to the public domain under [CC0 1.0](LICENSE).

Maintained by [Aaron Bailey](https://aaronbailey.com) ([aaron@aaronbailey.com](mailto:aaron@aaronbailey.com)).
