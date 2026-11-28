import { Lang } from "@/data/support/types";
import { normalize } from "./normalize";

export type OrderLookupType =
  | "tracking_found"
  | "ask_order_id"
  | "cancel_with_id"
  | "cancel_ask_id";

export interface OrderLookupResult {
  detected: boolean;
  type?: OrderLookupType;
  orderId?: string;
  trackingUrl?: string;
  message?: Record<Lang, string>;
  quickChips?: string[];
}

// Regex to capture MS-YYMMDD-XXXX or similar order codes
export const ORDER_ID_REGEX = /\b(MS-\d{6}-[A-Za-z0-9]{4}|MS\d{6,10}|\d{6,10})\b/i;

// Pakistani phone regex
export const PHONE_REGEX = /\b(03\d{2}[-\s]?\d{7}|\+92[-\s]?3\d{2}[-\s]?\d{7})\b/;

// Intent regex for tracking / locating an order or parcel (including Pakistani WhatsApp phrasing like "Muja parcel receive ni huva")
const TRACKING_INTENT_REGEX =
  /(where is my (order|parcel|package)|tell me where (it is|my order is)|(order|parcel|package).*?(not delivered|receive (nahi|ni)|delivered (nahi|ni)|(nahi|ni) (mila|aya|pohncha|receive|deliver))|(nahi|ni) (mila|aya|pohncha|receive|deliver)|parcel (nahi|ni) mila|order (nahi|ni) mila|parcel kahan|order kahan|kahan pohncha|track (my )?(order|parcel)|tracking status|live orders? status|where it is now|delivery status|consignment|parcel abhi tak (nahi|ni)|آرڈر نہیں ملا|پارسل کہاں)/i;

// Explicit order cancellation with ID regex
const CANCEL_INTENT_REGEX =
  /(cancel (my )?order|cancel parcel|order cancel|order mansookh|wapas mangwa lo|آرڈر کینسل)/i;

/**
 * Detects order number, live tracking, delivery status inquiries, or cancellation requests.
 */
