import { Lang } from "@/data/support/types";

const URDU_SCRIPT_REGEX = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;

// Markers that are uniquely Roman Urdu and not common English words (omits "do", "to", "me", "so", "as", "is", "in", "it")
const ROMAN_URDU_MARKERS = new Set([
  // Question words
  "kya", "kiya", "kyun", "kyu", "kab", "kahan", "kahin", "kidhar", "kaise", "kaisay", "kitna", "kitne", "kitni",
  "konsa", "kaunsa", "konsi", "kaunsi", "konse", "kaunse", "kon", "koi", "kisi",
  // Auxiliary verbs / Tenses
  "hai", "hain", "tha", "thi", "the", "hoga", "hogi", "honge", "hota", "hoti", "hotay",
  "raha", "rahi", "rahay", "gaya", "gayi", "gaye", "chahiye", "chahye", "sakta", "sakti", "sakte",
  // Pronouns & Postpositions
  "ka", "ki", "ke", "ko", "se", "par", "pe", "mein", "toh",
  "ye", "yeh", "wo", "woh", "yehi", "wohi", "mera", "meri", "mere", "tera", "teri", "tere",
  "apka", "aapka", "apki", "aapki", "apke", "aapke", "mujhe", "hamein", "aap", "tum",
  // Common action verbs & vocabulary
  "karo", "karein", "karna", "bhejo", "bhejen", "bhej", "dain", "dein", "den",
  "mangwana", "mangwaya", "lena", "liya", "mila", "mili", "milay", "nahi", "nahe", "mat",
  "wapsi", "wapis", "badalna", "shikayat", "masla", "shukriya", "bhai", "baji", "sahib",
  "bohot", "boht", "zara", "theek", "acha", "achi", "achay", "bura", "ganda",
  "kapra", "kapray", "dhulnay", "dhona", "dhone", "chotay", "baray", "khula", "tang",
  "wala", "wali", "walay", "sirf", "bhi", "lekin", "magar", "agar",
]);

/**
 * Detects whether the input is Urdu script ("ur"), Roman Urdu ("roman"), or English ("en").
 */
export function detectLanguage(text: string): Lang {
  if (!text || !text.trim()) return "en";

  // 1. Urdu script detection
  if (URDU_SCRIPT_REGEX.test(text)) {
    return "ur";
  }

  // 2. Roman Urdu marker detection
  const words = text
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 0);

  if (words.length === 0) return "en";

  let romanCount = 0;
  for (const word of words) {
    if (ROMAN_URDU_MARKERS.has(word)) {
      romanCount++;
    }
  }

  // If at least 1 strong distinct Roman Urdu marker in short sentence (<= 5 words)
  // or at least 2 markers in longer sentence
  if (
    (words.length <= 5 && romanCount >= 1) ||
    (words.length > 5 && romanCount >= 2) ||
    romanCount / words.length >= 0.15
  ) {
    return "roman";
  }

  return "en";
}
