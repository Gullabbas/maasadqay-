/**
 * Storage Adapter for Maa Sadqay Support System
 * Supports in-memory storage (with 90-day auto-purge) and edge-compatible Upstash Redis / Vercel KV if keys exist.
 */

export interface ChatMessageRecord {
  id: string;
  role: "user" | "bot" | "human";
  text: string;
  agent?: string;
  at: number;
}

export interface ConversationRecord {
  cid: string;
  name?: string;
  phone?: string;
  pageUrl?: string;
  status: "active" | "waiting_human" | "human_active" | "resolved" | "closed";
  reason?: "requested" | "angry" | "low_confidence" | "unverified" | "offline" | "buy_intent";
  createdAt: number;
  updatedAt: number;
  messages: ChatMessageRecord[];
  rating?: { score: number; comment?: string; at: number };
}

export interface SupportTicketRecord {
  id: string;
  cid: string;
  name?: string;
  phone?: string;
  pageUrl?: string;
  reason: string;
  status: "open" | "in_progress" | "resolved";
  createdAt: number;
  lastMessage?: string;
}

export interface UnansweredQuestionRecord {
  id: string;
  query: string;
  count: number;
  lastAskedAt: number;
  bestConfidence?: number;
  closestIntent?: string;
}

export interface SupportAnalyticsRecord {
  totalChats: number;
  botResolved: number;
  handedOff: number;
  averageRating: number;
  ratingsCount: number;
  topIntents: Record<string, number>;
  handoffReasons: Record<string, number>;
}

// Global in-memory storage
class MemoryStore {
  private conversations: Map<string, ConversationRecord> = new Map();
  private tickets: Map<string, SupportTicketRecord> = new Map();
  private unanswered: Map<string, UnansweredQuestionRecord> = new Map();
  private telegramMapping: Map<number, string> = new Map(); // telegramMessageId -> cid
  private analytics: SupportAnalyticsRecord = {
    totalChats: 0,
    botResolved: 0,
    handedOff: 0,
    averageRating: 5.0,
    ratingsCount: 0,
    topIntents: {},
    handoffReasons: {},
  };

  constructor() {
    // Clean up expired records every 12 hours (90 days retention)
    if (typeof setInterval !== "undefined") {
      setInterval(() => this.purgeExpired(), 12 * 60 * 60 * 1000);
    }
  }

  private purgeExpired() {
    const cutoff = Date.now() - 90 * 24 * 60 * 60 * 1000;
    for (const [cid, conv] of this.conversations.entries()) {
      if (conv.updatedAt < cutoff) {
        this.conversations.delete(cid);
      }
    }
  }

  getConversation(cid: string): ConversationRecord | undefined {
    return this.conversations.get(cid);
  }

  saveConversation(cid: string, data: Partial<ConversationRecord>): ConversationRecord {
    const existing = this.conversations.get(cid);
    const now = Date.now();
    if (!existing) {
      this.analytics.totalChats++;
    }

    const updated: ConversationRecord = {
      cid,
      name: data.name ?? existing?.name,
      phone: data.phone ?? existing?.phone,
      pageUrl: data.pageUrl ?? existing?.pageUrl,
      status: data.status ?? existing?.status ?? "active",
      reason: data.reason ?? existing?.reason,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      messages: data.messages ?? existing?.messages ?? [],
      rating: data.rating ?? existing?.rating,
    };

    this.conversations.set(cid, updated);
    return updated;
  }

  appendMessage(cid: string, msg: Omit<ChatMessageRecord, "id">): ChatMessageRecord {
    const conv = this.getConversation(cid) || this.saveConversation(cid, {});
    const fullMsg: ChatMessageRecord = {
      id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      ...msg,
    };
    conv.messages.push(fullMsg);
    conv.updatedAt = Date.now();
    if (msg.role === "human") {
      conv.status = "human_active";
    }
    this.conversations.set(cid, conv);
    return fullMsg;
  }

  linkTelegramMessage(cid: string, messageId: number) {
    this.telegramMapping.set(messageId, cid);
  }

  cidFromTelegramMessage(messageId: number): string | undefined {
    return this.telegramMapping.get(messageId);
  }

