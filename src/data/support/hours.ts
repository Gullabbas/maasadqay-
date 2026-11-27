export interface BusinessHoursConfig {
  startHour: number; // 10 AM PKT
  endHour: number; // 10 PM (22) PKT
  timezone: string; // Asia/Karachi
  daysOpen: number[]; // 0-6 (Sunday to Saturday, open 7 days)
}

export const BUSINESS_HOURS: BusinessHoursConfig = {
  startHour: 10,
  endHour: 22,
  timezone: "Asia/Karachi",
  daysOpen: [0, 1, 2, 3, 4, 5, 6], // 7 days a week
};

export function isWithinBusinessHours(now = new Date()): {
  isOpen: boolean;
  statusMessage: string;
  nextOpenText: string;
} {
  try {
    // Format to Asia/Karachi local time
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: BUSINESS_HOURS.timezone,
      hour: "numeric",
      minute: "numeric",
      hour12: false,
    });

    const parts = formatter.formatToParts(now);
    const hourPart = parts.find((p) => p.type === "hour");
    const hour = hourPart ? parseInt(hourPart.value, 10) : now.getUTCHours() + 5;

    const isOpen = hour >= BUSINESS_HOURS.startHour && hour < BUSINESS_HOURS.endHour;

    return {
      isOpen,
      statusMessage: isOpen
        ? "Support team active • Lahore HQ"
        : "Team away (Hours: 10 AM – 10 PM PKT)",
      nextOpenText: "Our team will be available tomorrow at 10:00 AM PKT",
    };
  } catch (err) {
    // Fallback if timezone conversion fails
    const utcHour = now.getUTCHours();
    const pktHour = (utcHour + 5) % 24;
    const isOpen = pktHour >= 10 && pktHour < 22;
    return {
      isOpen,
      statusMessage: isOpen ? "Support team active" : "Team away (10 AM - 10 PM PKT)",
      nextOpenText: "Our team will be back at 10:00 AM PKT",
    };
  }
}

export function getBusinessHoursNotice(lang: string = "en"): string {
  if (lang === "ur") {
    return "(نوٹ: ہماری انسانی سپورٹ ٹیم فی الحال آف لائن ہے۔ ٹیم کے اوقات صبح 10:00 سے رات 10:00 بجے تک ہیں۔ ہم صبح 10 بجے آپ کا پیغام ترجیحی بنیادوں پر حل کریں گے!)";
  }
  if (lang === "roman") {
    return "(Note: Hamari human support team is waqt offline hai. Working hours: 10:00 AM se 10:00 PM PKT hain. Subah 10 baje aap se rabta kiya jaye ga!)";
  }
  return "(Note: Our human support team is currently offline. Operating hours are 10:00 AM to 10:00 PM PKT. We will review your ticket first thing at 10 AM!)";
}
