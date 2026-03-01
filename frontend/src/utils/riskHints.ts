const HINT_PATTERNS: { label: string; pattern: RegExp }[] = [
  { label: "Urgency / pressure language", pattern: /\b(urgent|immediately|within\s+\d+|asap|final\s+notice|act\s+now)\b/i },
  { label: "Account verification request", pattern: /\b(verify|verification|confirm\s+identity|validate)\b/i },
  { label: "Payment or banking change", pattern: /\b(bank|routing|account\s+number|invoice|payment|wire|transfer)\b/i },
  { label: "Credential harvesting", pattern: /\b(password|login|sign\s*in|credentials|2fa|otp|code)\b/i },
  { label: "Threat of suspension", pattern: /\b(suspend|locked|deactivated|terminated|limited)\b/i },
  { label: "Link present", pattern: /https?:\/\/\S+/i },
];

export function getRiskHints(text: string) {
  const hints = HINT_PATTERNS.filter((h) => h.pattern.test(text)).map((h) => h.label);
  return hints;
}

export function getInfluentialTokens(text: string) {
  const tokens = text
    .toLowerCase()
    .match(/\b[a-z0-9']+\b/g)
    ?.filter((t) => t.length > 3) || [];
  const keywords = [
    "verify",
    "urgent",
    "suspend",
    "account",
    "bank",
    "payment",
    "invoice",
    "login",
    "password",
    "secure",
    "confirm",
    "update",
    "wire",
    "transfer",
    "routing",
  ];
  const hits = tokens.filter((t) => keywords.includes(t));
  const unique = Array.from(new Set(hits));
  return unique.slice(0, 12);
}
