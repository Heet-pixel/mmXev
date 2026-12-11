/* MarketMinds x EquiVerse: SIP / Mutual Funds / Insurance directory data.
   Carried over from the MarketMinds project (src/lib/providers.ts).
   To add, remove or reorder a provider, edit the list below; nothing else needs to change.
   - Descriptions are deliberately neutral: no returns, rankings or "best" claims.
   - Verify every website URL before launch.
   - category must be one of: "sip", "mutual-funds", "insurance". Lower "order" shows first. */
window.MM_EXPLORE = {
  categories: {
  "sip": {
    "label": "SIP",
    "short": "Systematic Investment Plans",
    "icon": "i-calendar",
    "tone": "",
    "title": "Start a SIP",
    "intro": "A Systematic Investment Plan (SIP) lets you invest a fixed amount at regular intervals in a mutual fund scheme. These are well-known fund houses and platforms where SIPs can be started.",
    "wa": "Hello MarketMinds × EquiVerse, I would like to understand how SIPs work and how to get started. Please share more details.",
    "risk": "Mutual fund investments are subject to market risks. Read all scheme-related documents carefully. SIPs do not guarantee returns or protect against loss."
  },
  "mutual-funds": {
    "label": "Mutual Funds",
    "short": "Fund houses (AMCs)",
    "icon": "i-briefcase",
    "tone": "gold",
    "title": "Mutual fund houses",
    "intro": "Asset management companies (AMCs) that manage mutual fund schemes in India. Each offers many schemes across equity, debt and hybrid categories.",
    "wa": "Hello MarketMinds × EquiVerse, I would like to learn about mutual funds and how to choose between them. Please share more details.",
    "risk": "Mutual fund investments are subject to market risks. Past performance may or may not be sustained in the future. Read all scheme-related documents carefully."
  },
  "insurance": {
    "label": "Insurance",
    "short": "Life, health & general",
    "icon": "i-shield",
    "tone": "sky",
    "title": "Insurance companies",
    "intro": "Well-known life, health and general insurers in India. Insurance is a protection product, not an investment, and should be chosen for cover, not returns.",
    "wa": "Hello MarketMinds × EquiVerse, I would like to understand insurance options (life / health). Please share more details.",
    "risk": "Insurance is a subject matter of solicitation. Read the policy wording, exclusions and terms carefully before buying. Verify the insurer and any intermediary on the IRDAI website."
  }
},
  providers: [
  {
    "category": "sip",
    "order": 1,
    "name": "SBI Mutual Fund",
    "kind": "Fund house",
    "description": "Mutual fund arm of the State Bank of India group; SIPs can be started in many of its schemes.",
    "website": "https://www.sbimf.com"
  },
  {
    "category": "sip",
    "order": 2,
    "name": "HDFC Mutual Fund",
    "kind": "Fund house",
    "description": "Fund house promoted by HDFC; offers SIP options across equity, debt and hybrid schemes.",
    "website": "https://www.hdfcfund.com"
  },
  {
    "category": "sip",
    "order": 3,
    "name": "ICICI Prudential Mutual Fund",
    "kind": "Fund house",
    "description": "Fund house from the ICICI group and Prudential; SIP available across its scheme range.",
    "website": "https://www.icicipruamc.com"
  },
  {
    "category": "sip",
    "order": 4,
    "name": "Nippon India Mutual Fund",
    "kind": "Fund house",
    "description": "Fund house offering SIP investing through its website, app and distributors.",
    "website": "https://mf.nipponindiaim.com"
  },
  {
    "category": "sip",
    "order": 5,
    "name": "Motilal Oswal Mutual Fund",
    "kind": "Fund house",
    "description": "Fund house of the Motilal Oswal group; offers SIPs in its equity, index and hybrid schemes.",
    "website": "https://www.motilaloswalmf.com"
  },
  {
    "category": "sip",
    "order": 6,
    "name": "Angel One",
    "kind": "Broker / investment platform",
    "description": "Stockbroker with a mutual fund platform where SIPs can be set up across multiple fund houses.",
    "website": "https://www.angelone.in"
  },
  {
    "category": "sip",
    "order": 7,
    "name": "Zerodha Coin",
    "kind": "Broker / investment platform",
    "description": "Zerodha's platform for direct mutual fund investing, including SIPs.",
    "website": "https://coin.zerodha.com"
  },
  {
    "category": "sip",
    "order": 8,
    "name": "Groww",
    "kind": "Investment platform",
    "description": "Investment app where SIPs in mutual funds can be started online.",
    "website": "https://groww.in"
  },
  {
    "category": "sip",
    "order": 9,
    "name": "Upstox",
    "kind": "Broker / investment platform",
    "description": "Stockbroker with a mutual fund section supporting SIPs.",
    "website": "https://upstox.com"
  },
  {
    "category": "sip",
    "order": 10,
    "name": "Paytm Money",
    "kind": "Investment platform",
    "description": "Investment platform for mutual funds and SIPs.",
    "website": "https://www.paytmmoney.com"
  },
  {
    "category": "mutual-funds",
    "order": 1,
    "name": "SBI Mutual Fund",
    "kind": "Asset management company",
    "description": "AMC of the State Bank of India group with a wide range of equity, debt and hybrid schemes.",
    "website": "https://www.sbimf.com"
  },
  {
    "category": "mutual-funds",
    "order": 2,
    "name": "HDFC Mutual Fund",
    "kind": "Asset management company",
    "description": "AMC offering equity, debt, hybrid and index schemes.",
    "website": "https://www.hdfcfund.com"
  },
  {
    "category": "mutual-funds",
    "order": 3,
    "name": "ICICI Prudential Mutual Fund",
    "kind": "Asset management company",
    "description": "AMC with schemes across equity, debt, hybrid and passive categories.",
    "website": "https://www.icicipruamc.com"
  },
  {
    "category": "mutual-funds",
    "order": 4,
    "name": "Nippon India Mutual Fund",
    "kind": "Asset management company",
    "description": "AMC offering a broad range of active and passive schemes.",
    "website": "https://mf.nipponindiaim.com"
  },
  {
    "category": "mutual-funds",
    "order": 5,
    "name": "Kotak Mahindra Mutual Fund",
    "kind": "Asset management company",
    "description": "AMC of the Kotak Mahindra group offering equity, debt and hybrid schemes.",
    "website": "https://www.kotakmf.com"
  },
  {
    "category": "mutual-funds",
    "order": 6,
    "name": "Axis Mutual Fund",
    "kind": "Asset management company",
    "description": "AMC of the Axis Bank group with equity, debt and hybrid schemes.",
    "website": "https://www.axismf.com"
  },
  {
    "category": "mutual-funds",
    "order": 7,
    "name": "Aditya Birla Sun Life Mutual Fund",
    "kind": "Asset management company",
    "description": "AMC offering equity, debt, hybrid and solution-oriented schemes.",
    "website": "https://mutualfund.adityabirlacapital.com"
  },
  {
    "category": "mutual-funds",
    "order": 8,
    "name": "UTI Mutual Fund",
    "kind": "Asset management company",
    "description": "One of India's long-established AMCs with equity, debt and index schemes.",
    "website": "https://www.utimf.com"
  },
  {
    "category": "mutual-funds",
    "order": 9,
    "name": "Motilal Oswal Mutual Fund",
    "kind": "Asset management company",
    "description": "AMC of the Motilal Oswal group, known for its equity, index and ETF offerings.",
    "website": "https://www.motilaloswalmf.com"
  },
  {
    "category": "mutual-funds",
    "order": 10,
    "name": "Mirae Asset Mutual Fund",
    "kind": "Asset management company",
    "description": "AMC offering equity, hybrid and ETF schemes in India.",
    "website": "https://www.miraeassetmf.co.in"
  },
  {
    "category": "insurance",
    "order": 1,
    "name": "Life Insurance Corporation of India (LIC)",
    "kind": "Life insurer",
    "description": "Public-sector life insurer offering term, endowment, pension and other life products.",
    "website": "https://licindia.in"
  },
  {
    "category": "insurance",
    "order": 2,
    "name": "HDFC Life",
    "kind": "Life insurer",
    "description": "Private life insurer offering term, savings, pension and protection plans.",
    "website": "https://www.hdfclife.com"
  },
  {
    "category": "insurance",
    "order": 3,
    "name": "SBI Life Insurance",
    "kind": "Life insurer",
    "description": "Life insurer offering protection, savings and pension products.",
    "website": "https://www.sbilife.co.in"
  },
  {
    "category": "insurance",
    "order": 4,
    "name": "ICICI Prudential Life Insurance",
    "kind": "Life insurer",
    "description": "Life insurer offering term, savings and retirement solutions.",
    "website": "https://www.iciciprulife.com"
  },
  {
    "category": "insurance",
    "order": 5,
    "name": "Axis Max Life Insurance",
    "kind": "Life insurer",
    "description": "Life insurer (formerly Max Life) offering term, savings and retirement plans.",
    "website": "https://www.maxlifeinsurance.com"
  },
  {
    "category": "insurance",
    "order": 6,
    "name": "Tata AIA Life Insurance",
    "kind": "Life insurer",
    "description": "Life insurer offering protection, savings and wealth plans.",
    "website": "https://www.tataaia.com"
  },
  {
    "category": "insurance",
    "order": 7,
    "name": "Star Health and Allied Insurance",
    "kind": "Health insurer",
    "description": "Standalone health insurer offering individual, family and senior-citizen health plans.",
    "website": "https://www.starhealth.in"
  },
  {
    "category": "insurance",
    "order": 8,
    "name": "HDFC ERGO General Insurance",
    "kind": "General insurer",
    "description": "General insurer offering health, motor, travel and home insurance.",
    "website": "https://www.hdfcergo.com"
  },
  {
    "category": "insurance",
    "order": 9,
    "name": "Niva Bupa Health Insurance",
    "kind": "Health insurer",
    "description": "Standalone health insurer offering individual and family health cover.",
    "website": "https://www.nivabupa.com"
  },
  {
    "category": "insurance",
    "order": 10,
    "name": "Bajaj Allianz General Insurance",
    "kind": "General insurer",
    "description": "General insurer offering motor, health, travel and property insurance.",
    "website": "https://www.bajajallianz.com"
  }
]
};
