import { NextResponse } from "next/server";
import { z } from "zod";
import { detectLanguage } from "@/features/support/engine/language-detect";
import { matchIntent } from "@/features/support/engine/match";
import { decide, Decision } from "@/features/support/engine/decide";
import { isWithinBusinessHours, getBusinessHoursNotice } from "@/data/support/hours";
import { KB } from "@/data/support/knowledge";
import {
  saveConversation,
  appendMessage,
  logUnanswered,
  recordIntent,
  createTicket,
} from "@/features/support/store";

const ChatRequestSchema = z.object({
  cid: z.string().min(4).max(100),
  message: z.string().min(1).max(1000),
  name: z.string().max(60).optional(),
  phone: z.string().max(30).optional(),
  pageUrl: z.string().max(500).optional(),
  lowCount: z.number().int().min(0).max(10).optional().default(0),
});

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const parsed = ChatRequestSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Invalid request payload" },
        { status: 400 }
      );
    }

    const { cid, message, name, phone, pageUrl, lowCount } = parsed.data;

    // Detect language and match intents
    const lang = detectLanguage(message);
    const match = matchIntent(message);
    const decision: Decision = decide(
      message,
      { lowConfidenceStreak: lowCount, lang },
      match
    );

    // Save incoming user message
    await appendMessage(cid, {
      role: "user",
      text: message,
      at: Date.now(),
    });

    // Check business hours
    const withinHours = isWithinBusinessHours();

    // 1. Bot Answer Decision
    if (decision.type === "answer") {
      const entry = KB.find((e) => e.id === decision.entryId);
      if (entry) {
        await recordIntent(entry.intent);
        const text = entry.answer[lang] || entry.answer.en;
        const chips = entry.followUps || ["Track my order", "Delivery charges", "Talk to team"];

        await appendMessage(cid, {
          role: "bot",
          text,
          at: Date.now(),
        });

        return NextResponse.json({
          ok: true,
          type: "answer",
          text,
          lang,
          chips,
          withinHours,
          verified: entry.verified,
        });
      }
    }

    // 2. Order Lookup Decision
    if (decision.type === "order_lookup") {
      const res = decision.result;
      const text = res.message ? res.message[lang] || res.message.en : "";
      await recordIntent("order_tracking");

      await appendMessage(cid, {
        role: "bot",
        text,
        at: Date.now(),
      });

      return NextResponse.json({
        ok: true,
        type: "order_lookup",
        lookupType: res.type,
        text,
        lang,
        orderId: res.orderId,
        trackingUrl: res.trackingUrl,
        chips: res.quickChips,
        withinHours,
      });
    }

    // 2b. Return & Exchange Flow Decision (Retention, Motivation & Ticket Submission)
    if (decision.type === "return_flow") {
      const res = decision.result;
      const text = res.message ? res.message[lang] || res.message.en : "";
      await recordIntent(
        res.step === "submitted_return"
          ? "return_request"
          : res.step === "submitted_exchange"
          ? "exchange_request"
          : "return_inquiry"
      );

      // If customer submitted a return or exchange ticket, register it in the system
      if (res.ticket) {
        await createTicket({
          cid,
          name: name || res.ticket.name || "Customer",
          phone: phone || res.ticket.phone || "0315-4245424",
          pageUrl,
          reason: res.ticket.type === "return" ? "return_request" : "exchange_request",
          lastMessage: `[${res.ticket.ticketId}] Order: ${res.ticket.orderId} - ${message}`,
        });
      }

      await appendMessage(cid, {
        role: "bot",
        text,
        at: Date.now(),
      });

      return NextResponse.json({
        ok: true,
        type: "return_flow",
        step: res.step,
        text,
        lang,
        ticket: res.ticket,
        chips: res.quickChips,
        withinHours,
      });
    }

    // 3. Product Catalog Lookup Decision
    if (decision.type === "catalog_lookup") {
      const res = decision.result;
      const text = res.message ? res.message[lang] || res.message.en : "";
      await recordIntent("catalog_inquiry");

      await appendMessage(cid, {
        role: "bot",
        text,
        at: Date.now(),
      });

      return NextResponse.json({
        ok: true,
        type: "catalog_lookup",
        text,
        lang,
        product: res.product,
        chips: res.quickChips,
        withinHours,
      });
    }

    // 4. Buy Intent / Switch to Order Flow
    if (decision.type === "buy_flow") {
      const text =
        lang === "ur"
          ? "زبردست انتخاب! 🎉 آپ اس چیٹ کے اوپر 'Place an order' پر ٹیپ کر کے فوری کیش آن ڈیلیوری پر آرڈر بک کر سکتے ہیں، یا اپنا مطلوبہ سوٹ اور سائز مجھے بتائیں!"
          : lang === "roman"
          ? "Zabardast! 🎉 Aap is chat ke top par 'Place an order' par tap kar ke direct Cash on Delivery order de sakte hain, ya mujhe outfit ka naam aur size batayein!"
          : "Wonderful choice! 🎉 You can switch to 'Place an order' mode right at the top to book via Cash on Delivery, or tell me which design and size you want!";

      await appendMessage(cid, {
        role: "bot",
        text,
        at: Date.now(),
      });

      return NextResponse.json({
        ok: true,
        type: "buy_flow",
        text,
        lang,
        chips: ["Switch to Order Mode", "Boys Eastern Wear", "Toddler Range", "Accessories"],
        withinHours,
      });
    }

    // 5. Clarify Decision
    if (decision.type === "clarify") {
      await logUnanswered(message, match.best?.[1], match.best?.[0]);

      let clarifyText = "";
      let chips: string[] = [];

      if (decision.options.length > 0) {
        const optionEntries = decision.options
          .map((id) => KB.find((e) => e.id === id))
          .filter(Boolean);

        chips = optionEntries.map((e) => e!.followUps?.[0] || e!.intent);
        if (chips.length === 0) {
          chips = ["Delivery & Charges", "Size Chart", "Return Policy", "Talk to Team"];
        }

        clarifyText =
          lang === "ur"
            ? "کیا آپ کا مطلب مندرجہ ذیل میں سے کسی موضوع کے بارے میں جاننا ہے؟"
            : lang === "roman"
            ? "Kya aap in mein se kisi cheez ke bare mein pochna chahte hain?"
            : "Could you clarify what you mean? You can choose one of these quick options:";
      } else {
        chips = ["Track an Order", "Delivery & Charges", "Size Chart", "Talk to Team"];
        clarifyText =
          lang === "ur"
            ? "میں آپ کی بات پوری طرح سمجھ نہیں سکا۔ کیا آپ ان میں سے کسی بات کے متعلق جاننا چاہتے ہیں؟"
            : lang === "roman"
            ? "Main aap ki baat theek se samajh nahi paya. Kya aap in options mein se kisi ke bare mein janna chahte hain?"
            : "I didn't quite catch that. Would one of these helpful topics answer your question?";
      }

      await appendMessage(cid, {
        role: "bot",
        text: clarifyText,
        at: Date.now(),
      });

      return NextResponse.json({
        ok: true,
        type: "clarify",
        text: clarifyText,
        lang,
        chips,
        withinHours,
      });
    }

    // 6. Human Handoff Decision
    if (decision.type === "handoff") {
      await logUnanswered(message, match.best?.[1], `handoff_${decision.reason}`);

      const bridgeText =
        lang === "ur"
          ? "میں چاہوں گا کہ آپ کا مسئلہ فوری اور تسلی بخش حل ہو، اس لیے میں آپ کو ہماری ٹیم سے کنیکٹ کر رہا ہوں۔ میں نے ہماری تمام گفتگو ٹیم تک پہنچا دی ہے تاکہ آپ کو کچھ دہرانا نہ پڑے! 🤝"
          : lang === "roman"
          ? "Main chahta hoon ke aap ka masla achi tarah hal ho, is liye main hamari Lahore team ko sath le kar aa raha hoon. Maine tamam baat un tak pohancha di hai taake aap ko dobara na batana paray! 🤝"
          : "I want to make sure this gets sorted properly, so I'm bringing in our Lahore team. I've shared everything we've discussed so you won't need to repeat it! 🤝";

      const hoursNotice = withinHours ? "" : `\n\n${getBusinessHoursNotice(lang)}`;
      const finalText = `${bridgeText}${hoursNotice}`;

      await appendMessage(cid, {
        role: "bot",
        text: finalText,
        at: Date.now(),
      });

      await saveConversation(cid, {
        status: "waiting_human",
        reason: decision.reason,
      });

      return NextResponse.json({
        ok: true,
        type: "handoff",
        reason: decision.reason,
        text: finalText,
        lang,
        withinHours,
        whatsappUrl: `https://wa.me/923154245424?text=${encodeURIComponent(
          `Assalam o Alaikum Maa Sadqay team! I need assistance regarding my query:\n"${message}"\n(Ref: ${cid})`
        )}`,
        chips: ["Continue on WhatsApp", "Leave Phone for Callback", "Place an order"],
      });
    }

    return NextResponse.json({ ok: false, error: "Unhandled decision" }, { status: 500 });
  } catch (error: any) {
    console.error("Support chat API error:", error);
    return NextResponse.json(
      { ok: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
