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
- Managed D1 persistence for multiple company profiles and their sample leads
- Company creation, editing, duplication, deletion, export, and reset controls
- Product-specific Open Graph and X preview metadata

## Current boundaries

- Website import is simulated and does not fetch the entered URL.
- Chat and voice conversations are scripted demonstrations.
- Publishing creates a durable demo snapshot shared by the website, chat, and voice previews.
- Sample leads are stored separately for each company and can be exported as CSV.
- No calls, messages, CRM records, or appointments are created.
- D1 stores demo-only company and sample lead data; R2 is not enabled.
- Access remains restricted to the private Sites deployment owner.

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
- `db/schema.ts`: portable company and lead schema
- `db/workspace-repository.ts`: storage boundary for company and lead workflows
- `app/api/workspace/route.ts`: private owner-workspace data endpoint
- `.openai/hosting.json`: Sites project and managed D1 configuration

The deployment remains a private, owner-only sales tool. D1 is used only for
non-sensitive demonstration data, and the repository boundary keeps a future
storage migration practical.

## Next production stages

See [TODO.md](TODO.md) for the detailed staged roadmap and completion criteria.

1. Replace simulated website import with reviewed extraction.
2. Connect chat to a real AI service and business knowledge base.
3. Integrate booking, lead notifications, and CRM destinations.
4. Add telephony, consent handling, access control, and monitoring.
