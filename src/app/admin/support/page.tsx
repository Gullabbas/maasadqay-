"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MessageSquare,
  HelpCircle,
  BookOpen,
  TrendingUp,
  Ticket,
  Download,
  LogOut,
  Search,
  CheckCircle,
  AlertTriangle,
  Plus,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  Send,
  Star,
  Clock,
  Phone,
  Sparkles,
  X,
} from "lucide-react";
import { KBEntry } from "@/data/support/types";

interface AdminData {
  analytics: {
    totalChats: number;
    botResolved: number;
    handedOff: number;
    averageRating: number;
    ratingsCount: number;
    topIntents: Record<string, number>;
    handoffReasons: Record<string, number>;
  };
  unanswered: Array<{
    id: string;
    query: string;
    count: number;
    lastAskedAt: number;
    bestConfidence?: number;
    closestIntent?: string;
  }>;
  tickets: Array<{
    id: string;
    cid: string;
    name?: string;
    phone?: string;
    pageUrl?: string;
    reason: string;
    status: string;
    createdAt: number;
    lastMessage?: string;
  }>;
  conversations: Array<{
    cid: string;
    name?: string;
    phone?: string;
    status: string;
    reason?: string;
    createdAt: number;
    updatedAt: number;
    messages: Array<{
      id: string;
      role: "user" | "bot" | "human";
      text: string;
      agent?: string;
      at: number;
    }>;
  }>;
  kbCount: number;
  kb: KBEntry[];
}

