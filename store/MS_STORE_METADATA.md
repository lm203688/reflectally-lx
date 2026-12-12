# Reflectally — Microsoft Store Metadata (EN)

> All user-visible store copy is English. Product name: **Reflectally**. Publisher: **LxStudio**.

## Identity

| Field | Value |
|---|---|
| Product name | Reflectally — Local-first reflection journal with AI weekly reviews |
| Publisher | LxStudio |
| Category | Lifestyle |
| Age rating | Everyone (E) — no adult content, no data collection beyond local processing |
| Primary language | English (United States) |
| Price tier | Free with optional one-time Pro upgrade ($12.99 one-time) via Paddle (out-of-band) |

## PWABuilder inputs

| Field | Value |
|---|---|
| App URL | https://lm203688.github.io/reflectally-lx/ |
| Web manifest URL | https://lm203688.github.io/reflectally-lx/manifest.webmanifest |
| Package name | com.lxstudio.reflectally |
| Publisher display name | LxStudio |
| Support URL | https://lm203688.github.io/reflectally-lx/ |

## Short description (67 chars, limit 100)

> Local-first reflection journal with AI weekly reviews

## Long description

A 10-minute evening ritual: answer three questions, rate your mood and energy, and see your mood trend over time. Once a week, get an AI review of your own reflections with your own Gemini key. All data stays on your device. No servers, no accounts, no telemetry.

**Everything is stored on your device.** No servers, no accounts, no telemetry. AI features use your own key (Google Gemini); requests go directly from your app to that provider — we are not in the middle.

**Free** — no account, no sign-up:
- Journal every day, with up to 3 AI weekly reviews per month

**Pro (one-time, via Paddle)**: Everything in Free, no AI limit, mood and energy trend history, CSV export and entry search ($12.99 once).

**FAQ**

- **Where is my journal stored?** On your device in IndexedDB. Nothing is uploaded, and the app works offline.
- **How does the AI weekly review work?** It uses a bring-your-own-key model. Your recent reflections are sent straight from your browser to the provider you configure (Gemini); we are not in the middle and we do not store the request.
- **Is this therapy or medical advice?** No. Reflectally is a self-reflection journal and planning aid. The mood trend and AI review are informational; they are not a diagnosis or a substitute for professional support.
- **Is there a free version?** Yes - journal every day and 3 AI weekly reviews per month are free. Pro removes the AI limit and adds full search and CSV export.
- **How much is Pro?** $12.99 one-time, no subscription.

## Keywords (8)

journal, reflection journal, evening journal, mood tracker, mood trend, self reflection, gratitude journal, daily reflection

## Screenshots (1920×1080, English captions — CAPTURE ON A REAL DEVICE BEFORE SUBMITTING)

| File | Caption |
|---|---|
| `screenshots/01-shot1.png` | Three-question evening journal: what went well, what was hard, what to do differently |
| `screenshots/02-shot2.png` | Mood and energy rating (1-5) per entry |
| `screenshots/03-shot3.png` | Mood and energy trend line (SVG) over time |
| `screenshots/04-shot4.png` | AI weekly review from your own reflections (bring your own Gemini key) |
| `screenshots/05-shot5.png` | Full text search across entries and CSV export (Pro) |

## Icons

- 44×44 (store), 50×50, 120×120, 192×192, 512×512 (repo `icons/`, all generated at assembly).
- Design: product icon glyph, no text.

## Legal / privacy URLs (live)

- Privacy policy: https://lm203688.github.io/reflectally-lx/pages/privacy.html
- Terms of service: https://lm203688.github.io/reflectally-lx/pages/terms.html
- Refund policy: https://lm203688.github.io/reflectally-lx/pages/refund.html

## Release notes

v1.0.0 initial release.

## Open item — out-of-band Paddle (O3)

The Pro upgrade is purchased through **Paddle** (out-of-band checkout), not Microsoft IAP. This path is validated live on PicPress Pro and TextLoom (both MSIX + out-of-band Paddle). If certification flags in-app payments, submit the free-tier store build and keep the PWA (with Paddle Pro) as the full version.
