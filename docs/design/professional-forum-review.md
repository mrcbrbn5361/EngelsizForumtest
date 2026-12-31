# EngelsizForum — Professional forum preview (31 December 2026)
 
## Benchmark and design decisions

- [Engelliler.Biz](https://www.engelliler.biz/), a Turkish community with publicly documented activity since 2003: prominent recent-topic list, meaningful forum categories, compact reply counts and visible guest onboarding. Adopt the information hierarchy, not its brand, logos, ads or dense legacy controls.
- [Scope Online Community](https://forum.scope.org.uk/categories/): human-readable category descriptions, guidance for newcomers, practical questions, recent/unanswered discussions and clear community rules. Adopt clear wayfinding and a calm welcome.
- Existing EngelsizForum: useful accessibility profiles, localized navigation, real community data and tools, but top-of-page sponsorship takes priority, categories bury conversation, tiny labels compete for attention, duplicated calls to action, developer and admin navigation is mostly Turkish. Retain all existing routes, accessibility preferences and brand identity; use consistent surface, spacing, typography, and a clear community-first homepage.
 
## Preview guardrails

Work only in a non-production Git branch; do not promote the Vercel preview. Do not run data-changing tests against any shared production database. Use existing integrations; no invented metrics or fabricated community content. Public guidance must not claim blanket legal entitlement or accessibility compliance without evidence. Forum content is displayed in its original language, while interface navigation is localized.

## Route review checklist

| Route group | Design and workflow work |
|---|---|
| Forum home, discussions, category, discussion detail | Community-first structure, real data, category labels, filter logic and representative live navigation. |
| Global navigation and overlays | Responsive header at desktop, tablet and mobile widths; compact profiles; theme-aware loading; native dialogs, keyboard focus and Escape. |
| Information and tool hubs | Shared resource layout for about, help, tools, calculator directory, accessibility and security, in Turkish and English; actual routes rather than dead anchors. Legacy aliases render the same canonical content. |
| All seven calculator pages | Exposed in directory; label and keyboard-scroll issues addressed in audited controls/tables; existing computation algorithms preserved. Legal correctness requires separately sourced review. |
| Administration and moderation | Server-authoritative roles, account-status checks, report queue, page-level permissions; preview write prevention. |
| OAuth and developer | Bilingual consent and error views, exact callback validation, server-bound consent parameters, preview issuance disabled and token storage checks. |
| Login, registration, account, search, messages, community, brand, terms/privacy, WebMCP and widgets | Shared global navigation and responsive layout; anonymous route and reflow audit. Authenticated workflows and all page-specific states remain separate test cases. |

A single automated scan cannot certify WCAG conformance or all authenticated actions. The browser audit runs read-only and avoids changes to shared data. Use an isolated test database before verifying write flows.
