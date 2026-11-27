import { NextResponse } from "next/server";
import { cidFromTelegramMessage, appendMessage } from "@/features/support/store";

export async function POST(req: Request) {
  try {
    const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
    if (webhookSecret) {
      const headerSecret = req.headers.get("x-telegram-bot-api-secret-token");
      if (headerSecret !== webhookSecret) {
        return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
      }
    }

    const update = await req.json();
    const msg = update?.message;

    if (!msg?.reply_to_message || !msg?.text) {
      return NextResponse.json({ ok: true, note: "Ignored non-reply" });
    }

    const replyToId = msg.reply_to_message.message_id;
    const cid = await cidFromTelegramMessage(replyToId);

    if (!cid) {
      return NextResponse.json({ ok: true, note: "Conversation CID not found for message" });
    }

    const agentName = msg.from?.first_name || "Support Team";

    await appendMessage(cid, {
      role: "human",
      text: msg.text,
      agent: agentName,
      at: Date.now(),
    });

    return NextResponse.json({ ok: true, cid });
  } catch (err: any) {
    console.error("Telegram webhook error:", err);
    return NextResponse.json({ ok: false, error: "Internal error" }, { status: 500 });
  }
}