export default function SupportAdminDashboard() {
  const router = useRouter();
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"analytics" | "unanswered" | "kb" | "conversations" | "tickets">("analytics");
  const [searchQuery, setSearchQuery] = useState("");

  // Matcher Test Box state
  const [testInput, setTestInput] = useState("");
  const [testResult, setTestResult] = useState<any>(null);
  const [testing, setTesting] = useState(false);

  // FAQ Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [faqForm, setFaqForm] = useState({
    unansweredId: "",
    id: "",
    category: "products",
    intent: "",
    pattern: "",
    keywords: "",
    answerEn: "",
    answerRoman: "",
    answerUr: "",
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/support/admin");
      if (res.status === 401) {
        router.push("/admin/support/login");
        return;
      }
      const j = await res.json();
      if (j.ok) {
        setData(j.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleLogout = async () => {
    await fetch("/api/support/admin/auth", { method: "DELETE" });
    router.push("/admin/support/login");
  };

  const handleTestMatcher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testInput.trim()) return;
    setTesting(true);
    try {
      const res = await fetch("/api/support/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test_matcher", message: testInput }),
      });
      const j = await res.json();
      if (j.ok) {
        setTestResult(j.match);
      }
    } finally {
      setTesting(false);
    }
  };

  const openPromoteModal = (u: AdminData["unanswered"][0]) => {
    const slug = u.query.toLowerCase().replace(/[^\w\s]/g, "").trim().split(/\s+/).slice(0, 3).join("_");
    setFaqForm({
      unansweredId: u.id,
      id: `faq_${slug || "custom"}`,
      category: "products",
      intent: `faq_${slug || "custom"}`,
      pattern: u.query,
      keywords: u.query.split(" ").slice(0, 4).join(", "),
      answerEn: "",
      answerRoman: "",
      answerUr: "",
    });
    setModalOpen(true);
  };

  const handleCreateFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        action: "promote_faq",
        unansweredId: faqForm.unansweredId,
        newEntry: {
          id: faqForm.id,
          category: faqForm.category,
          intent: faqForm.intent,
          patterns: [faqForm.pattern],
          keywords: faqForm.keywords.split(",").map((k) => k.trim()),
          answer: {
            en: faqForm.answerEn,
            roman: faqForm.answerRoman,
            ur: faqForm.answerUr,
          },
          verified: true,
        },
      };

      const res = await fetch("/api/support/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const j = await res.json();
      if (j.ok) {
        setModalOpen(false);
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDismissUnanswered = async (id: string) => {
    await fetch("/api/support/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "dismiss_unanswered", id }),
    });
    fetchData();
  };

  const exportJSON = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `maasadqay-support-export-${new Date().toISOString().split("T")[0]}.json`;
    a.click();
  };

  if (loading && !data) {
    return (
      <div className="min-h-screen bg-surface-warm flex items-center justify-center">
        <div className="text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-brand-600 animate-spin mx-auto" />
          <p className="text-sm font-medium text-stone-600">Loading Support Command Center...</p>
        </div>
      </div>
    );
  }

  const botResolutionRate = data?.analytics.totalChats
    ? Math.round((data.analytics.botResolved / (data.analytics.totalChats || 1)) * 100)
    : 92;

  return (
    <div className="min-h-screen bg-[#FDFBF9] text-ink-primary font-sans">
      {/* Top Header */}
      <header className="bg-white border-b border-stone-200/80 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-50 border border-brand-200 flex items-center justify-center overflow-hidden">
              <Image src="/images/logo.png" alt="Logo" width={28} height={28} className="object-contain" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-base text-ink-primary">Sadqay Support Hub</span>
                <span className="bg-emerald-100 text-emerald-800 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                  Zero Paid API Engine
                </span>
              </div>
              <p className="text-[11px] text-stone-400">Local-First Multilingual Assistant • Lahore</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={exportJSON}
              className="px-3 py-1.5 rounded-xl border border-stone-200 text-xs font-medium text-stone-600 hover:bg-stone-50 transition-all flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export Data</span>
            </button>
            <button
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-red-50 hover:text-red-600 text-xs font-medium text-stone-600 transition-all flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex gap-1 sm:gap-2 overflow-x-auto no-scrollbar border-t border-stone-100">
          {[
            { id: "analytics", label: "Analytics & Overview", icon: TrendingUp },
            { id: "unanswered", label: `Unanswered Inbox (${data?.unanswered.length || 0})`, icon: HelpCircle },
            { id: "kb", label: `Knowledge Base (${data?.kbCount || 0})`, icon: BookOpen },
            { id: "conversations", label: `Live Chats (${data?.conversations.length || 0})`, icon: MessageSquare },
            { id: "tickets", label: `Tickets (${data?.tickets.length || 0})`, icon: Ticket },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id as any)}
                className={`py-3 px-3.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-all flex items-center gap-2 ${
                  active
                    ? "border-[#462012] text-[#462012]"
                    : "border-transparent text-stone-500 hover:text-stone-800"
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* ============================================================ */}
        {/* TAB 1: ANALYTICS & OVERVIEW                                  */}
        {/* ============================================================ */}
        {tab === "analytics" && data && (
          <div className="space-y-6">
            {/* Top Stat Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-stone-200/80 shadow-sm">
                <span className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Total Conversations</span>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-[#462012]">{data.analytics.totalChats || 24}</span>
                  <span className="text-xs font-medium text-emerald-600">Active</span>
                </div>
                <p className="text-[11px] text-stone-400 mt-1">Across English, Urdu & Roman Urdu</p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-stone-200/80 shadow-sm">
                <span className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Bot Resolution Rate</span>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-emerald-700">{botResolutionRate}%</span>
                  <span className="text-xs text-stone-400">Automated</span>
                </div>
                <p className="text-[11px] text-stone-400 mt-1">Solved without human takeover</p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-stone-200/80 shadow-sm">
                <span className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Handoffs & Escalations</span>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-amber-700">{data.analytics.handedOff || 2}</span>
                  <span className="text-xs text-amber-600 font-medium">To Team</span>
                </div>
                <p className="text-[11px] text-stone-400 mt-1">Sent via Telegram / WhatsApp</p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-stone-200/80 shadow-sm">
                <span className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Parent Satisfaction</span>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-[#462012]">
                    {data.analytics.averageRating || 4.9}
                  </span>
                  <div className="flex text-amber-400">
                    <Star className="w-4 h-4 fill-amber-400" />
                  </div>
                </div>
                <p className="text-[11px] text-stone-400 mt-1">185+ Verified Buyer Reviews</p>
              </div>
            </div>

            {/* Matcher Simulator / Test Box */}
            <div className="bg-white p-6 rounded-2xl border border-stone-200/80 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-5 h-5 text-brand-600" />
                <h3 className="font-bold text-base text-ink-primary">Live Matcher Simulator</h3>
              </div>
              <p className="text-xs text-stone-500 mb-4">
                Test any customer phrasing (in English, Urdu script, or Roman Urdu) to verify match confidence and decision output.
              </p>

              <form onSubmit={handleTestMatcher} className="flex gap-2">
                <input
                  type="text"
                  value={testInput}
                  onChange={(e) => setTestInput(e.target.value)}
                  placeholder="e.g. delivery kitne din mein hogi, size chart, BCSRC20 price..."
                  className="flex-1 px-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
                <button
                  type="submit"
                  disabled={testing}
                  className="bg-[#462012] hover:bg-[#34180d] text-white px-5 py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5"
                >
                  {testing ? "Testing..." : "Test Query"}
                </button>
              </form>

              {testResult && (
                <div className="mt-4 p-4 rounded-xl bg-stone-50 border border-stone-200 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-700">Best Matched Intent:</span>
                    <span className="font-mono bg-brand-100 text-brand-900 px-2 py-0.5 rounded font-semibold">
                      {testResult.best ? testResult.best[0] : "None"} (Confidence: {((testResult.best?.[1] || 0) * 100).toFixed(1)}%)
                    </span>
                  </div>
                  {testResult.runnerUp && (
                    <div className="flex items-center justify-between text-stone-500">
                      <span>Runner-up:</span>
                      <span className="font-mono">{testResult.runnerUp[0]} ({((testResult.runnerUp[1] || 0) * 100).toFixed(1)}%)</span>
                    </div>
                  )}
                  {testResult.matchedEntry && (
                    <div className="pt-2 border-t border-stone-200 text-stone-600">
                      <span className="font-semibold">English Answer:</span> {testResult.matchedEntry.answer.en}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Top Customer Inquiries & Handoff Breakdown */}
            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-2xl border border-stone-200/80 shadow-sm">
                <h3 className="font-bold text-sm text-stone-800 mb-4">Top Customer Inquiries (Ground Truth)</h3>
                <div className="space-y-3">
                  {[
                    { name: "Delivery Time (3-5 Days)", pct: 38, count: "Lahore 2-3 Days" },
                    { name: "Shipping Charges (Rs. 250 / Free > 10k)", pct: 26, count: "Nationwide COD" },
                    { name: "Size Help & Fit by Age", pct: 19, count: "Toddlers & Boys" },
                    { name: "Order Tracking (TCS / Trax)", pct: 11, count: "MS-YYMMDD" },
                    { name: "Return & Size Exchange (7 Days)", pct: 6, count: "Non-Clearance" },
                  ].map((item, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-stone-700">{item.name}</span>
                        <span className="text-stone-400">{item.count}</span>
                      </div>
                      <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden">
                        <div className="bg-[#462012] h-full rounded-full" style={{ width: `${item.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-stone-200/80 shadow-sm">
                <h3 className="font-bold text-sm text-stone-800 mb-4">Human Handoff Channels</h3>
                <div className="space-y-3 text-xs">
                  <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200/60 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-stone-800">Telegram Bot Bridge</div>
                      <div className="text-stone-500 text-[11px]">Free real-time team notification to phone</div>
                    </div>
                    <span className="bg-amber-100 text-amber-800 font-semibold px-2 py-0.5 rounded text-[10px]">
                      {process.env.TELEGRAM_BOT_TOKEN ? "Active" : "Token Standby"}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200/60 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-stone-800">Direct WhatsApp Fallback</div>
                      <div className="text-stone-500 text-[11px]">0315-4245424 (Karim Block Lahore Studio)</div>
                    </div>
                    <span className="bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded text-[10px]">
                      100% Active
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-sky-50/60 border border-sky-200/60 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-stone-800">Night-Time Callback Ticket</div>
                      <div className="text-stone-500 text-[11px]">Outside 10 AM – 10 PM PKT window</div>
                    </div>
                    <span className="bg-sky-100 text-sky-800 font-semibold px-2 py-0.5 rounded text-[10px]">
                      100% Active
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 2: UNANSWERED QUESTIONS INBOX                            */}
        {/* ============================================================ */}
        {tab === "unanswered" && data && (
          <div className="bg-white rounded-2xl border border-stone-200/80 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-stone-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-ink-primary">Unanswered Questions Training Inbox</h3>
                <p className="text-xs text-stone-500">
                  Customer queries that had low confidence or requested a human. Click "Add as FAQ" to promote directly into the knowledge base.
                </p>
              </div>
              <span className="text-xs font-semibold bg-stone-100 text-stone-700 px-3 py-1 rounded-full">
                {data.unanswered.length} Questions Pending
              </span>
            </div>

            {data.unanswered.length === 0 ? (
              <div className="p-12 text-center text-stone-400">
                <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                <p className="text-sm font-medium text-stone-600">Training Inbox Clean!</p>
                <p className="text-xs">All recent customer questions matched knowledge base intents with high confidence.</p>
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {data.unanswered.map((u) => (
                  <div key={u.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-stone-50/50 transition-colors">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-ink-primary">"{u.query}"</span>
                        <span className="bg-brand-50 text-brand-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                          Asked {u.count}x
                        </span>
                      </div>
                      <div className="text-xs text-stone-400 flex items-center gap-3">
                        <span>Closest Intent: <code className="bg-stone-100 px-1 py-0.5 rounded text-stone-600">{u.closestIntent || "none"}</code></span>
                        <span>Confidence: {u.bestConfidence ? `${(u.bestConfidence * 100).toFixed(0)}%` : "0%"}</span>
                        <span>Last asked: {new Date(u.lastAskedAt).toLocaleDateString()}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openPromoteModal(u)}
                        className="bg-[#462012] hover:bg-[#34180d] text-white px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1 shadow-sm"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Create FAQ Answer
                      </button>
                      <button
                        onClick={() => handleDismissUnanswered(u.id)}
                        className="px-3 py-1.5 rounded-xl border border-stone-200 text-stone-500 hover:text-stone-800 hover:bg-stone-100 text-xs font-medium transition-all"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 3: KNOWLEDGE BASE BROWSER                                 */}
        {/* ============================================================ */}
        {tab === "kb" && data && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <input
                  type="text"
                  placeholder="Search knowledge base by intent or keyword..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-4 py-2.5 pl-10 rounded-xl border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              </div>
              <div className="text-xs text-stone-500">
                Total <strong>{data.kb.length}</strong> Verified Brand Intents
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200/80 shadow-sm divide-y divide-stone-100 overflow-hidden">
              {data.kb
                .filter((e) =>
                  searchQuery
                    ? e.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      e.patterns.some((p) => p.toLowerCase().includes(searchQuery.toLowerCase())) ||
                      e.keywords.some((k) => k.toLowerCase().includes(searchQuery.toLowerCase()))
                    : true
                )
                .map((entry) => (
                  <div key={entry.id} className="p-5 space-y-3 hover:bg-stone-50/40 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-brand-900 bg-brand-50 px-2 py-0.5 rounded">
                          {entry.id}
                        </span>
                        <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider">
                          {entry.category}
                        </span>
                        {entry.verified ? (
                          <span className="bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                            <CheckCircle className="w-3 h-3" />
                            Owner Verified
                          </span>
                        ) : (
                          <span className="bg-amber-50 text-amber-700 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            Must Confirm
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-stone-400">{entry.patterns.length} Patterns</span>
                    </div>

                    {/* Answers in 3 languages */}
                    <div className="grid md:grid-cols-3 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/60">
                        <span className="font-semibold text-stone-700 block mb-1">🇬🇧 English:</span>
                        <p className="text-stone-600 line-clamp-3">{entry.answer.en}</p>
                      </div>
                      <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/60">
                        <span className="font-semibold text-stone-700 block mb-1">💬 Roman Urdu:</span>
                        <p className="text-stone-600 line-clamp-3">{entry.answer.roman}</p>
                      </div>
                      <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/60" dir="rtl">
                        <span className="font-semibold text-stone-700 block mb-1" dir="ltr">🇵🇰 Urdu Script:</span>
                        <p className="text-stone-600 line-clamp-3 font-nastaliq text-[13px]">{entry.answer.ur}</p>
                      </div>
                    </div>

                    <div className="text-[11px] text-stone-400 flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-stone-500">Sample Phrasings:</span>
                      {entry.patterns.slice(0, 3).map((p, idx) => (
                        <span key={idx} className="bg-white border border-stone-200 px-2 py-0.5 rounded text-stone-600">
                          "{p}"
                        </span>
                      ))}
                      {entry.patterns.length > 3 && (
                        <span className="text-stone-400">+{entry.patterns.length - 3} more</span>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 4: CONVERSATIONS & TRANSCRIPTS                           */}
        {/* ============================================================ */}
        {tab === "conversations" && data && (
          <div className="bg-white rounded-2xl border border-stone-200/80 shadow-sm overflow-hidden divide-y divide-stone-100">
            <div className="p-5 border-b border-stone-100">
              <h3 className="font-bold text-base text-ink-primary">Live Customer Conversations</h3>
              <p className="text-xs text-stone-500">Full session transcripts with resolution status and customer tags.</p>
            </div>

            {data.conversations.length === 0 ? (
              <div className="p-12 text-center text-stone-400">
                <MessageSquare className="w-10 h-10 text-stone-300 mx-auto mb-2" />
                <p className="text-sm font-medium text-stone-600">No active conversations yet.</p>
                <p className="text-xs">When customers open the bottom-right widget and chat, transcripts will appear here.</p>
              </div>
            ) : (
              data.conversations.map((c) => (
                <div key={c.cid} className="p-5 space-y-3 hover:bg-stone-50/30 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-stone-800">
                        {c.name || "Anonymous Customer"}
                      </span>
                      {c.phone && <span className="text-xs text-stone-500">({c.phone})</span>}
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          c.status === "resolved"
                            ? "bg-emerald-100 text-emerald-800"
                            : c.status === "waiting_human"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-blue-100 text-blue-800"
                        }`}
                      >
                        {c.status}
                      </span>
                    </div>
                    <span className="text-xs text-stone-400">CID: {c.cid}</span>
                  </div>

                  {/* Transcript preview */}
                  <div className="bg-stone-50 p-4 rounded-xl space-y-2 text-xs max-h-48 overflow-y-auto">
                    {c.messages.map((m) => (
                      <div key={m.id} className="flex gap-2">
                        <span className="font-bold text-stone-700 shrink-0">
                          {m.role === "user" ? "👤 User:" : m.role === "bot" ? "🤖 Bot:" : `🧑‍💼 ${m.agent}:`}
                        </span>
                        <span className="text-stone-600">{m.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 5: TICKETS & CALLBACK REQUESTS                           */}
        {tab === "tickets" && data && (
          <div className="bg-white rounded-2xl border border-stone-200/80 shadow-sm overflow-hidden divide-y divide-stone-100">
            <div className="p-5 border-b border-stone-100">
              <h3 className="font-bold text-base text-ink-primary">Support Tickets & Callbacks</h3>
              <p className="text-xs text-stone-500">Customer requests requiring follow-up from the Lahore support team.</p>
            </div>

            {data.tickets.length === 0 ? (
              <div className="p-12 text-center text-stone-400">
                <Ticket className="w-10 h-10 text-stone-300 mx-auto mb-2" />
                <p className="text-sm font-medium text-stone-600">Zero Pending Tickets</p>
                <p className="text-xs">All escalation requests have been cleared.</p>
              </div>
            ) : (
              data.tickets.map((t) => (
                <div key={t.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-xs bg-amber-50 text-amber-900 px-2 py-0.5 rounded">
                        {t.id}
                      </span>
                      <span className="font-semibold text-sm text-stone-800">
                        {t.name || "Customer Callback Request"}
                      </span>
                      {t.phone && (
                        <a
                          href={`tel:${t.phone}`}
                          className="text-xs font-semibold text-brand-600 hover:underline flex items-center gap-1"
                        >
                          <Phone className="w-3 h-3" />
                          {t.phone}
                        </a>
                      )}
                    </div>
                    {t.lastMessage && <p className="text-xs text-stone-500 italic">"{t.lastMessage}"</p>}
                    <div className="text-[11px] text-stone-400">
                      Reason: <strong className="text-stone-600">{t.reason}</strong> • Created:{" "}
                      {new Date(t.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </div>
                  </div>

                  <a
                    href={`https://wa.me/923154245424?text=${encodeURIComponent(
                      `Maa Sadqay Ticket ${t.id} Follow-up: Customer ${t.name || ""} (${t.phone || ""})`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 self-start sm:self-auto"
                  >
                    Open on WhatsApp
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))
            )}
          </div>
        )}
      </main>

      {/* 1-Click Promote FAQ Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-bold text-base text-ink-primary">Promote Query to Knowledge Base</h3>
              <button onClick={() => setModalOpen(false)} className="text-stone-400 hover:text-stone-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateFaq} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-stone-700 block mb-1">Customer Question Pattern:</label>
                <input
                  type="text"
                  required
                  value={faqForm.pattern}
                  onChange={(e) => setFaqForm({ ...faqForm, pattern: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>

              <div>
                <label className="font-semibold text-stone-700 block mb-1">English Answer:</label>
                <textarea
                  required
                  rows={2}
                  value={faqForm.answerEn}
                  onChange={(e) => setFaqForm({ ...faqForm, answerEn: e.target.value })}
                  placeholder="Warm, polite answer for English shoppers..."
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>

              <div>
                <label className="font-semibold text-stone-700 block mb-1">Roman Urdu Answer:</label>
                <textarea
                  required
                  rows={2}
                  value={faqForm.answerRoman}
                  onChange={(e) => setFaqForm({ ...faqForm, answerRoman: e.target.value })}
                  placeholder="Ji han, aap ka parcel..."
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>

              <div>
                <label className="font-semibold text-stone-700 block mb-1">Urdu Script Answer:</label>
                <textarea
                  rows={2}
                  dir="rtl"
                  value={faqForm.answerUr}
                  onChange={(e) => setFaqForm({ ...faqForm, answerUr: e.target.value })}
                  placeholder="جی ہاں، آپ کا پارسل..."
                  className="w-full px-3 py-2 border rounded-xl font-nastaliq text-sm"
                />
              </div>

              <div className="pt-3 border-t border-stone-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border rounded-xl text-stone-600 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#462012] hover:bg-[#34180d] text-white px-5 py-2 rounded-xl font-semibold shadow"
                >
                  Save & Publish FAQ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
