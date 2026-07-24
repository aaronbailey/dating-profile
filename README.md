# Dating Profile Vocabulary

**An open vocabulary for publishing machine-readable dating profiles on personal websites.**

Namespace: `https://w3id.org/dating-profile#`

Dating apps own your profile, your matches, and your reach. This vocabulary inverts that: publish your dating profile as [JSON-LD](https://json-ld.org) on a website you own, using [Schema.org](https://schema.org) for everything it covers (name, photos, location, height) and this vocabulary for the fields it doesn't — orientation, relationship intent, lifestyle, and partner preferences. Any crawler, aggregator, matchmaking agent, or search engine that understands the vocabulary can then discover and match profiles across independent sites. **Decentralized dating.**

## Quick start

Add a JSON-LD block to your profile page:

```json
{
    "@context": [
        "https://schema.org",
        { "dating": "https://w3id.org/dating-profile#" }
    ],
    "@graph": [
        {
            "@type": "Person",
            "@id": "https://example.com/#person",
            "name": "Your Name",
            "homeLocation": { "@type": "Place", "name": "Your City" },
            "image": ["https://example.com/photos/you.jpg"]
        },
        {
            "@type": ["ProfilePage", "dating:DatingProfile"],
            "@id": "https://example.com/dating/",
            "mainEntity": { "@id": "https://example.com/#person" },
            "dating:age": 42,
            "dating:sexualOrientation": "gay",
            "dating:relationshipStatus": "single",
            "dating:relationshipIntent": ["long-term", "monogamous"],
            "dating:seeking": {
                "@type": "dating:PartnerPreferences",
                "dating:gender": "cis-male",
                "dating:ageRange": { "minValue": 35, "maxValue": 55 }
            }
        }
    ]
}
```

- **[SPEC.md](SPEC.md)** — every property, type, and controlled value
- **[context.jsonld](context.jsonld)** — the machine-readable JSON-LD context
- **[examples/](examples/)** — complete example profiles

## Design principles

- **Schema.org first.** Anything Schema.org already models (`Person`, `height`, `weight`, `homeLocation`, `image`, `ContactPoint`) stays in Schema.org, so mainstream search engines get maximum value today. This vocabulary only adds what's missing.
- **Enums for matching, prose for humans.** Controlled values (`smoking: "never" | "rarely" | "socially" | "regularly"`) keep profiles filterable across sites. Your actual bio stays human prose on the page.
- **Privacy by design.** Publish `age`, not `birthDate`. Everything in the block is machine-readable by design — only include what you'd say out loud in a bio.
- **Preferences are first-class.** The `seeking` block (including explicit `dealbreakers`) is what makes a profile *matchable* rather than just descriptive.

## Profiles in the wild

- [Aaron Bailey](https://aaronbailey.com/dating/) — the first one

Publishing a profile with this vocabulary? Open a PR to add yourself here.

## Status & contributing

Version **0.1.0** — early draft, seeking feedback and implementations. Open an [issue](../../issues) to propose properties, values, or changes. The spec text is dedicated to the public domain under [CC0 1.0](LICENSE).

Maintained by [Aaron Bailey](https://aaronbailey.com) ([aaron@aaronbailey.com](mailto:aaron@aaronbailey.com)).