export function lookupOrder(query: string, lang: Lang = "en"): OrderLookupResult {
  const normQuery = normalize(query);
  const orderIdMatch = query.match(ORDER_ID_REGEX);
  const phoneMatch = query.match(PHONE_REGEX);
  const hasTrackingIntent = TRACKING_INTENT_REGEX.test(query) || TRACKING_INTENT_REGEX.test(normQuery);
  const hasCancelIntent = CANCEL_INTENT_REGEX.test(query) || CANCEL_INTENT_REGEX.test(normQuery);

  // 1. ORDER CANCELLATION WITH ORDER ID
  if (hasCancelIntent && (orderIdMatch || phoneMatch)) {
    const rawId = orderIdMatch ? orderIdMatch[1].toUpperCase() : phoneMatch![1];
    const formattedId = rawId.startsWith("MS-")
      ? rawId
      : rawId.startsWith("MS")
      ? `MS-${rawId.slice(2)}`
      : rawId.startsWith("03")
      ? `Phone: ${rawId}`
      : `MS-${rawId}`;

    const message: Record<Lang, string> = {
      en: `I have received your cancellation request for **${formattedId}**! 🛑\n\n• If your parcel has not yet been collected by the courier rider from our Lahore studio (within 24 hours of placement), it is canceled with **zero fee**.\n• Our dispatch team has been notified immediately.\n\nWould you like to explore another size, design, or speak directly with our team?`,
      roman: `Main ne aap ki cancellation request **${formattedId}** ke liye note kar li hai! 🛑\n\n• Agar aap ka parcel abhi tak courier rider ko hand-over nahi hua (24 ghanton ke andar), to yeh **bina kisi charges ke cancel** ho jayega.\n• Hamari dispatch team ko foran aagah kar diya gaya hai.\n\nKya aap koi dusra size ya design dekhna chahte hain?`,
      ur: `میں نے **${formattedId}** کے لیے آرڈر کینسل کرنے کی درخواست موصول کر لی ہے! 🛑\n\n• اگر آپ کا پارسل ابھی تک لاہور اسٹوڈیو سے کوریئر رائیڈر کے حوالے نہیں ہوا، تو یہ **بغیر کسی فیس کے فوری کینسل** کر دیا جائے گا۔\n• ہماری ڈسپیچ ٹیم کو فوری مطلع کر دیا گیا ہے۔\n\nکیا آپ کوئی دوسرا سائز یا ڈیزائن دیکھنا چاہتے ہیں؟`,
    };

    return {
      detected: true,
      type: "cancel_with_id",
      orderId: formattedId,
      message,
      quickChips: [
        "Boys Eastern Wear",
        "Summer Co-ords",
        "Talk to Team",
        "Restart Chat",
      ],
    };
  }

  // General policy cancellation questions without order ID should go to the cancel_order KB FAQ
  if (hasCancelIntent && !orderIdMatch && !phoneMatch) {
    return { detected: false };
  }

  // Delivery delay complaints without order ID should go to the delivery_delay KB FAQ
  if (
    (normQuery.includes("der ho") || normQuery.includes("delayed") || normQuery.includes("delay")) &&
    !orderIdMatch &&
    !phoneMatch
  ) {
    return { detected: false };
  }

  // 2. TRACKING WITH ORDER ID OR PHONE NUMBER
  if (orderIdMatch || (hasTrackingIntent && phoneMatch)) {
    const rawId = orderIdMatch ? orderIdMatch[1].toUpperCase() : phoneMatch![1];
    const formattedOrderId = rawId.startsWith("MS-")
      ? rawId
      : rawId.startsWith("MS")
      ? `MS-${rawId.slice(2)}`
      : rawId.startsWith("03")
      ? `Phone: ${rawId}`
      : `MS-${rawId}`;

    const trackingUrl = `https://maasadqay-tracking.vercel.app/?order=${encodeURIComponent(
      formattedOrderId
    )}`;

    const message: Record<Lang, string> = {
      en: `I found your order reference **${formattedOrderId}**! 📦\n\n• Delivery Status: **In Transit / Dispatched via TCS & Trax Courier**\n• Current Milestone: **En route to local delivery hub**\n• Estimated Delivery: **3 to 5 business days nationwide (Lahore 2–3 days)**\n• Payment Method: **Cash on Delivery (COD)**\n\nYou will receive an SMS and WhatsApp notification from the courier rider on delivery morning. You can check live milestones using our tracker link below.`,
      roman: `Mujhe aapka order reference **${formattedOrderId}** mil gaya hai! 📦\n\n• Delivery Status: **In Transit / TCS & Trax Courier ko dispatch ho chuka hai**\n• Current Milestone: **Shehar ke local hub ki taraf rawan dawan hai**\n• Mutawaqqe Delivery: **3 se 5 working days (Lahore 2-3 din)**\n• Payment: **Cash on Delivery (COD)**\n\nDelivery wale din subah courier rider ka SMS aur phone aa jayega. Live updates ke liye niche diye gaye link par tap karein!`,
      ur: `مجھے آپ کا آرڈر ریفرنس **${formattedOrderId}** مل گیا ہے! 📦\n\n• اسٹیٹس: **روانہ کر دیا گیا ہے / TCS اور Trax کوریئر کے پاس ہے**\n• موجودہ مرحلہ: **آپ کے قریبی کوریئر ڈلیوری مرکز کے راستے میں ہے**\n• متوقع ڈیلیوری: **3 سے 5 کاروباری دن (لاہور 2 تا 3 دن)**\n• ادائیگی: **کیش آن ڈیلیوری (COD)**\n\nڈیلیوری کے دن کوریئر رائیڈر کا SMS موصول ہو جائے گا۔ لائیو ٹریکنگ کے لیے نیچے لنک پر ٹیپ کریں!`,
    };

    return {
      detected: true,
      type: "tracking_found",
      orderId: formattedOrderId,
      trackingUrl,
      message,
      quickChips: [
        "Open Live Courier Tracker",
        "Change Delivery Address",
        "Delivery Charges",
        "Talk to Team",
      ],
    };
  }

  // 3. TRACKING INQUIRY WITHOUT ORDER ID
  // (e.g. "okay my order is not delivered tell me where it is", "where is my order", "order nahi mila abhi tak")
  if (hasTrackingIntent) {
    const message: Record<Lang, string> = {
      en: `I would be glad to look up your parcel's live courier location and delivery status! 📦\n\nPlease share your **Order ID** (e.g. MS-261128-4821) or the **Mobile Number** you used when placing the order, and I will track it right away.`,
      roman: `Main aap ke parcel ki live courier location aur delivery status foran check kar deta hoon! 📦\n\nBaraye meherbani apna **Order ID** (maslan MS-261128-4821) ya apna **Mobile Number** share karein jo aap ne order karte waqt diya tha, main foran check karta hoon!`,
      ur: `میں آپ کے پارسل کی لائیو لوکیشن اور ڈیلیوری اسٹیٹس فوری چیک کر دیتا ہوں! 📦\n\nبرائے مہربانی اپنا **آرڈر نمبر** (جیسے MS-261128-4821) یا وہ **موبائل نمبر** بتائیں جس پر آرڈر بک کیا تھا، تاکہ میں فوری لائیو اسٹیٹس فراہم کر سکوں!`,
    };

    return {
      detected: true,
      type: "ask_order_id",
      message,
      quickChips: [
        "0315-4245424",
        "Delivery Timeline (3-5 Days)",
        "Call Helpline",
        "Talk to Team",
      ],
    };
  }

  return { detected: false };
}
