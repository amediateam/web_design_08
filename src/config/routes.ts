// V2 sitemap paths and legal index links observed in SHA-matched production HTML.
// Only / and /legal have recovered structure. Other paths are explicitly unavailable locally.
export const legalDocuments = [
  {
    "path": "/legal/terms-of-service",
    "label": "Terms of service"
  },
  {
    "path": "/legal/privacy-policy",
    "label": "Privacy policy"
  },
  {
    "path": "/legal/int-card-terms",
    "label": "International card terms"
  },
  {
    "path": "/legal/us-card-terms",
    "label": "US card terms"
  },
  {
    "path": "/legal/e-sign-consent",
    "label": "Electronic consent"
  },
  {
    "path": "/legal/us-account-opening-privacy-notice",
    "label": "US account privacy"
  },
  {
    "path": "/legal/card-prohibited-activities",
    "label": "Card activity restrictions"
  },
  {
    "path": "/legal/smart-account-platform-end-user-terms",
    "label": "Platform terms"
  }
] as const
export const blogPaths = [
  "/blog",
  "/blog/international-bank-transfer-delayed",
  "/blog/card-declined-available-balance",
  "/blog/tara-wins-ux-design-awards-2026",
  "/blog/dollar-account-inflation",
  "/blog/what-are-gas-fees",
  "/blog/custodial-vs-non-custodial",
  "/blog/how-vault-and-smart-account-work",
  "/blog/what-is-tara"
] as const
export const unrecoveredPaths = [...legalDocuments.map(x=>x.path), ...blogPaths]
