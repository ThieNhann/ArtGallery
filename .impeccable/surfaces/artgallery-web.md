---
version: 1
slug: "artgallery-web"
primary_target: "artgallery.web"
related_targets: []
---

# Surface Brief: Storefront

## Scope

Visitor mode: Experience. Primary audience: a buyer considering one original physical painting by a single artist. Job: browse the small catalog, understand each work's real dimensions and medium, search and filter available works, and learn who made them. Routes: home, catalog, and artist. No account, cart, checkout, or admin in this build.

## Direction contract

THESIS: One lit painting in a near-black room. The interface stays at the edge; the catalog refuses the warm-white shop grid, colorful cards, and decorative gallery chrome.

OWN-WORLD: Matte charcoal ground (#0D1110), cool white type (#E2E7E4), blue-gray secondary text (#8A9C97), and hairline rules (#596763). A single cool edge light sits behind the selected work. Type is one quiet humanist sans with tight display tracking and small uppercase labels; surfaces are square, flat, and separated by rules rather than cards. Synthetic oil-paint fields are labeled where a real photograph is absent. Selection, focus, and filtering change one lit plane, not a button festival.

STORY: The visitor first sees that this is a tiny collection of unique originals. They understand that only what the API says is available is shown, then move between works with the catalog strip or open the full index. Search, medium, and price filters work against the live endpoint; the artist page states the seeded bio and the single-artist constraint without inventing a history.

FIRST VIEWPORT: A slim cold header holds Art Gallery, Works, Artist, and Search. The opening screen is a wide, near-black room: one large illuminated painting occupies the left two-thirds, with a cold edge light and no decorative frame; a short vertical condition rail on the right holds title, medium, dimensions, year, price, and an underline-style View work action. Only one row of three small catalog plates sits below the fold.

FORM: Chosen direction: Dark Quiet, position 3 in the final three-card hand, from the challenger signals-instruments-night-flight-six-pack; SEED REFERENCE seed:8cd340085b4adb0a. Code-led; no generated comp. Signature interaction: choosing a work cross-fades the illuminated plane and its measured caption, with a slow cool-light settle. FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.

## Constraints

Use `GET /api/public/paintings` on the configured API origin. Keep brand facts from the seed only; there is no settings endpoint yet. Fall back to the three seeded paintings when the API is unavailable and label that state. Do not claim checkout, account, or order functionality. Do not invent real artwork photographs, press, or sales figures.
