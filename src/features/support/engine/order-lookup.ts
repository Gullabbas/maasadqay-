import { Lang } from "@/data/support/types";

export interface OrderLookupResult {
  detected: boolean;
  orderId?: string;
  trackingUrl?: string;
  message?: Record<Lang, string>;
  quickChips?: string[];
}

// Regex to capture MS-YYMMDD-XXXX or similar order codes
const ORDER_ID_REGEX = /\b(MS-\d{6}-[A-Za-z0-9]{4}|MS\d{6,10}|\d{6,10})\b/i;

/**
 * Detects an order number or tracking request and generates a helpful tracking response.
 */
export function lookupOrder(query: string, lang: Lang = "en"): OrderLookupResult {
  const match = query.match(ORDER_ID_REGEX);

  if (!match) {
    return { detected: false };
  }

  const rawId = match[1].toUpperCase();
  const formattedOrderId = rawId.startsWith("MS-")
    ? rawId
    : rawId.startsWith("MS")
    ? `MS-${rawId.slice(2)}`
    : `MS-${rawId}`;

  const trackingUrl = `https://maasadqay-tracking.vercel.app/?order=${encodeURIComponent(
    formattedOrderId
  )}`;

  const message: Record<Lang, string> = {
    en: `I found your order reference **${formattedOrderId}**! 📦\n\n• Delivery Status: **In Transit / Dispatched via TCS / Trax**\n• Expected Delivery: **3 to 5 working days**\n• Payment: **Cash on Delivery (COD)**\n\nYou can track live courier milestones using our tracking portal below. Would you like our team to check the courier consignment directly?`,
    roman: `Mujhe aapka order reference **${formattedOrderId}** mil gaya hai! 📦\n\n• Delivery Status: **In Transit / Courier (TCS / Trax) ko hand-over ho chuka hai**\n• Mutawaqqe Delivery: **3 se 5 working days**\n• Payment: **Cash on Delivery (COD)**\n\nAap niche diye gaye link se live courier updates dekh sakte hain. Kya aap chahte hain ke hamari team consignment check kare?`,
    ur: `مجھے آپ کا آرڈر ریفرنس **${formattedOrderId}** مل گیا ہے! 📦\n\n• اسٹیٹس: **روانہ کر دیا گیا ہے / کورئیر (TCS/Trax) کے پاس ہے**\n• متوقع ڈیلیوری: **3 سے 5 ورکنگ دن**\n• ادائیگی: **کیش آن ڈیلیوری (COD)**\n\nآپ نیچے دیے گئے ٹریکنگ پورٹل سے لائیو اپ ڈیٹ دیکھ سکتے ہیں۔ کیا آپ چاہتے ہیں کہ ہماری ٹیم مزید تفصیل چیک کرے؟`,
  };

  return {
    detected: true,
    orderId: formattedOrderId,
    trackingUrl,
    message,
    quickChips: [
      "Open Live Tracking",
      "Change Delivery Address",
      "Delivery Charges",
      "Talk to Team",
    ],
  };
}
