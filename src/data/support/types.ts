export type Lang = "en" | "ur" | "roman";

export type KBCategory =
  | "delivery"
  | "orders"
  | "payment"
  | "returns"
  | "sizing"
  | "products"
  | "offers"
  | "store"
  | "account"
  | "smalltalk"
  | "complaint";

export interface KBEntry {
  id: string;
  category: KBCategory;
  intent: string;
  patterns: string[];
  keywords: string[];
  answer: Record<Lang, string>;
  followUps?: string[];
  verified: boolean;
  handoffIfFollowUp?: boolean;
  updatedAt: string;
}

export interface SupportChatMessage {
  id: string;
  role: "user" | "bot" | "human" | "system";
  text: string;
  timestamp: string;
  agentName?: string;
  chips?: string[];
  productCard?: {
    id: string;
    sku: string;
    name: string;
    price: number;
    originalPrice: number;
    image: string;
    sizes: string[];
    slug: string;
  };
  trackingCard?: {
    orderId: string;
    status: string;
    trackingUrl: string;
    estimatedDelivery?: string;
  };
  policyCard?: {
    title: string;
    snippet: string;
    url: string;
  };
  sizeChartCard?: {
    title: string;
    category: string;
  };
}

export interface SupportTicket {
  id: string;
  cid: string;
  reason: "requested" | "angry" | "low_confidence" | "unverified" | "callback";
  customerName?: string;
  customerPhone?: string;
  pageUrl?: string;
  status: "waiting_human" | "agent_reply" | "resolved" | "callback_pending";
  createdAt: string;
  updatedAt: string;
  transcript: Array<{ role: "user" | "bot" | "human" | "system"; text: string; at: string }>;
  unansweredQuery?: string;
}

export interface SupportAnalytics {
  totalChats: number;
  botResolved: number;
  handedOff: number;
  topIntents: Array<{ intent: string; count: number }>;
  handoffReasons: Record<string, number>;
  unansweredCount: number;
}