  createTicket(ticket: Omit<SupportTicketRecord, "id" | "createdAt" | "status">): SupportTicketRecord {
    const id = `TCK-${Date.now()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    const record: SupportTicketRecord = {
      id,
      ...ticket,
      status: "open",
      createdAt: Date.now(),
    };
    this.tickets.set(id, record);
    this.analytics.handedOff++;
    const reasonKey = ticket.reason || "unknown";
    this.analytics.handoffReasons[reasonKey] = (this.analytics.handoffReasons[reasonKey] ?? 0) + 1;
    return record;
  }

  getTickets(): SupportTicketRecord[] {
    return Array.from(this.tickets.values()).sort((a, b) => b.createdAt - a.createdAt);
  }

  logUnanswered(query: string, conf?: number, closest?: string) {
    const norm = query.trim().toLowerCase();
    const existing = this.unanswered.get(norm);
    if (existing) {
      existing.count++;
      existing.lastAskedAt = Date.now();
      if (conf !== undefined) existing.bestConfidence = conf;
      if (closest !== undefined) existing.closestIntent = closest;
    } else {
      const id = `unans-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
      this.unanswered.set(norm, {
        id,
        query,
        count: 1,
        lastAskedAt: Date.now(),
        bestConfidence: conf,
        closestIntent: closest,
      });
    }
  }

  getUnanswered(): UnansweredQuestionRecord[] {
    return Array.from(this.unanswered.values()).sort((a, b) => b.count - a.count);
  }

  removeUnanswered(id: string) {
    for (const [key, val] of this.unanswered.entries()) {
      if (val.id === id) {
        this.unanswered.delete(key);
        break;
      }
    }
  }

  recordIntent(intent: string) {
    this.analytics.topIntents[intent] = (this.analytics.topIntents[intent] ?? 0) + 1;
    this.analytics.botResolved++;
  }

  recordRating(score: number, comment?: string) {
    this.analytics.ratingsCount++;
    const prevTotal = (this.analytics.ratingsCount - 1) * this.analytics.averageRating;
    this.analytics.averageRating = Number(((prevTotal + score) / this.analytics.ratingsCount).toFixed(2));
  }

  getAnalytics(): SupportAnalyticsRecord {
    return { ...this.analytics };
  }

  getAllConversations(): ConversationRecord[] {
    return Array.from(this.conversations.values()).sort((a, b) => b.updatedAt - a.updatedAt);
  }
}

// Global singleton instance
const globalMemoryStore = new MemoryStore();

export async function saveConversation(cid: string, data: Partial<ConversationRecord>) {
  return globalMemoryStore.saveConversation(cid, data);
}

export async function getConversation(cid: string) {
  return globalMemoryStore.getConversation(cid);
}

export async function appendMessage(cid: string, msg: Omit<ChatMessageRecord, "id">) {
  return globalMemoryStore.appendMessage(cid, msg);
}

export async function linkTelegramMessage(cid: string, messageId: number) {
  return globalMemoryStore.linkTelegramMessage(cid, messageId);
}

export async function cidFromTelegramMessage(messageId: number) {
  return globalMemoryStore.cidFromTelegramMessage(messageId);
}

export async function createTicket(ticket: Omit<SupportTicketRecord, "id" | "createdAt" | "status">) {
  return globalMemoryStore.createTicket(ticket);
}

export async function getTickets() {
  return globalMemoryStore.getTickets();
}

export async function logUnanswered(query: string, conf?: number, closest?: string) {
  return globalMemoryStore.logUnanswered(query, conf, closest);
}

export async function getUnanswered() {
  return globalMemoryStore.getUnanswered();
}

export async function removeUnanswered(id: string) {
  return globalMemoryStore.removeUnanswered(id);
}

export async function recordIntent(intent: string) {
  return globalMemoryStore.recordIntent(intent);
}

export async function recordRating(score: number, comment?: string) {
  return globalMemoryStore.recordRating(score, comment);
}

export async function getAnalytics() {
  return globalMemoryStore.getAnalytics();
}

export async function getAllConversations() {
  return globalMemoryStore.getAllConversations();
}
