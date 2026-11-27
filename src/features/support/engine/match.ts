import { KB } from "@/data/support/knowledge";
import { KBEntry } from "@/data/support/types";
import { normalize, expand } from "./normalize";

interface IndexedPattern {
  id: string;
  entry: KBEntry;
  raw: string;
  normalized: string;
  expanded: string;
  words: string[];
  isMultiWord: boolean;
}

// Pre-index multi-word patterns and single-phrase examples
const INDEXED_PATTERNS: IndexedPattern[] = KB.flatMap((entry) => {
  return entry.patterns.map((p) => {
    const norm = normalize(p);
    const exp = expand(norm);
    const words = norm.split(" ").filter((w) => w.length > 1);
    return {
      id: entry.id,
      entry,
      raw: p,
      normalized: norm,
      expanded: exp,
      words,
      isMultiWord: words.length >= 2,
    };
  });
});

// Common English and Urdu stopwords to avoid generic single-token overmatching
const STOPWORDS = new Set([
  "is", "the", "a", "an", "what", "are", "do", "you", "for", "in", "to", "my", "your",
  "hai", "hain", "kya", "kiya", "ka", "ki", "ke", "ko", "se", "mein", "me", "par", "pe",
  "ye", "yeh", "wo", "woh", "sirf", "bhi", "and", "or", "aur", "ya", "can", "i", "we",
  "ham", "aap", "tum", "mera", "meri", "mere", "apka", "aapka", "karo", "karein", "please"
]);

function tokenize(text: string): string[] {
  return text
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));
}

/**
 * Calculates Levenshtein distance between two short strings
 */
function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = i;
    for (let j = 1; j <= b.length; j++) {
      const val = a[i - 1] === b[j - 1] ? row[j - 1] : Math.min(row[j - 1], prev, row[j]) + 1;
      row[j - 1] = prev;
      prev = val;
    }
    row[b.length] = prev;
  }
  return row[b.length];
}

function tokenSimilarity(qToken: string, tToken: string): number {
  if (qToken === tToken) return 1.0;
  if (qToken.length < 4 || tToken.length < 4) return 0;
  if (tToken.includes(qToken) || qToken.includes(tToken)) return 0.85;

  const maxDiff = Math.min(qToken.length, tToken.length) > 5 ? 2 : 1;
  const dist = levenshtein(qToken, tToken);
  if (dist <= maxDiff) {
    return 1 - dist / Math.max(qToken.length, tToken.length);
  }
  return 0;
}

export interface MatchResult {
  best?: [string, number];
  runnerUp?: [string, number];
  matchedEntry?: KBEntry;
  scores: Record<string, number>;
}

/**
 * High accuracy fuzzy matcher that prioritizes exact phrase matches, multi-token overlap,
 * and semantic intent keywords.
 */
