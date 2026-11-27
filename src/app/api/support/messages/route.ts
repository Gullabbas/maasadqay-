import { NextResponse } from "next/server";
import { getConversation } from "@/features/support/store";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const cid = searchParams.get("cid");
    const after = Number(searchParams.get("after") || 0);

    if (!cid) {
      return NextResponse.json({ ok: false, error: "Missing cid parameter" }, { status: 400 });
    }

    const conv = await getConversation(cid);
    if (!conv) {
      return NextResponse.json({ ok: true, messages: [], status: "active" });
    }

    const filtered = conv.messages.filter((m) => m.at > after);

    return NextResponse.json({
      ok: true,
      status: conv.status,
      messages: filtered,
    });
  } catch (err: any) {
    console.error("Messages polling error:", err);
    return NextResponse.json({ ok: false, error: "Internal error" }, { status: 500 });
  }
}
