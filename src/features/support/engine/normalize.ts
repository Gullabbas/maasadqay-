/**
 * Multilingual Normalization & Transliteration Engine
 * Handles English, Urdu script, and Roman Urdu variations commonly typed by Pakistani online shoppers.
 */

const ROMAN_MAP: Record<string, string> = {
  // Questions & Quantity
  kitne: "how many",
  kitna: "how much",
  kitni: "how much",
  kab: "when",
  kahan: "where",
  kidhar: "where",
  kya: "what",
  kiya: "what",
  kaunsa: "which",
  konsa: "which",
  kon: "who",
  kyun: "why",
  kaisay: "how",
  kaise: "how",

  // Time & Arrival
  din: "days",
  dino: "days",
  ghante: "hours",
  waqt: "time",
  der: "delay",
  late: "delay",
  jaldi: "fast urgent",
  urgent: "urgent",
  pohanchega: "arrive delivery",
  pohnchega: "arrive delivery",
  pohenchega: "arrive delivery",
  milega: "receive delivery",
  milayga: "receive delivery",
  aayega: "arrive delivery",
  aega: "arrive delivery",

  // Action / Intent
  bhejo: "send",
  bhejen: "send",
  bhej: "send",
  chahiye: "want",
  chahye: "want",
  mangwana: "order buy",
  kharidna: "buy purchase",
  lena: "buy get",
  cancel: "cancel",
  mansookh: "cancel",
  roko: "stop cancel",

  // Pricing & Money
  qeemat: "price",
  qemat: "price",
  rate: "price",
  pesay: "money price",
  paise: "money price",
  kharcha: "charges fee",
  fees: "charges fee",
  charges: "charges fee",
  discount: "discount sale offer",
  off: "discount sale",
  chooT: "discount sale",
  bachat: "saving discount",
  sasta: "cheap clearance discount",

  // Logistics & Commerce
  delivery: "delivery shipping",
  shipping: "delivery shipping",
  courier: "courier tcs trax delivery",
  tcs: "courier delivery",
  trax: "courier delivery",
  leopard: "courier delivery",
  cod: "cod cash on delivery",
  cash: "cash cod",
  advance: "advance payment",
  online: "online payment card",
  jazzcash: "jazzcash mobile account payment",
  easypaisa: "easypaisa mobile account payment",
  bank: "bank transfer account payment",

  // Returns & Exchanges
  wapis: "return refund",
  wapsi: "return refund",
  vapisi: "return refund",
  badal: "exchange change",
  badalna: "exchange change",
  tabdeel: "exchange change",
  tabdeeli: "exchange change",
  exchange: "exchange change",
  refund: "refund return money",
  kharab: "damaged defective wrong",
  toota: "damaged broken",
  fata: "damaged torn",
  galat: "wrong incorrect item",
  ghalat: "wrong incorrect item",
  shikayat: "complaint issue problem",
  masla: "problem complaint issue",

  // Sizing & Product
  size: "size measurement fit",
  chart: "size chart measurement",
  naap: "measurement size",
  fit: "fit size",
  chota: "small tight size",
  bara: "large big loose size",
  khula: "loose wide size",
  tang: "tight small size",
  umar: "age size",
  saal: "years age",
  mahina: "months age",
  fabric: "fabric cloth material",
  kapra: "fabric cloth material",
  kapray: "clothes apparel dresses",
  rang: "color shade",
  colour: "color",
  suit: "suit dress kurta",
  kurta: "kurta eastern wear",
  pajama: "pajama bottom",
  shalwar: "shalwar eastern wear",

  // Store & Contact
  dukan: "store shop location branch",
  shop: "store shop location branch",
  branch: "store shop location branch",
  pata: "address location store",
  address: "address location store",
  lahore: "lahore gulberg karim block",
  rabta: "contact phone whatsapp call",
  call: "call phone contact",
  phone: "phone call contact",
  whatsapp: "whatsapp message contact",
  num: "phone number contact",
  numb: "phone number contact",
  number: "phone number contact",

  // Help & Person
  insan: "human person agent representative",
  banda: "human person agent representative",
  bandi: "human person agent representative",
  agent: "human agent representative person",
  human: "human person agent representative",
  madad: "help support assist",
  help: "help support assist",
};

