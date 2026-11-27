import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  getAnalytics,
  getUnanswered,
  getTickets,
  getAllConversations,
  removeUnanswered,
} from "@/features/support/store";
import { KB } from "@/data/support/knowledge";
import { matchIntent } from "@/features/support/engine/match";

const COOKIE_NAME = "support_admin_session";

async function isAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const session = cookieStore.get(COOKIE_NAME);
  return !!session?.value;
}

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const analytics = await getAnalytics();
  const unanswered = await getUnanswered();
  const tickets = await getTickets();
  const conversations = await getAllConversations();

  return NextResponse.json({
    ok: true,
    data: {
      analytics,
      unanswered,
      tickets,
      conversations,
      kbCount: KB.length,
      kb: KB,
    },
  });
}

export async function POST(req: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { action } = body;

    // Test a message against the matcher
    if (action === "test_matcher") {
      const { message } = body;
      const match = matchIntent(message || "");
      return NextResponse.json({
        ok: true,
        match,
      });
    }

    // Dismiss or resolve an unanswered query
    if (action === "dismiss_unanswered") {
      const { id } = body;
      await removeUnanswered(id);
      return NextResponse.json({ ok: true });
    }

    // Promote unanswered question to KB
    if (action === "promote_faq") {
      const { unansweredId, newEntry } = body;
      if (newEntry && newEntry.id) {
        // Add into KB in-memory array
        KB.push({
          id: newEntry.id,
          category: newEntry.category || "products",
          intent: newEntry.intent || newEntry.id,
          patterns: newEntry.patterns || [],
          keywords: newEntry.keywords || [],
          answer: newEntry.answer || {
            en: newEntry.answerEn || "",
            roman: newEntry.answerRoman || "",
            ur: newEntry.answerUr || "",
          },
          followUps: newEntry.followUps || ["Shop Now", "Talk to Team"],
          verified: true,
          updatedAt: new Date().toISOString().split("T")[0],
        });
      }
      if (unansweredId) {
        await removeUnanswered(unansweredId);
      }
      return NextResponse.json({ ok: true, kbCount: KB.length });
    }

    return NextResponse.json({ ok: false, error: "Unknown action" }, { status: 400 });
  } catch (err: any) {
    console.error("Admin POST error:", err);
    return NextResponse.json({ ok: false, error: "Internal error" }, { status: 500 });
  }
}
