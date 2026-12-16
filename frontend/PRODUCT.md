# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: residents (warga) of one RW neighbourhood, of every age including older residents. They open the app on mid-to-low-end Android phones, at home or on the move, to find food, services, crafts and groceries sold by their neighbours and to contact the seller. Text must stay easy to read and tap targets generous.

Secondary: UMKM owners (residents who sell), who register their business and update products and daily stock; and Karang Taruna admins (2–3 youth-organisation members) who approve businesses, run promotions and manage bazaar events.

## Product Purpose

A hyperlocal catalogue for one RW: neighbours discover each other's small businesses and contact them directly. It replaces promotion that today happens only in WhatsApp groups and word of mouth. Success: residents find what they need nearby and reach the seller in one tap; owners keep listings current with almost no effort; admins can run the neighbourhood bazaar from the app.

## Positioning

Not a marketplace: there is no cart, checkout or in-app payment. Everyone already knows each other, so the app builds trust through product ratings and reviews from neighbours, not identity verification, and every transaction continues on WhatsApp.

## Operating Context

- Contact always happens through a WhatsApp deep link (`wa.me`, local `08…` numbers converted to `628…`). There is no in-app chat.
- Payment is cash on delivery for now; QRIS is deferred to a later phase.
- Owners toggle stock (available / sold out) with a single tap, no confirmation, because stock changes daily.
- Admins approve new businesses, feature up to 5 businesses for 30 days, and create bazaar events with participating businesses.
- Built and run as a self-initiated project to be proposed to the Ketua RW and Karang Taruna; user acceptance testing with them is planned.

## Capabilities and Constraints

- Stack: Laravel 12 REST API + React 19 (Vite) + Tailwind CSS v4, mobile-first web app. Images from the API are relative paths joined with `BACKEND_ORIGIN`.
- Roles: `warga` (default), `umkm_owner` (automatic on first business registration), `admin` (set manually in the database).
- Categories: Makanan, Jasa, Kerajinan, Sembako.
- Registration must stay light: name, address, category, photo; no official documents.
- No data may be faked in the UI: when a design needs data the API does not provide, the API is extended first.
- Undecided: deployment/hosting, QRIS payments.

## Brand Commitments

- Name: "UMKM RW 09" (RW number 09). Indonesian, warm and neighbourly voice ("tetangga", "kamu").
- Logo (owner-made, 2026-12-16): bright green #28D508 rounded square with white awning, "UMKM RW 09" and shopping bag. Web copy at `src/assets/logo-umkm-rw09.webp`; favicon in `public/`. The app palette is derived from this green.
- Trust comes from ratings and reviews; never show badges implying official identity verification.
- The WhatsApp contact action is the app's primary action.
- Visual direction chosen by the owner (2026-12-16): green palette matching the logo, layout modelled on a mobile shopping-app reference (swipeable banner, category tiles, horizontally swiped product and business rows); the earlier rule "blue accent, green reserved for WhatsApp" is retired. Animations stay light (Motion library) and respect reduced-motion settings.
- Owner decisions (2026-12-16): clean white page background; bottom nav is icon-only in the logo green family (bar #0F2209, active icon and centre button #28D508 to #178507, white centre icon), shaped like the owner's reference; category tiles use bold dark-green labels and a dark tile with white outline icon on hover/selected.

## Evidence on Hand

- Real business and product data exist only as test entries in the local database; most businesses have no photo yet. Product photos will be uploaded by the business owners themselves, never curated by the developer.
- Seller photos will be ordinary phone photos with backgrounds, not studio cut-outs. Designs must look good with those and with no photo at all.
- No testimonials, statistics or partner logos exist; none may be invented.

## Product Principles

1. One tap to the seller: every product and business view leads to WhatsApp.
2. Neighbours' reviews are the trust signal; nothing else pretends to be.
3. Effortless for owners: daily upkeep is a tap, not a form.
4. Readable for everyone: older residents on small, slow phones are the baseline.
5. Show only what is true: no placeholder claims or fabricated data.

## Accessibility & Inclusion

Older residents and low-end devices are the baseline: comfortable text sizes, high contrast, large tap targets, light animation that switches off under `prefers-reduced-motion`.
