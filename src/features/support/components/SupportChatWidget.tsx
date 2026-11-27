"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  X,
  Send,
  Phone,
  RotateCcw,
  Sparkles,
  ShoppingBag,
  ExternalLink,
  MessageCircle,
  CheckCircle,
  Truck,
  ArrowRight,
  ShieldCheck,
  ChevronDown,
  UserCheck,
} from "lucide-react";
import { Product } from "@/types";
import { PRODUCTS } from "@/data/catalog";

interface MessageItem {
  id: string;
  sender: "bot" | "user" | "human";
  text: string;
  agent?: string;
  timestamp: string;
  chips?: string[];
  product?: Product;
  orderId?: string;
  trackingUrl?: string;
  whatsappUrl?: string;
  showCallbackForm?: boolean;
  returnTicket?: {
    ticketId: string;
    type: "return" | "exchange";
    orderId?: string;
    phone?: string;
    status: string;
  };
  showReturnForm?: boolean;
}

interface SupportChatWidgetProps {
  onSwitchToOrder: (preSelectedProduct?: Product) => void;
  onClose: () => void;
}

export default function SupportChatWidget({
  onSwitchToOrder,
  onClose,
}: SupportChatWidgetProps) {
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [cid] = useState(() => `cid-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`);
  const [humanActive, setHumanActive] = useState(false);
  const [humanAgentName, setHumanAgentName] = useState("");
  const [lowCount, setLowCount] = useState(0);

  // Callback form state
  const [callbackName, setCallbackName] = useState("");
  const [callbackPhone, setCallbackPhone] = useState("");
  const [callbackSubmitted, setCallbackSubmitted] = useState(false);
  const [callbackError, setCallbackError] = useState("");

  // Return query submission state
  const [returnName, setReturnName] = useState("");
  const [returnOrderId, setReturnOrderId] = useState("");
  const [returnPhone, setReturnPhone] = useState("");
  const [returnReason, setReturnReason] = useState("Defective / Damaged");
  const [returnSubmitted, setReturnSubmitted] = useState(false);
  const [returnError, setReturnError] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Initial welcome greeting
  useEffect(() => {
    const initialGreeting: MessageItem = {
      id: "support-welcome",
      sender: "bot",
      text: "Assalam o Alaikum! 👋 I'm **Sadqay Support**, your 24/7 personal store assistant. How can I help you today? You can ask about delivery times, sizes, return policies, or track an existing order!",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      chips: [
        "Track my order",
        "Delivery charges",
        "Size chart help",
        "Returns & exchange",
        "Place an order (COD)",
        "Talk to team",
      ],
    };
    setMessages([initialGreeting]);
  }, []);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  // Polling for human replies when handoff is active
  useEffect(() => {
    if (!humanActive) return;

    let lastAt = Date.now();
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/support/messages?cid=${cid}&after=${lastAt}`);
        const data = await res.json();
        if (data.ok && data.messages?.length > 0) {
          lastAt = Date.now();
          for (const m of data.messages) {
            if (m.role === "human") {
              setHumanAgentName(m.agent || "Support Team");
              setMessages((prev) => [
                ...prev,
                {
                  id: m.id,
                  sender: "human",
                  agent: m.agent || "Team",
                  text: m.text,
                  timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                },
              ]);
            }
          }
        }
      } catch (err) {
        console.error("Polling error:", err);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [humanActive, cid]);

  const handleSendMessage = async (textToSend: string) => {
    const userText = textToSend.trim();
    if (!userText) return;

    const userMsg: MessageItem = {
      id: `usr-${Date.now()}`,
      sender: "user",
      text: userText,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    try {
      // Natural typing delay proportional to response complexity
      const delay = Math.min(1400, Math.max(600, userText.length * 25));

      const res = await fetch("/api/support/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cid,
          message: userText,
          pageUrl: typeof window !== "undefined" ? window.location.href : undefined,
          lowCount,
        }),
      });

      const data = await res.json();
      await new Promise((r) => setTimeout(r, delay));

      if (data.ok) {
        if (data.type === "buy_flow") {
          // Offer switch to order mode
          const botMsg: MessageItem = {
            id: `bot-${Date.now()}`,
            sender: "bot",
            text: data.text,
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            chips: ["Switch to Order Mode", "Boys Collection", "Toddlers"],
          };
          setMessages((prev) => [...prev, botMsg]);
        } else if (data.type === "catalog_lookup") {
          const botMsg: MessageItem = {
            id: `bot-${Date.now()}`,
            sender: "bot",
            text: data.text,
            product: data.product,
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            chips: data.chips,
          };
          setMessages((prev) => [...prev, botMsg]);
        } else if (data.type === "order_lookup") {
          const botMsg: MessageItem = {
            id: `bot-${Date.now()}`,
            sender: "bot",
            text: data.text,
            orderId: data.orderId,
            trackingUrl: data.trackingUrl,
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            chips: data.chips,
          };
          setMessages((prev) => [...prev, botMsg]);
        } else if (data.type === "return_flow") {
          const botMsg: MessageItem = {
            id: `bot-${Date.now()}`,
            sender: "bot",
            text: data.text,
            returnTicket: data.ticket,
            showReturnForm: data.step === "ask_details_return" || data.step === "ask_details_exchange",
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            chips: data.chips,
          };
          setMessages((prev) => [...prev, botMsg]);
        } else if (data.type === "handoff") {
          setHumanActive(true);
          const botMsg: MessageItem = {
            id: `bot-${Date.now()}`,
            sender: "bot",
            text: data.text,
            whatsappUrl: data.whatsappUrl,
            showCallbackForm: true,
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            chips: ["Continue on WhatsApp", "Leave Phone for Callback"],
          };
          setMessages((prev) => [...prev, botMsg]);

          // Trigger server handoff dispatch
          fetch("/api/support/handoff", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              cid,
              reason: data.reason || "requested",
              pageUrl: window.location.href,
              transcript: messages.map((m) => ({ role: m.sender, text: m.text })),
            }),
          }).catch(console.error);
        } else if (data.type === "clarify") {
          setLowCount((prev) => prev + 1);
          const botMsg: MessageItem = {
            id: `bot-${Date.now()}`,
            sender: "bot",
            text: data.text,
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            chips: data.chips,
          };
          setMessages((prev) => [...prev, botMsg]);
        } else {
          // Standard answer
          setLowCount(0);
          const botMsg: MessageItem = {
            id: `bot-${Date.now()}`,
            sender: "bot",
            text: data.text,
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            chips: data.chips,
          };
          setMessages((prev) => [...prev, botMsg]);
        }
      }
    } catch (err) {
      console.error(err);
      const fallbackMsg: MessageItem = {
        id: `bot-fallback-${Date.now()}`,
        sender: "bot",
        text: "I am having a moment connecting. You can message our Lahore studio directly on WhatsApp at **0315-4245424** and our team will answer you immediately! 📱",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        whatsappUrl: "https://wa.me/923154245424",
        chips: ["Chat on WhatsApp", "Call 0315-4245424"],
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleChipClick = (chip: string) => {
    if (
      chip === "Place an order" ||
      chip === "Switch to Order Mode" ||
      chip === "Start Order" ||
      chip === "Place an order (COD)"
    ) {
      onSwitchToOrder();
      return;
    }
    if (chip === "Talk to team" || chip === "Continue on WhatsApp" || chip === "Chat on WhatsApp") {
      window.open("https://wa.me/923154245424", "_blank");
      return;
    }
    if (chip.startsWith("Order ")) {
      const product = PRODUCTS.find(
        (p) =>
          chip.toUpperCase().includes(p.sku.toUpperCase()) ||
          chip.toLowerCase().includes(p.name.toLowerCase().split(" ")[0])
      );
      onSwitchToOrder(product);
      return;
    }
    handleSendMessage(chip);
  };

  const handleCallbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCallbackError("");

    const phoneRegex = /^(\+92|0)?3\d{9}$/;
    if (!phoneRegex.test(callbackPhone.replace(/[-\s]/g, ""))) {
      setCallbackError("Please enter a valid Pakistani mobile number (03XX-XXXXXXX)");
      return;
    }

    try {
      await fetch("/api/support/handoff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cid,
          name: callbackName || "Customer",
          phone: callbackPhone,
          reason: "requested",
          pageUrl: window.location.href,
          transcript: messages.map((m) => ({ role: m.sender, text: m.text })),
        }),
      });
      setCallbackSubmitted(true);
    } catch {
      setCallbackError("Failed to submit request. Please WhatsApp us at 0315-4245424.");
    }
  };

  const handleReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReturnError("");

    if (!returnName.trim() || !returnOrderId.trim() || !returnPhone.trim()) {
      setReturnError("Please enter your name, order ID, and phone number.");
      return;
    }

    const payloadText = `Return Query: Name: ${returnName.trim()}, Order: ${returnOrderId.trim()}, Phone: ${returnPhone.trim()}, Reason: ${returnReason}`;
    setReturnSubmitted(true);
    handleSendMessage(payloadText);
  };

  return (
    <div className="flex flex-col h-full bg-[#FCFAF8] select-text">
      {/* Widget Header */}
      <div className="bg-[#462012] text-white px-4 py-3 shrink-0 flex items-center justify-between border-b border-[#36190e]">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-white/10 p-0.5 border border-white/20 shrink-0 overflow-hidden flex items-center justify-center">
            <Image
              src="/images/logo.png"
              alt="Maa Sadqay"
              width={32}
              height={32}
              className="object-contain"
            />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-sm leading-tight text-white">Sadqay Support</span>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            </div>
            <p className="text-[10px] text-amber-200/90 leading-tight">
              {humanActive
                ? `${humanAgentName || "Fatima"} (Team Member) active`
                : "Smart assistant • Team on standby"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => onSwitchToOrder()}
            className="bg-brand-500/30 hover:bg-brand-500/50 text-amber-100 text-[11px] font-semibold px-2.5 py-1 rounded-lg border border-amber-300/30 transition-all flex items-center gap-1 mr-1"
            title="Switch to Order Assistant"
          >
            <ShoppingBag className="w-3 h-3" />
            <span>Order</span>
          </button>
          <a
            href="tel:03154245424"
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
            title="Call Support Helpline"
          >
            <Phone className="w-4 h-4" />
          </a>
          <button
            onClick={() => {
              setMessages([
                {
                  id: "restart",
                  sender: "bot",
                  text: "Chat refreshed! How else can I assist you with your Maa Sadqay shopping today? 😊",
                  timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                  chips: ["Track my order", "Delivery charges", "Size chart help", "Place an order"],
                },
              ]);
            }}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
            title="Reset Chat"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
            title="Close Chat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Human Takeover Notice Banner */}
      {humanActive && (
        <div className="bg-amber-50 border-b border-amber-200/80 px-3.5 py-2 text-xs text-amber-900 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              <strong>{humanAgentName || "Lahore Team"}</strong> has joined this conversation.
            </span>
          </div>
          <span className="text-[10px] bg-amber-200/70 font-semibold px-2 py-0.5 rounded-full">
            Live
          </span>
        </div>
      )}

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
        {messages.map((m) => {
          const isUser = m.sender === "user";
          const isHuman = m.sender === "human";

          return (
            <div
              key={m.id}
              className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
            >
              {/* Sender label for human agent */}
              {isHuman && (
                <span className="text-[10px] font-bold text-amber-800 mb-0.5 ml-1">
                  🧑‍💼 {m.agent || "Support Team"} (Official)
                </span>
              )}

              {/* Message Bubble */}
              <div
                className={`max-w-[85%] rounded-2xl p-3 shadow-sm leading-relaxed ${
                  isUser
                    ? "bg-[#462012] text-white rounded-br-none"
                    : isHuman
                    ? "bg-amber-50 text-stone-900 border border-amber-200 rounded-bl-none"
                    : "bg-white text-stone-800 border border-stone-200/80 rounded-bl-none"
                }`}
              >
                <div
                  className="whitespace-pre-line"
                  dangerouslySetInnerHTML={{
                    __html: m.text
                      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
                      .replace(/\n/g, "<br />"),
                  }}
                />

                {/* Rich Product Card (if attached) */}
                {m.product && (
                  <div className="mt-2.5 p-2.5 bg-stone-50 rounded-xl border border-stone-200 text-xs space-y-2">
                    <div className="flex gap-2.5">
                      <div className="w-14 h-16 relative rounded-lg overflow-hidden shrink-0 border border-stone-200">
                        <Image
                          src={m.product.images[0] || "/images/slider.webp"}
                          alt={m.product.name}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="font-mono text-[10px] font-bold text-stone-500 uppercase">
                          {m.product.sku}
                        </span>
                        <div className="font-bold text-stone-900 truncate">{m.product.name}</div>
                        <div className="flex items-baseline gap-1.5 mt-0.5">
                          <span className="font-extrabold text-[#462012]">
                            Rs. {m.product.price.toLocaleString()}
                          </span>
                          <span className="text-[10px] text-stone-400 line-through">
                            Rs. {m.product.originalPrice.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1 border-t border-stone-200">
                      <button
                        onClick={() => onSwitchToOrder(m.product)}
                        className="flex-1 bg-[#462012] hover:bg-[#34180d] text-white py-1.5 px-2 rounded-lg font-semibold text-[11px] text-center transition-all flex items-center justify-center gap-1 shadow-sm"
                      >
                        <ShoppingBag className="w-3 h-3" />
                        Order This (COD)
                      </button>
                      <Link
                        href={`/products/${m.product.slug}`}
                        className="p-1.5 rounded-lg border border-stone-200 hover:bg-white text-stone-600 transition-colors"
                        title="View Full Product Page"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                )}

                {/* Live Order Tracking Card (if attached) */}
                {m.orderId && (
                  <div className="mt-2.5 p-2.5 bg-amber-50/70 rounded-xl border border-amber-200 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-amber-950 flex items-center gap-1">
                        <Truck className="w-3.5 h-3.5 text-amber-800" />
                        Courier Consignment
                      </span>
                      <span className="font-mono font-bold text-amber-900 bg-amber-100 px-1.5 py-0.5 rounded text-[10px]">
                        {m.orderId}
                      </span>
                    </div>
                    <p className="text-[11px] text-amber-900/80">
                      Dispatched via TCS / Trax. Typical delivery transit is 3–5 working days nationwide.
                    </p>
                    {m.trackingUrl && (
                      <a
                        href={m.trackingUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="block text-center bg-[#462012] hover:bg-[#34180d] text-white py-1.5 rounded-lg font-semibold text-[11px] transition-all"
                      >
                        Open Live Courier Milestones
                      </a>
                    )}
                  </div>
                )}

                {/* Return / Exchange Registered Ticket Card (if attached) */}
                {m.returnTicket && (
                  <div className="mt-2.5 p-2.5 bg-emerald-50 rounded-xl border border-emerald-200 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-emerald-950 flex items-center gap-1.5">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                        {m.returnTicket.type === "return" ? "Return Query Registered" : "Exchange Ticket Registered"}
                      </span>
                      <span className="font-mono font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded text-[10px]">
                        {m.returnTicket.ticketId}
                      </span>
                    </div>
                    <div className="text-[11px] text-emerald-900/90 space-y-0.5">
                      <div>• <strong>Order ID:</strong> {m.returnTicket.orderId}</div>
                      <div>• <strong>Contact:</strong> {m.returnTicket.phone}</div>
                      <div>• <strong>Status:</strong> Assigned to Lahore QA Department (TCS Pickup Scheduled)</div>
                    </div>
                    <a
                      href="https://wa.me/923154245424"
                      target="_blank"
                      rel="noreferrer"
                      className="block text-center bg-emerald-700 hover:bg-emerald-800 text-white py-1.5 rounded-lg font-semibold text-[11px] transition-all shadow-xs"
                    >
                      WhatsApp Lahore QA Support
                    </a>
                  </div>
                )}

                {/* Structured Return Details Form (if requesting details) */}
                {m.showReturnForm && !returnSubmitted && (
                  <form
                    onSubmit={handleReturnSubmit}
                    className="mt-3 p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-2 text-xs"
                  >
                    <span className="font-bold text-stone-800 block">
                      Submit Return & Refund Details:
                    </span>
                    <input
                      type="text"
                      required
                      placeholder="Your Full Name"
                      value={returnName}
                      onChange={(e) => setReturnName(e.target.value)}
                      className="w-full bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs text-stone-800 outline-none focus:border-[#462012]"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Order ID (e.g. MS-261128-4821)"
                      value={returnOrderId}
                      onChange={(e) => setReturnOrderId(e.target.value)}
                      className="w-full bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs text-stone-800 outline-none focus:border-[#462012]"
                    />
                    <input
                      type="tel"
                      required
                      placeholder="Mobile Number (03XX-XXXXXXX)"
                      value={returnPhone}
                      onChange={(e) => setReturnPhone(e.target.value)}
                      className="w-full bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs text-stone-800 outline-none focus:border-[#462012]"
                    />
                    <select
                      value={returnReason}
                      onChange={(e) => setReturnReason(e.target.value)}
                      className="w-full bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs text-stone-800 outline-none focus:border-[#462012]"
                    >
                      <option value="Defective / Damaged Item">Defective / Damaged Item</option>
                      <option value="Size Issue (Exchange Wanted)">Size Issue (Exchange Wanted)</option>
                      <option value="Color / Design Preference">Color / Design Preference</option>
                      <option value="Customer Insists on Full Return">Customer Insists on Full Return</option>
                    </select>

                    {returnError && <p className="text-[11px] text-red-600 font-semibold">{returnError}</p>}

                    <button
                      type="submit"
                      className="w-full bg-[#462012] hover:bg-[#34180d] text-white py-1.5 rounded-lg font-bold text-[11px] transition-all shadow-xs"
                    >
                      Submit Return Query in System
                    </button>
                  </form>
                )}

                {/* WhatsApp Button (for handoffs & fallbacks) */}
                {m.whatsappUrl && (
                  <div className="mt-2 pt-2 border-t border-stone-100">
                    <a
                      href={m.whatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-3 py-1.5 rounded-xl text-[11px] transition-all shadow-sm"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Continue on WhatsApp (0315-4245424)
                    </a>
                  </div>
                )}

                {/* Callback Form (when customer requests contact or team is busy) */}
                {m.showCallbackForm && !callbackSubmitted && (
                  <form
                    onSubmit={handleCallbackSubmit}
                    className="mt-3 p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-2 text-xs"
                  >
                    <span className="font-bold text-stone-800 block">
                      Leave your details for a quick team callback:
                    </span>
                    <input
                      type="text"
                      placeholder="Your Name (e.g. Fatima)"
                      value={callbackName}
                      onChange={(e) => setCallbackName(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs bg-white"
                    />
                    <input
                      type="tel"
                      required
                      placeholder="Mobile Number (03XX-XXXXXXX)"
                      value={callbackPhone}
                      onChange={(e) => setCallbackPhone(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs bg-white"
                    />
                    {callbackError && (
                      <p className="text-[10px] text-red-600 font-medium">{callbackError}</p>
                    )}
                    <button
                      type="submit"
                      className="w-full bg-[#462012] hover:bg-[#34180d] text-white font-semibold py-1.5 rounded-lg text-[11px] transition-all"
                    >
                      Request Callback Ticket
                    </button>
                  </form>
                )}

                {callbackSubmitted && (
                  <div className="mt-2 text-emerald-700 font-semibold text-[11px] flex items-center gap-1 bg-emerald-50 p-2 rounded-lg">
                    <CheckCircle className="w-3.5 h-3.5" />
                    Thank you! Our Lahore team has received your ticket and will WhatsApp or call you shortly.
                  </div>
                )}

                <div
                  className={`text-[9px] mt-1 text-right ${
                    isUser ? "text-white/60" : "text-stone-400"
                  }`}
                >
                  {m.timestamp}
                </div>
              </div>

              {/* Quick Suggestion Chips */}
              {m.chips && m.chips.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2 max-w-[90%]">
                  {m.chips.map((chip, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleChipClick(chip)}
                      className="bg-white hover:bg-stone-50 text-stone-700 hover:text-brand-900 border border-stone-200/90 px-2.5 py-1 rounded-full text-[11px] font-medium transition-all shadow-2xs hover:border-brand-300"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {/* Natural Typing Indicator */}
        {isTyping && (
          <div className="flex items-center gap-1.5 bg-white border border-stone-200/80 px-3 py-2 rounded-2xl rounded-bl-none w-16 shadow-sm">
            <span className="w-1.5 h-1.5 bg-stone-400 rounded-full animate-bounce" />
            <span className="w-1.5 h-1.5 bg-stone-400 rounded-full animate-bounce [animation-delay:0.2s]" />
            <span className="w-1.5 h-1.5 bg-stone-400 rounded-full animate-bounce [animation-delay:0.4s]" />
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Form Bar */}
      <div className="p-3 bg-white border-t border-stone-200 shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(input);
          }}
          className="flex items-center gap-2"
        >
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything in English, Roman Urdu or Urdu..."
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs text-ink-primary focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 bg-stone-50/50"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="bg-[#462012] hover:bg-[#34180d] disabled:opacity-40 text-white p-2.5 rounded-xl transition-all shadow-sm shrink-0"
            title="Send Message"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-1.5 flex items-center justify-between text-[10px] text-stone-400 px-1">
          <span className="flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-emerald-600" />
            Zero paid AI tokens • Official Brand Support
          </span>
          <span>Lahore, Pakistan</span>
        </div>
      </div>
    </div>
  );
}