export function matchIntent(message: string): MatchResult {
  const normQuery = normalize(message);
  const expQuery = expand(normQuery);

  const queryTokens = [...new Set([...tokenize(normQuery), ...tokenize(expQuery)])];

  if (!normQuery || queryTokens.length === 0) {
    return { scores: {} };
  }

  const scores: Record<string, number> = {};

  // 1. Evaluate Pattern Matches
  for (const pat of INDEXED_PATTERNS) {
    // Exact full sentence match
    if (normQuery === pat.normalized || expQuery === pat.expanded) {
      scores[pat.id] = Math.max(scores[pat.id] ?? 0, 1.0);
      continue;
    }

    // Multi-word phrase containment (e.g. "delivery kitne din", "how many days", "free shipping")
    if (pat.isMultiWord) {
      if (normQuery.includes(pat.normalized) || expQuery.includes(pat.expanded)) {
        const lengthFactor = Math.min(0.2, (pat.normalized.length / 50) * 0.2);
        scores[pat.id] = Math.max(scores[pat.id] ?? 0, 0.85 + lengthFactor);
      }
    }

    // Token overlap between query and pattern
    const patternTokens = pat.words.filter((w) => !STOPWORDS.has(w));
    if (patternTokens.length > 0) {
      let matchedTokens = 0;
      for (const qToken of queryTokens) {
        for (const pToken of patternTokens) {
          const sim = tokenSimilarity(qToken, pToken);
          if (sim >= 0.8) {
            matchedTokens += sim;
            break;
          }
        }
      }

      if (matchedTokens > 0) {
        const qCoverage = matchedTokens / queryTokens.length;
        const pCoverage = matchedTokens / patternTokens.length;
        const f1 = (2 * qCoverage * pCoverage) / (qCoverage + pCoverage + 0.001);
        // Scale f1 to a confidence contribution
        const confidence = f1 * 0.82;
        scores[pat.id] = Math.max(scores[pat.id] ?? 0, confidence);
      }
    }
  }

  // 2. Intent Keyword Scoring & Specificity Boosts
  for (const entry of KB) {
    let kwHits = 0;
    for (const kw of entry.keywords) {
      const normKw = normalize(kw);
      const expKw = expand(normKw);

      // Check multi-word keyword phrase (e.g. "shipping fee", "free shipping", "size chart")
      if (normKw.includes(" ")) {
        if (normQuery.includes(normKw) || expQuery.includes(expKw)) {
          kwHits += 2.0; // Strong signal
        }
      } else {
        // Single distinct keyword
        if (!STOPWORDS.has(normKw)) {
          const hasWord = queryTokens.some((qt) => tokenSimilarity(qt, normKw) >= 0.85 || tokenSimilarity(qt, expKw) >= 0.85);
          if (hasWord) {
            kwHits += 1.0;
          }
        }
      }
    }

    if (kwHits > 0) {
      const current = scores[entry.id] ?? 0;
      scores[entry.id] = Math.min(1.0, current + 0.14 * kwHits);
    }
  }

  // 3. Disambiguation rules for closely related intents
  // A. Shipping Charges vs Delivery Time:
  const isAskingCharges =
    normQuery.includes("charge") ||
    normQuery.includes("fee") ||
    normQuery.includes("cost") ||
    normQuery.includes("free") ||
    normQuery.includes("kharcha") ||
    normQuery.includes("rate");

  if (isAskingCharges && scores["shipping_charges"]) {
    scores["shipping_charges"] = Math.min(1.0, (scores["shipping_charges"] ?? 0) + 0.25);
    if (scores["delivery_time"] && !normQuery.includes("din") && !normQuery.includes("day")) {
      scores["delivery_time"] = Math.min(0.35, scores["delivery_time"] * 0.5);
    }
  }

  // B. Courier Service vs Delivery Time:
  const isAskingCourier =
    normQuery.includes("courier") ||
    normQuery.includes("tcs") ||
    normQuery.includes("trax") ||
    normQuery.includes("leopard");

  if (isAskingCourier) {
    scores["cities_covered"] = Math.min(1.0, (scores["cities_covered"] ?? 0) + 0.3);
  }

  // C. Delivery Address change vs Store Address vs Order Modification:
  if (
    normQuery.includes("delivery address") ||
    normQuery.includes("change address") ||
    normQuery.includes("update address") ||
    normQuery.includes("address update") ||
    normQuery.includes("address ghalat")
  ) {
    scores["change_address"] = 1.0;
  }

  // C2. Modify size or items in placed order:
  if (
    (normQuery.includes("size") || normQuery.includes("item") || normQuery.includes("outfit")) &&
    (normQuery.includes("change") || normQuery.includes("modify") || normQuery.includes("badal") || normQuery.includes("swap")) &&
    (normQuery.includes("order") || normQuery.includes("placed"))
  ) {
    scores["modify_order"] = 1.0;
  }

  // D. Store Timings vs Store Location:
  if (
    normQuery.includes("timing") ||
    normQuery.includes("hours") ||
    normQuery.includes("khulti") ||
    normQuery.includes("opening") ||
    normQuery.includes("closing")
  ) {
    scores["store_timings"] = 1.0;
    if (scores["store_location"]) {
      scores["store_location"] = 0.3;
    }
  }

  // E. Contact / WhatsApp / Email helpline:
  const isAskingContact =
    normQuery.includes("whatsapp") ||
    normQuery.includes("phone") ||
    normQuery.includes("number") ||
    normQuery.includes("call") ||
    normQuery.includes("rabta") ||
    normQuery.includes("email");

  if (isAskingContact) {
    scores["contact_helpline"] = 1.0;
    if (scores["store_location"]) {
      scores["store_location"] = 0.3;
    }
  }

  // F. Refund process vs delivery time:
  if (normQuery.includes("refund")) {
    scores["refund_process"] = 1.0;
    if (scores["delivery_time"]) {
      scores["delivery_time"] = 0.2;
    }
  }

  // G. Account creation & guest ordering:
  if (
    normQuery.includes("account") ||
    normQuery.includes("guest") ||
    normQuery.includes("login")
  ) {
    scores["account_login"] = Math.max(scores["account_login"] ?? 0, 0.90);
  }

  // H. Website errors & technical issues:
  if (
    (normQuery.includes("cart") || normQuery.includes("website") || normQuery.includes("site") || normQuery.includes("checkout button")) &&
    (normQuery.includes("working") || normQuery.includes("error") || normQuery.includes("issue") || normQuery.includes("problem") || normQuery.includes("masla") || normQuery.includes("crash") || normQuery.includes("click nahi"))
  ) {
    scores["website_issues"] = Math.max(scores["website_issues"] ?? 0, 0.95);
  }

  // I. How to order questions:
  if (
    (normQuery.includes("how") || normQuery.includes("kaise") || normQuery.includes("tareeqa")) &&
    (normQuery.includes("order") || normQuery.includes("buy") || normQuery.includes("kharid"))
  ) {
    scores["how_to_order"] = Math.max(scores["how_to_order"] ?? 0, 0.95);
  }

  // Rank results
  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const best = ranked[0];
  const runnerUp = ranked[1];
  const matchedEntry = best ? KB.find((e) => e.id === best[0]) : undefined;

  return {
    best,
    runnerUp,
    matchedEntry,
    scores,
  };
}
