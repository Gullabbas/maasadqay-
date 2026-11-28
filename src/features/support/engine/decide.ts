import { matchIntent, MatchResult } from "./match";
import { lookupCatalog, CatalogLookupResult } from "./catalog-lookup";
import { lookupOrder, OrderLookupResult } from "./order-lookup";
import { handleReturns, ReturnHandlingResult } from "./returns-handler";
import { normalize } from "./normalize";
import { Lang } from "@/data/support/types";

// Explicit questions asking if the assistant is an AI or bot
export const BOT_IDENTITY_REGEX =
  /(are you a (bot|real person|human|ai)|bot ho|insan ho|asli banda ho|real person or bot|kya aap bot hain|کیا آپ بوٹ ہیں)/i;

// Requests to transfer to a human team member or speak on call
export const HUMAN_REGEX =
  /(speak with a human|talk to (a )?(human|person|agent|team)|connect (me )?(to )?(a )?(person|human|agent|team)|representative|insan se|bande se baat|call me|call karo|team se baat|rabta karao|بات کرنی|انسان سے|نمائندے سے بات)/i;

// Angry / consumer complaint / threat of escalation
export const ANGRY_REGEX =
  /(worst (service|experience)|fraud|scam|cheat|dhoka|bakwas|useless|refund me|legal|consumer court|consumer protection|police|fir|loot liya|بکواس|دھوکہ|فراڈ)/i;

// Intent to buy or place an order immediately (excluding "how to" inquiries, account questions, or error reports)
export const BUY_INTENT_REGEX =
  /^(?!.*(how (can|do|to)( i)? (place|buy|order)|tareeqa|procedure|guest checkout|click nahi|not working))(.*(place (an )?order|order (karna|place|dena|karo|karein|book)|mangwana hai|kharidna hai|buy (now|this)|purchase|checkout (my )?bag|checkout|add to cart).*)$/i;

export type DecisionReason = "requested" | "angry" | "low_confidence" | "unverified" | "buy_intent";

export type Decision =
  | { type: "handoff"; reason: DecisionReason }
  | { type: "buy_flow"; prompt?: string }
  | { type: "order_lookup"; result: OrderLookupResult }
  | { type: "return_flow"; result: ReturnHandlingResult }
  | { type: "catalog_lookup"; result: CatalogLookupResult }
  | { type: "answer"; entryId: string; confidence: number; verified: boolean }
  | { type: "clarify"; options: string[] };

export interface DecisionContext {
  lowConfidenceStreak: number;
  lastProductId?: string;
  lang?: Lang;
}

/**
 * High-level intent router and decision-making engine.
 */
export function decide(
  message: string,
  context: DecisionContext,
  matchRes?: MatchResult
): Decision {
  const text = message.trim();

  // 1. Check Bot Identity question FIRST (so it is not intercepted as human handoff request)
  if (BOT_IDENTITY_REGEX.test(text)) {
    return {
      type: "answer",
      entryId: "bot_identity",
      confidence: 1.0,
      verified: true,
    };
  }

  // 2. Check direct Human Representative request
  if (HUMAN_REGEX.test(text)) {
    return { type: "handoff", reason: "requested" };
  }

  // 3. Check Customer Anger / Frustration / De-escalation
  if (ANGRY_REGEX.test(text)) {
    return { type: "handoff", reason: "angry" };
  }

  const normText = normalize(text);

  // 4a. Check Return & Exchange Intent FIRST if return/defect keywords are present
  const hasReturnOrExchange =
    /(return|refund|wapsi|wapis|exchange|replace|badalna|defective|damaged|kharab|fitting|too tight|too big|too small|too loose|too large|^small$|^tight$|^loose$|^chota$|^bara$|chota|bara|tight|khula|size.*?(issue|problem|masla)|(^|\b)[1-4](\b|$)|واپسی|ریٹرن)/i.test(
      text
    ) ||
    /(return|refund|wapsi|wapis|exchange|replace|badalna|defective|damaged|kharab|fitting|too tight|too big|too small|too loose|too large|^small$|^tight$|^loose$|^chota$|^bara$|chota|bara|tight|khula|size.*?(issue|problem|masla)|(^|\b)[1-4](\b|$)|واپسی|ریٹرن)/i.test(
      normText
    );
  if (hasReturnOrExchange) {
    const returnRes = handleReturns(text, context.lang || "en");
    if (returnRes.handled) {
      return { type: "return_flow", result: returnRes };
    }
  }

  // 4b. Check Order Tracking Reference & Live Status
  const orderRes = lookupOrder(text, context.lang || "en");
  if (orderRes.detected) {
    return { type: "order_lookup", result: orderRes };
  }

  // 4c. General Return & Exchange Flow fallback
  const returnRes = handleReturns(text, context.lang || "en");
  if (returnRes.handled) {
    return { type: "return_flow", result: returnRes };
  }

  // 5. Check Buy Intent (e.g. "I want to place an order", "suit order karna hai")
  if (BUY_INTENT_REGEX.test(text)) {
    return { type: "buy_flow" };
  }

  // 6. Check Product Catalog Query
  const catalogRes = lookupCatalog(text, context.lang || "en");
  if (catalogRes.found) {
    return { type: "catalog_lookup", result: catalogRes };
  }

  // 7. Knowledge Base Match Evaluation
  const m = matchRes ?? matchIntent(text);
  const [bestId, bestConf] = m.best ?? ["", 0];
  const matchedEntry = m.matchedEntry;

  // High confidence match (>= 0.60)
  if (bestConf >= 0.60 && matchedEntry) {
    if (!matchedEntry.verified) {
      return { type: "handoff", reason: "unverified" };
    }
    return {
      type: "answer",
      entryId: bestId,
      confidence: bestConf,
      verified: matchedEntry.verified,
    };
  }

  // Medium confidence: Offer clarification
  if (bestConf >= 0.40) {
    const candidateIds = [m.best?.[0], m.runnerUp?.[0]].filter(Boolean) as string[];
    return { type: "clarify", options: candidateIds };
  }

  // Low confidence streak: If failed twice in a row, trigger gentle human handoff
  if (context.lowConfidenceStreak >= 1) {
    return { type: "handoff", reason: "low_confidence" };
  }

  return { type: "clarify", options: [] };
}
