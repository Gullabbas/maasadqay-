import { NextResponse } from "next/server";
import { z } from "zod";
import {
  saveConversation,
  linkTelegramMessage,
  createTicket,
} from "@/features/support/store";

const HandoffBodySchema = z.object({
  cid: z.string().min(4).max(100),
  reason: z.enum(["requested", "angry", "low_confidence", "unverified", "offline", "buy_intent"]).default("requested"),
  name: z.string().max(60).optional(),
  phone: z
    .string()
    .regex(/^(\+92|0)?3\d{9}$/, "Please enter a valid Pakistani mobile number (e.g. 0315-4245424)")
    .optional(),
  pageUrl: z.string().max(500).optional(),
  transcript: z
    .array(
      z.object({
        role: z.enum(["user", "bot", "human"]),
        text: z.string().max(2000),
      })
    )
    .max(50)
    .optional(),
});

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const parsed = HandoffBodySchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, errors: parsed.error.format() },
        { status: 400 }
      );
    }

    const d = parsed.data;

    // Update conversation record in store
    await saveConversation(d.cid, {
      name: d.name,
      phone: d.phone,
      pageUrl: d.pageUrl,
      status: "waiting_human",
      reason: d.reason,
    });

    // Create a support ticket in store
    const lastMsg = d.transcript && d.transcript.length > 0 ? d.transcript[d.transcript.length - 1].text : undefined;
    const ticket = await createTicket({
      cid: d.cid,
      name: d.name,
      phone: d.phone,
      pageUrl: d.pageUrl,
      reason: d.reason,
      lastMessage: lastMsg,
    });

    const whatsappSummary =
      `Assalam o Alaikum Maa Sadqay Team!\n` +
      `New Support Ticket: ${ticket.id}\n` +
      (d.name ? `Customer: ${d.name}\n` : "") +
      (d.phone ? `Phone: ${d.phone}\n` : "") +
      `Reason: ${d.reason}\n` +
      (lastMsg ? `Query: "${lastMsg}"\n` : "") +
      `Ref CID: ${d.cid}`;

    const whatsappUrl = `https://wa.me/923154245424?text=${encodeURIComponent(whatsappSummary)}`;

    let telegramDelivered = false;

    // Dispatch to Telegram support group if credentials are set
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_SUPPORT_CHAT_ID;

    if (botToken && chatId) {
      try {
        const transcriptLines = (d.transcript || [])
          .slice(-10)
          .map((m) => `${m.role === "user" ? "👤" : m.role === "bot" ? "🤖" : "🧑‍💼"} ${m.text}`)
          .join("\n");

        const telegramText =
          `🆘 *Maa Sadqay Support Handoff*\n` +
          `• *Ticket:* \`${ticket.id}\`\n` +
          `• *Reason:* ${d.reason}\n` +
          `• *Customer:* ${d.name ?? "Anonymous"} (${d.phone ?? "No phone"})\n` +
          `• *Page:* ${d.pageUrl ?? "-"}\n\n` +
          `*Recent Transcript:*\n${transcriptLines}\n\n` +
          `*CID:* \`${d.cid}\`\n` +
          `_(Reply to this Telegram message to chat directly with the customer)_`;

        const r = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text: telegramText,
            parse_mode: "Markdown",
          }),
        });

        const j = await r.json();
        if (j.ok && j.result?.message_id) {
          telegramDelivered = true;
          await linkTelegramMessage(d.cid, j.result.message_id);
        }
      } catch (tgErr) {
        console.error("Telegram dispatch failed gracefully:", tgErr);
      }
    }

    return NextResponse.json({
      ok: true,
      delivered: telegramDelivered,
      ticketId: ticket.id,
      whatsappUrl,
    });
  } catch (err: any) {
    console.error("Handoff endpoint error:", err);
    return NextResponse.json({ ok: false, error: "Internal error" }, { status: 500 });
  }
}
