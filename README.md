# Switchboard AI Demo

Switchboard is a private, interactive sales demo for showing service businesses
how an AI receptionist could turn one company profile into a consistent website,
chat, voice, booking, and lead-qualification experience.

The included example is Harbour & Pine Plumbing, a fictional Sydney plumbing
business. The product is currently a proof of concept: it demonstrates the full
experience without contacting customers or creating real appointments.

## What is included

- An editable company setup workspace
- A branded client-facing website preview
- A guided AI chat demonstration
- An AI phone-call preview
- Lead qualification scores and summaries
- A lead inbox with sample enquiries
- Responsive layouts for desktop, tablet, and mobile
- Browser-local persistence for the published company profile
- Product-specific Open Graph and X preview metadata

## Current boundaries

- Website import is simulated and does not fetch the entered URL.
- Chat and voice conversations are scripted demonstrations.
- Publishing saves the company profile only in the current browser.
- Leads created during the chat exist only for the current browser session.
- No calls, messages, CRM records, or appointments are created.
- D1 and R2 are not enabled.

## Local development

Requires Node.js 22.13.0 or newer.

```bash
npm install
npm run dev
```

The development server prints the local URL when it starts.

## Validation

```bash
npm run lint
npm test
```

`npm test` creates a production build and verifies the rendered Switchboard
workspace, the interactive demo surfaces, responsive styling, metadata, and
removal of the disposable starter preview.

## Project structure

- `app/page.tsx`: product UI and prototype interactions
- `app/globals.css`: product styling and responsive layouts
- `app/layout.tsx`: page and social-sharing metadata
- `public/og.png`: social-sharing preview image
- `tests/rendered-html.test.mjs`: build and rendered-output checks
- `.openai/hosting.json`: Sites project configuration

The reusable authentication and optional D1 starter helpers remain available
for the later production stages, but the current product UI does not use them.

## Next production stages

1. Persist companies and leads in D1.
2. Replace simulated website import with reviewed extraction.
3. Connect chat to a real AI service and business knowledge base.
4. Integrate booking, lead notifications, and CRM destinations.
5. Add telephony, consent handling, access control, and monitoring.
