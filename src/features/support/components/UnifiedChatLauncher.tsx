"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useChatUIStore } from "@/lib/store";
import { SupportErrorBoundary } from "./SupportErrorBoundary";

// Lazy-load SupportChatWidget and AiOrderChatbot for high Lighthouse score
const SupportChatWidget = dynamic(() => import("./SupportChatWidget"), {
  ssr: false,
});
const AiOrderChatbot = dynamic(() => import("@/components/chat/AiOrderChatbot"), {
  ssr: false,
});

export default function UnifiedChatLauncher() {
  const isEnabled = process.env.NEXT_PUBLIC_SUPPORT_BOT_ENABLED !== "false";

  // If support bot is disabled, render the baseline order chatbot directly
  if (!isEnabled) {
    return (
      <SupportErrorBoundary>
        <AiOrderChatbot />
      </SupportErrorBoundary>
    );
  }

  return (
    <SupportErrorBoundary>
      <AiOrderChatbot isSupportEnabled={true} />
    </SupportErrorBoundary>
  );
}
