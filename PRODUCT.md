# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Delegated by the existing project brief: ASP.NET Core Web API + PostgreSQL on the server, React + TypeScript + Vite, React Router, TanStack Query, Axios, and Tailwind CSS on the client. The frontend lives in `artgallery.web`.

## Users

A buyer browses original physical paintings by one artist, filters the catalog, and later registers, signs in, and checks out. The artist is the sole admin, managing works, orders, and shop settings. This project is also a portfolio piece: reviewers need a public demo that shows the technical work clearly.

## Product Purpose

A single-artist gallery that sells unique physical paintings. Success means a public demo that actually runs, with a storefront and admin that respect unique inventory, reservation, and authentication rather than a marketplace of unfinished features.

## Positioning

One original painting, one buyer. Inventory is a single piece: checkout reserves it, optimistic concurrency stops a second purchase, and an expired hold returns it to the catalog.

## Operating Context

Buyers browse locally or on a public free-tier demo. Payment is bank transfer with VietQR or cash on delivery; an admin confirms a transfer by hand. Shipping is a flat fee. Local development uses Docker Compose; the demo uses free hosting and environment variables for secrets.

## Capabilities and Constraints

In scope: catalog, filters, search, pagination, artwork detail, artist page, registration and login, cart, checkout, order history, and an admin area for paintings, orders, and site settings.

The public API currently lists available paintings only (`GET /api/public/paintings`) and authenticates with `POST /api/auth/register` and `POST /api/auth/login`. There is no public settings, categories, or painting-detail endpoint yet, and seed paintings have no images.

Out of scope: multi-seller marketplace, multi-tenant SaaS, real payment gateways, auctions, AR, NFTs, and digital art.

Prices are VND and recalculated on the server. Brand facts come from the single `SiteSettings` row rather than hardcoded shop copy. Code is in English.

## Brand Commitments

The seeded shop is named Art Gallery and the seeded artist is Demo Artist. The user asked for the storefront to feel cold and minimal. No logo, palette, or typeface is otherwise committed.

## Evidence on Hand

Seeded works: Quiet Horizon, Blue Geometry, and Afternoon Fruit, in Landscapes, Abstract, and Still Life. Seeded bio, return policy, contact email, and a flat shipping fee of 30,000 VND exist in the database seed. There are no real artwork photographs, testimonials, press mentions, or sales figures; future work must not invent them.

## Product Principles

1. Show the painting before the interface.
2. Treat each work as unique and say so plainly.
3. Keep the shop configurable instead of baking the artist's identity into code.
4. Prefer a small set of working flows over a wide set of unfinished ones.
5. Make the technical point visible without turning the storefront into a dashboard.