/**
 * Normalizes colloquial Pakistani WhatsApp Roman Urdu spellings and phonetic variations
 * (e.g. "muja" -> "mujhe", "ni" -> "nahi", "huva" -> "hua", "hen" -> "hain", "kn kn sa" -> "kon kon se")
 */
export function normalizeRomanUrdu(text: string): string {
  if (!text) return "";
  let s = text.toLowerCase();

  // Multi-word question phrases
  s = s.replace(/\bkn\s+kn\s+(sa|se|sy)\b/g, "kon kon se");
  s = s.replace(/\bkon\s+kon\s+(sa|se|sy)\b/g, "kon kon se");
  s = s.replace(/\b(kn\s+sa|knsa)\b/g, "konsa");
  s = s.replace(/\b(kn\s+se|knse)\b/g, "konse");

  // First-person pronouns
  s = s.replace(/\b(muja|muje|mje|mjhe|mko|mujko)\b/g, "mujhe");
  s = s.replace(/\b(humain|humein|hmko)\b/g, "humein");

  // Negations
  s = s.replace(/\b(ni|nhi|nh|nai|nehi|nae)\b/g, "nahi");

  // Auxiliary verbs & states
  s = s.replace(/\b(huva|hwa|hoa|hoowa)\b/g, "hua");
  s = s.replace(/\b(hen|hn|heen|hyn)\b/g, "hain");
  s = s.replace(/\b(recive|recieve|recvd)\b/g, "receive");
  s = s.replace(/\b(dlvr|delivr)\b/g, "deliver");

  // Clothing & Product terminology
  s = s.replace(/\b(shlw|shalwr)\b/g, "shalwar");
  s = s.replace(/\b(krta)\b/g, "kurta");
  s = s.replace(/\b(colrs?|clrs?)\b/g, "colors");
  s = s.replace(/\b(masla|maslah)\b/g, "issue");

  // Contextual "he" -> "hai"
  s = s.replace(/\b(issue|masla|chota|bara|tight|khula|nahi|ni|mila|huva|hua|kharab|theek|karna|chahiye|aya|pohncha)\s+he\b/g, "$1 hai");
  s = s.replace(/\bhe([.!?\s]|$)/g, "hai$1");

  // Preposition "ma" / "mai" -> "mein"
  s = s.replace(/\b(size|kurta|shalwar|suit|parcel|delivery)\s+(ma|mai)\b/g, "$1 mein");
  s = s.replace(/\b(ma|mai)\s+(issue|masla|problem|kn|kon|kya|shamil)\b/g, "mein $2");

  // Conjunction "or" / "nd" -> "aur"
  s = s.replace(/\b(size|color|colour|rang|kameez|trouser)\s+(or|nd)\s+(size|color|colour|rang|shalwar|pajama|trouser|colors|colours)\b/g, "$1 aur $3");

  return s;
}

/**
 * Strips accents, Urdu diacritics (Harakat/Tashkeel), removes special symbols,
 * converts to lowercase, normalizes WhatsApp Roman Urdu variations, and trims excessive whitespace.
 */
export function normalize(input: string): string {
  if (!input) return "";
  const cleaned = input
    .toLowerCase()
    .normalize("NFKD")
    // Strip Arabic/Urdu diacritics: Fatha, Damma, Kasra, Shadda, Sukun, Tanween
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    // Keep letters (Latin, Arabic/Urdu script) and numbers
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

  return normalizeRomanUrdu(cleaned);
}

/**
 * Expands Roman Urdu keywords into semantic English equivalents to bridge
 * customer queries with our search index.
 */
export function expand(text: string): string {
  if (!text) return "";
  const words = text.split(" ");
  const expandedWords = words.map((w) => ROMAN_MAP[w] ?? w);
  return expandedWords.join(" ");
}
