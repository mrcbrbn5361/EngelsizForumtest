# EngelsizForum — Professional forum preview (31 December 2026)
 
## Benchmark and design decisions

- [Engelliler.Biz](https://www.engelliler.biz/), a Turkish community with publicly documented activity since 2003: prominent recent-topic list, meaningful forum categories, compact reply counts and visible guest onboarding. Adopt the information hierarchy, not its brand, logos, ads or dense legacy controls.
- [Scope Online Community](https://forum.scope.org.uk/categories/): human-readable category descriptions, guidance for newcomers, practical questions, recent/unanswered discussions and clear community rules. Adopt clear wayfinding and a calm welcome.
- Existing EngelsizForum: useful accessibility profiles, localized navigation, real community data and tools, but top-of-page sponsorship takes priority, categories bury conversation, tiny labels compete for attention, duplicated calls to action, developer and admin navigation is mostly Turkish. Retain all existing routes, accessibility preferences and brand identity; use consistent surface, spacing, typography, and a clear community-first homepage.
 
## Preview guardrails

Work only in a non-production Git branch; do not promote the Vercel preview. Do not run data-changing tests against any shared production database. Use existing integrations; no invented metrics or fabricated community content. Public guidance must not claim blanket legal entitlement or accessibility compliance without evidence. Forum content is displayed in its original language, while interface navigation is localized.
