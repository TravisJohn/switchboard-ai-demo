# Switchboard roadmap

Work through one stage at a time. Do not begin the next stage until the current
stage meets its completion test.

## Stage 1: Storage reliability - complete

- Multi-company create, save, publish, duplicate, reset, delete, and export are covered.
- Company profiles, published snapshots, and leads remain isolated.
- Data survives refresh and return requests.
- Empty lead collections and failed saves are handled safely.
- Local and deployed D1 workflows pass.
- Nine automated checks, the production build, and lint pass.

Completion status: PASS.

## Stage 2: Real website import with review - next

### 2.1 Define the import contract

- Confirm the fields that may be imported: company name, short name, contact
  details, headline, description, service area, hours, services, greeting, and
  brand colour.
- Record where each proposed value came from.
- Distinguish extracted facts from generated suggestions.
- Represent missing or uncertain information explicitly.
- Set practical field, page, content, and request limits.

### 2.2 Build safe website retrieval

- Validate HTTP and HTTPS URLs before fetching.
- Block local, private, metadata, and otherwise unsafe network destinations.
- Limit redirects, response size, content type, and total request time.
- Reject credentials embedded in URLs.
- Avoid storing raw website content unless it is required for the active review.
- Return useful errors for blocked, unavailable, oversized, or unsupported sites.

### 2.3 Extract useful business information

- Read structured metadata where available.
- Extract useful facts from visible page content.
- Combine duplicate service and contact information predictably.
- Preserve source references for review.
- Avoid inventing details when the site does not supply them.

### 2.4 Add the review experience

- Show the existing profile beside the proposed imported values.
- Highlight changed, missing, and uncertain fields.
- Let the owner accept, edit, or reject each proposal.
- Keep import results as a draft until the owner approves them.
- Never publish or replace the live snapshot automatically.

### 2.5 Handle failure and recovery

- Cover invalid URLs, timeouts, redirect loops, blocked sites, non-HTML files,
  JavaScript-only pages, missing details, and interrupted imports.
- Preserve the current company draft when an import fails.
- Allow a safe retry without creating duplicate companies or partial records.

### 2.6 Validate Stage 2

- Add fixed website fixtures for repeatable extraction tests.
- Add tests for URL safety and request limits.
- Test successful, partial, empty, and failed imports.
- Test review acceptance, editing, rejection, retry, and cancellation.
- Test the complete flow on the private deployed site with fictional data.

Stage 2 is complete when a real public business website can produce a reviewed,
editable draft without unsafe fetching, invented facts, partial saves, or
automatic publishing.

Not part of Stage 2: live AI chat, real bookings, CRM delivery, telephony, or
multi-user accounts.

## Stage 3: Real AI chat

- Build a knowledge package only from the approved company profile.
- Connect the chat interface to an AI service.
- Ground answers in approved business information and expose uncertainty.
- Keep the AI identity and demo-only status clear.
- Collect fictional demonstration lead details naturally.
- Add unknown-answer, safety, rate-limit, timeout, and service-failure handling.
- Test company isolation so one company's facts never appear in another demo.
- Add monitoring for model errors and unexpected responses.

Stage 3 is complete when prospects can hold useful unscripted conversations
that remain grounded in the selected company and fail safely.

## Stage 4: Booking and lead delivery

- Choose the first calendar or booking integration.
- Check availability without exposing private calendar details.
- Require confirmation before creating anything real.
- Deliver qualified leads through an approved notification or CRM destination.
- Track delivery status, retries, duplicates, and failures.
- Preserve a demo mode that never creates a real booking or sends a real lead.
- Add an audit trail for booking and delivery actions.

Stage 4 is complete when an approved enquiry can become a traceable booking or
delivered lead without accidental real-world actions in demo mode.

## Stage 5: Voice and telephony

- Choose telephone and voice providers suitable for Australian use.
- Reuse the approved company knowledge and lead workflow.
- Disclose AI identity and apply recording and consent requirements.
- Support human escalation and emergency boundaries.
- Create transcripts, summaries, and structured lead records.
- Add operating-hours, outage, cost, and abuse controls.
- Test with controlled numbers before any client rollout.

Stage 5 is complete when controlled calls can be handled safely, consistently,
and with clear consent and escalation behavior.

## Stage 6: Accounts and client isolation

- Add secure sign-in and account recovery.
- Define owner, staff, and viewer roles.
- Enforce company ownership in every server-side data operation.
- Separate each client's profiles, leads, integrations, and audit history.
- Add session controls and administrative audit records.
- Test cross-account access attempts and permission changes.

Stage 6 is complete when multiple clients can use the product while accessing
only the information and actions allowed to their accounts.

## Stage 7: Production readiness

- Finalize privacy, consent, retention, and deletion policies.
- Add monitoring, alerts, backups, and recovery procedures.
- Add rate limits, abuse protection, security review, and incident handling.
- Add usage metering, cost limits, and integration health reporting.
- Define onboarding, support, change management, and offboarding.
- Run a controlled pilot before broad client availability.

Stage 7 is complete when the system can support paying clients and real customer
interactions with documented operational, privacy, security, and recovery
controls.
