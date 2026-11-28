import { PRODUCTS } from "@/data/catalog";
import { Product } from "@/types";
import { Lang } from "@/data/support/types";
import { normalize } from "./normalize";

export interface CatalogLookupResult {
  found: boolean;
  product?: Product;
  message?: Record<Lang, string>;
  quickChips?: string[];
}

// SKUs in our catalog: BCSRC20, BCSRC21, TDCR01, TD02, TD03, BEW01, BEW02, BEW03, BEW04, ACC01, B2PC05, BGT99, GCS79, etc.
const SKU_REGEX = /\b(BCSRC\d+|TDCR\d+|TD\d+|ACC\d+|BEW\d+|B2PC\d+|BGT\d+|GCS\d+|PROD-\w+)\b/i;

// Words to strictly ignore as general inquiries that belong to the FAQ knowledge base
const GENERAL_FAQ_WORDS = new Set([
  "delivery", "shipping", "charges", "courier", "track", "tracking",
  "exchange", "return", "refund", "damaged", "cancel", "address",
  "location", "contact", "phone", "whatsapp", "email", "timings",
  "hours", "helpline", "account", "login", "password"
]);

// Recommendation & superlative intent markers
const RECOMMEND_WORDS = new Set([
  "best", "top", "recommend", "recommended", "recommendation", "suggest", "suggestion",
  "popular", "trending", "bestseller", "bestselling", "favorite", "favourite",
  "acha", "achha", "achhi", "behtareen", "sabse", "sab se", "konsa", "kaunsa",
  "kya loon", "what should i buy", "what to buy"
]);

/**
 * Searches the live product catalog by SKU, specific product name, category,
 * or general recommendation queries to act like a knowledgeable human sales associate.
 */
export function lookupCatalog(query: string, lang: Lang = "en"): CatalogLookupResult {
  const normQuery = normalize(query);
  if (!normQuery) {
    return { found: false };
  }

  const words = normQuery.split(" ").filter(Boolean);

  // 1. DIRECT SKU LOOKUP FIRST (e.g. BCSRC20, BEW01, TDCR01, ACC01)
  const skuMatch = query.match(SKU_REGEX);
  if (skuMatch) {
    const sku = skuMatch[1].toUpperCase();
    const product = PRODUCTS.find(
      (p) => p.sku.toUpperCase() === sku || p.id.toUpperCase() === sku
    );
    if (product) {
      return formatProductResponse(product, lang);
    }
  }

  // 2. CHECK IF THIS IS AN FAQ TOPIC THAT SHOULD BE ANSWERED BY THE KNOWLEDGE BASE
  // (Care & Washing, Fabric Quality, Bulk/Wholesale, Promo Codes, Sizing Guides, General Logistics)
  const isWashingFaq =
    normQuery.includes("wash") ||
    normQuery.includes("dhone") ||
    normQuery.includes("dhulnay") ||
    normQuery.includes("shrink");

  const isFabricQualityFaq =
    normQuery.includes("fabric") ||
    normQuery.includes("kapra kaisa") ||
    normQuery.includes("material") ||
    normQuery.includes("quality");

  const isWholesaleFaq =
    normQuery.includes("wholesale") ||
    normQuery.includes("bulk") ||
    normQuery.includes("reseller") ||
    normQuery.includes("ہول سیل");

  const isDiscountPromoFaq =
    normQuery.includes("coupon") ||
    normQuery.includes("promo") ||
    normQuery.includes("voucher") ||
    normQuery.includes("kab lagti") ||
    normQuery.includes("kab shuru") ||
    (normQuery.includes("discount") && (normQuery.includes("code") || normQuery.includes("offer")));

  const isSizingGuideFaq =
    normQuery.includes("size chart") ||
    normQuery.includes("chart") ||
    normQuery.includes("measurement") ||
    normQuery.includes("sizing") ||
    ((normQuery.includes("size") &&
      (normQuery.includes("available") || normQuery.includes("guide") || normQuery.includes("which age"))) &&
      !normQuery.includes("best") &&
      !normQuery.includes("recommend") &&
      !normQuery.includes("color") &&
      !normQuery.includes("colours") &&
      !normQuery.includes("rang"));

  const isNewArrivalsFaq =
    (normQuery.includes("new arrival") ||
      normQuery.includes("naye kapray") ||
      (normQuery.includes("collection") && !normQuery.includes("best") && !normQuery.includes("kurta"))) &&
    !normQuery.includes("best") &&
    !normQuery.includes("recommend");

  const isAccessoriesFaq =
    (normQuery.includes("accessories") || normQuery.includes("socks") || normQuery.includes("mittens") || normQuery.includes("caps")) &&
    (normQuery.includes("range") ||
      normQuery.includes("what") ||
      normQuery.includes("kya kya") ||
      normQuery.includes("sell") ||
      normQuery.includes("available") ||
      normQuery.includes("رینج")) &&
    !normQuery.includes("best") &&
    !normQuery.includes("recommend") &&
    !normQuery.includes("price") &&
    !SKU_REGEX.test(query);

  const isClearanceFaq =
    (normQuery.includes("clearance") ||
      normQuery.includes("under 599") ||
      normQuery.includes("under 799")) &&
    (normQuery.includes("sale") ||
      normQuery.includes("kya hai") ||
      normQuery.includes("budget") ||
      normQuery.includes("tiers")) &&
    !normQuery.includes("best") &&
    !normQuery.includes("recommend");

  const isGeneralFaq = words.some((w) => GENERAL_FAQ_WORDS.has(w));

  if (
    isWashingFaq ||
    isFabricQualityFaq ||
    isWholesaleFaq ||
    isDiscountPromoFaq ||
    isSizingGuideFaq ||
    isNewArrivalsFaq ||
    isAccessoriesFaq ||
    isClearanceFaq ||
    isGeneralFaq
  ) {
    // Let the knowledge base answer with policy/guidance
    return { found: false };
  }

  // 2. SPECIFIC PRODUCT FEATURE / COLOR / TITLE MATCH
  // Check for multi-word or unique product signifiers
  const specificProduct = findSpecificProduct(normQuery);
  if (specificProduct) {
    return formatProductResponse(specificProduct, lang);
  }

  // 3. CATEGORY & OCCASION RECOMMENDATION LOOKUP
  // E.g. "can you tell me best kurta", "recommend a summer co-ord", "wedding clothes", "toddler suits"
  const categoryResult = handleCategoryRecommendation(normQuery, lang);
  if (categoryResult.found) {
    return categoryResult;
  }

  // 4. GENERAL STORE RECOMMENDATION / BESTSELLER INQUIRY
  // E.g. "what do you recommend", "what is your best seller", "sab se acha kya hai", "what should I buy"
  const isGeneralRecommendation =
    words.some((w) => RECOMMEND_WORDS.has(w)) ||
    normQuery.includes("what is best") ||
    normQuery.includes("recommend something") ||
    normQuery.includes("what to buy") ||
    normQuery.includes("store collection") ||
    normQuery.includes("kapre dikhao") ||
    normQuery.includes("best selling");

  if (isGeneralRecommendation) {
    return formatStoreRecommendation(lang);
  }

  return { found: false };
}

/**
 * Matches queries against specific unique product indicators.
 */
function findSpecificProduct(normQuery: string): Product | undefined {
  // Direct unique keyword mappings
  if (normQuery.includes("royal cobalt") || normQuery.includes("cobalt kurta")) {
    return PRODUCTS.find((p) => p.sku === "BEW01");
  }
  if (normQuery.includes("sage green") || normQuery.includes("eucalyptus")) {
    return PRODUCTS.find((p) => p.sku === "BEW02");
  }
  if (normQuery.includes("rust waistcoat") || normQuery.includes("3 piece set") || normQuery.includes("3-piece set")) {
    return PRODUCTS.find((p) => p.sku === "BEW03");
  }
  if (normQuery.includes("prince coat") || normQuery.includes("mustard gold prince")) {
    return PRODUCTS.find((p) => p.sku === "BEW04");
  }
  if (normQuery.includes("sky blue") && (normQuery.includes("coord") || normQuery.includes("set") || normQuery.includes("summer"))) {
    return PRODUCTS.find((p) => p.sku === "BCSRC20");
  }
  if (normQuery.includes("terracotta") || normQuery.includes("linen set") || normQuery.includes("linen casual")) {
    return PRODUCTS.find((p) => p.sku === "BCSRC21");
  }
  if (normQuery.includes("dusty rose")) {
    return PRODUCTS.find((p) => p.sku === "TDCR01");
  }
  if (normQuery.includes("ribbed") || normQuery.includes("waffle romper")) {
    return PRODUCTS.find((p) => p.sku === "TD02");
  }
  if (normQuery.includes("mint sage") || normQuery.includes("play set")) {
    return PRODUCTS.find((p) => p.sku === "TD03");
  }
  if (normQuery.includes("honey mustard") && (normQuery.includes("toddler") || normQuery.includes("lounge"))) {
    return PRODUCTS.find((p) => p.sku === "TD04");
  }
  if (normQuery.includes("sky pastel") || normQuery.includes("onesie")) {
    return PRODUCTS.find((p) => p.sku === "TD05");
  }
  if (normQuery.includes("earth beige")) {
    return PRODUCTS.find((p) => p.sku === "TD06");
  }
  if (normQuery.includes("beige summer") || normQuery.includes("resort collar")) {
    return PRODUCTS.find((p) => p.sku === "B2PC05");
  }
  if (normQuery.includes("safari") || normQuery.includes("graphic tee")) {
    return PRODUCTS.find((p) => p.sku === "BGT99");
  }
  if (normQuery.includes("pastel floral") || normQuery.includes("girls co-ord") || normQuery.includes("girls coord")) {
    return PRODUCTS.find((p) => p.sku === "GCS79");
  }
  if (normQuery.includes("beanie") || normQuery.includes("pom pom")) {
    return PRODUCTS.find((p) => p.sku === "ACC01");
  }
  if (normQuery.includes("grip socks") || normQuery.includes("non slip socks")) {
    return PRODUCTS.find((p) => p.sku === "ACC02");
  }
  if (normQuery.includes("bow tie") || normQuery.includes("velvet bow")) {
    return PRODUCTS.find((p) => p.sku === "ACC03");
  }
  if (normQuery.includes("kashmiri shawl") || (normQuery.includes("shawl") && normQuery.includes("boys"))) {
    return PRODUCTS.find((p) => p.sku === "ACC04");
  }

  // Substring match across full product titles requiring 2+ distinct words
  let bestScore = 0;
  let matchedProduct: Product | undefined;

  for (const product of PRODUCTS) {
    const normName = normalize(product.name);
    const nameWords = normName.split(" ").filter((w) => w.length > 2 && w !== "boys" && w !== "kids");

    let matchCount = 0;
    for (const nw of nameWords) {
      if (normQuery.includes(nw)) {
        matchCount++;
      }
    }

    if (matchCount >= 2 && matchCount > bestScore) {
      bestScore = matchCount;
      matchedProduct = product;
    }
  }

  return matchedProduct;
}

/**
 * Handles category or occasion-level queries with tailored, human sales associate recommendations.
 */
function handleCategoryRecommendation(normQuery: string, lang: Lang): CatalogLookupResult {
  // A. KURTA / EASTERN FESTIVE WEAR / EID
  if (
    normQuery.includes("kurta") ||
    normQuery.includes("kurte") ||
    normQuery.includes("kurti") ||
    normQuery.includes("shalwar kameez") ||
    normQuery.includes("eastern") ||
    normQuery.includes("festive") ||
    normQuery.includes("eid") ||
    normQuery.includes("کرتا") ||
    normQuery.includes("پاجامہ")
  ) {
    const bew01 = PRODUCTS.find((p) => p.sku === "BEW01")!;

    // A1. Specific inquiry about available sizes and/or colors in Kurta Shalwar
    const isAskingSizesOrColors =
      (normQuery.includes("size") || normQuery.includes("sizes") || normQuery.includes("naap")) &&
      (normQuery.includes("color") ||
        normQuery.includes("colour") ||
        normQuery.includes("rang") ||
        normQuery.includes("shade") ||
        normQuery.includes("kn kn sa") ||
        normQuery.includes("kon kon se") ||
        normQuery.includes("hen") ||
        normQuery.includes("hain") ||
        normQuery.includes("available"));

    if (isAskingSizesOrColors) {
      const message: Record<Lang, string> = {
        en: `In our **Boys Eastern Kurta Shalwar & Pajama Collection**, we have all popular sizes and stunning festive colors available in stock! ✨\n\n📏 **Available Sizes:**\n• **2–3Y, 3–4Y, 5–6Y, 7–8Y, 9–10Y, and 11–12Y** (fits children aged 2 up to 12 years comfortably)\n\n🎨 **Available Colors & Best-Sellers:**\n1. **Royal Cobalt Blue** (*BEW01* - Festive raw-silk jacquard kurta with white pajama, Rs. 2,450)\n2. **Sage Green** (*BEW02* - Subtle & modern festive kurta with trouser, Rs. 2,250)\n3. **Deep Festive Maroon** (*BEW03* - Premium Jamawar waistcoat suit, Rs. 3,450)\n4. **Soft Ivory Off-White** (*BEW04* - Delicate embroidered Eid kurta pajama, Rs. 2,350)\n\nAll our kurtas feature **100% breathable pure lawn inner lining** so they are super comfortable and never itch.\n\nWhich size or color would you like for your child?`,
        roman: `Hamare **Boys Eastern Kurta Shalwar & Pajama Collection** mein tamam popular sizes aur khubsurat festive colors dastyab hain! ✨\n\n📏 **Dastyab Sizes:**\n• **2–3Y, 3–4Y, 5–6Y, 7–8Y, 9–10Y, aur 11–12Y** (2 saal se 12 saal tak ke bachon ke liye)\n\n🎨 **Dastyab Colors & Best-Sellers:**\n1. **Royal Cobalt Blue** (*BEW01* - Shahi raw-silk jacquard kurta white pajama ke sath, Rs. 2,450)\n2. **Sage Green** (*BEW02* - Nafees festive kurta trouser, Rs. 2,250)\n3. **Deep Festive Maroon** (*BEW03* - Premium Jamawar waistcoat suit, Rs. 3,450)\n4. **Soft Ivory Off-White** (*BEW04* - Eid special embroidered kurta, Rs. 2,350)\n\nHar kurte ke andar **100% naram lawn lining** lagi hai taake bache ko zara bhi chubhan ya kharish na ho.\n\nAap apne bache ke liye konsa age/size aur color pasand karein ge?`,
        ur: `ہمارے **بوائز ایسٹرن کُرتا شلوار اور پاجامہ کلیکشن** میں تمام مقبول سائزز اور شاندار رنگ دستیاب ہیں! ✨\n\n📏 **دستیاب سائزز:**\n• **2–3 سال، 3–4 سال، 5–6 سال، 7–8 سال، 9–10 سال، اور 11–12 سال**\n\n🎨 **دستیاب رنگ اور مقبول ترین ڈیزائن:**\n1. **رائل کوبالٹ بلیو** (*BEW01* - کُرتا پاجامہ، 2,450 روپے)\n2. **سیج گرین** (*BEW02* - کُرتا ٹراؤزر، 2,250 روپے)\n3. **ڈِیپ مَرون** (*BEW03* - جماوار واسکٹ سوٹ، 3,450 روپے)\n4. **آئیوری وائٹ / آف وائٹ** (*BEW04* - عید اسپیشل کڑھائی والا کُرتا، 2,350 روپے)\n\nتمام کُرتوں کے اندر **100% نرم لان کی لائننگ** ہے تاکہ بچے کی جلد پر کوئی چبھن نہ ہو۔\n\nآپ اپنے بچے کے لیے کون سا سائز اور رنگ پسند کریں گے؟`,
      };

      return {
        found: true,
        product: bew01,
        message,
        quickChips: [
          "Order Royal Cobalt (BEW01)",
          "Order Sage Green (BEW02)",
          "Size Chart Guide",
          "Talk to Team",
        ],
      };
    }

    const message: Record<Lang, string> = {
      en: `Our #1 bestselling and most loved kurta is the **Boys Royal Cobalt Festive Kurta Pajama (BEW01)** (Rs. 2,450, was Rs. 4,899 — 50% OFF, 4.9★ rating)! 🌟\n\nHere is why parents and children adore it:\n• **Authentic raw-silk jacquard look** with delicate threadwork along the band collar and placket.\n• **100% breathable soft lawn lining inside** so it never itches sensitive skin or chafes.\n• Comes complete with a matching crisp white elasticated pajama.\n• Ideal for Eid, family weddings, and Friday celebrations.\n\n💡 *Looking for something subtle & earthy?* Our **Boys Sage Green Kurta Trouser (BEW02)** (Rs. 2,250) is also a customer favorite!\n\nWould you like to place a Cash on Delivery order for this now?`,
      roman: `Maa Sadqay par hamara sab se zyada pasand kiya jane wala aur top-rated kurta **Boys Royal Cobalt Festive Kurta Pajama (BEW01)** hai (Qeemat: **Rs. 2,450**, pehle Rs. 4,899 — 50% OFF, 4.9★ rating)! 🌟\n\nWalidain isay is liye be-hadd pasand karte hain:\n• Shahi **raw-silk jacquard look** aur collar par nafees thread embroidery.\n• Andar **100% naram lawn lining** hai taake bachon ki gardan par zara bhi kharish ya chubhan na ho.\n• Sath crisp white elasticated pajama shamil hai.\n• Eid, shadiyon aur festive events ke liye behtareen choice hai.\n\n💡 *Agar aap halka aur subtle shade chahte hain*, to hamara **Boys Sage Green Kurta Trouser (BEW02)** (Rs. 2,250) bhi bohot maqbool hai!\n\nKya aap Royal Cobalt Kurta ka Cash on Delivery order abhi book karna chahte hain?`,
      ur: `ماں صدقے پر ہمارا سب سے زیادہ مقبول اور ٹاپ ریٹیڈ کُرتا **Boys Royal Cobalt Festive Kurta Pajama (BEW01)** ہے (قیمت: **2,450 روپے**، اصل قیمت 4,899 روپے — 50% رعایت، 4.9★ ریٹنگ)! 🌟\n\nوالدین اور مائیں اسے بے حد پسند کرتی ہیں کیونکہ:\n• شاندار **را سلک جیکارڈ لک** اور کالر پر نفیس دھاگے کی کڑھائی۔\n• اندر **100% نرم لان کی لائننگ** تاکہ بچے کی جلد پر بالکل چبھن یا خارش نہ ہو۔\n• ساتھ آرام دہ سفید الیسٹک پاجامہ شامل ہے۔\n• عید، شادی اور تہواروں کے لیے پرفیکٹ انتخاب ہے۔\n\n💡 *اگر آپ ہلکا اور سوبَر رنگ چاہتے ہیں* تو ہمارا **Boys Sage Green Kurta Trouser (BEW02)** (2,250 روپے) بھی بے حد پسند کیا جاتا ہے!\n\nکیا آپ اس کا کیش آن ڈیلیوری آرڈر ابھی بک کرنا چاہتے ہیں؟`,
    };

    return {
      found: true,
      product: bew01,
      message,
      quickChips: [
        "Order Royal Cobalt (BEW01)",
        "View Sage Green Kurta",
        "View Size Chart",
        "Delivery Charges",
      ],
    };
  }

  // B. WAISTCOAT / FORMAL 3-PIECE / WEDDINGS / WALIMA
  if (
    normQuery.includes("waistcoat") ||
    normQuery.includes("waskat") ||
    normQuery.includes("waskit") ||
    normQuery.includes("3 piece") ||
    normQuery.includes("3pc") ||
    normQuery.includes("three piece") ||
    normQuery.includes("wedding") ||
    normQuery.includes("shadi") ||
    normQuery.includes("shaadi") ||
    normQuery.includes("barat") ||
    normQuery.includes("walima") ||
    normQuery.includes("mehndhi") ||
    normQuery.includes("mehndi") ||
    normQuery.includes("واسکٹ") ||
    normQuery.includes("شادی")
  ) {
    const bew03 = PRODUCTS.find((p) => p.sku === "BEW03")!;
    const message: Record<Lang, string> = {
      en: `For formal events, weddings, and Walimas, our standout formal set is the **Festive Rust Embroidered Waistcoat 3-Piece Set (BEW03)** (Rs. 3,450, was Rs. 6,900 — 50% OFF, 5.0★ rating)! 🌟\n\nWhy it's a showstopper:\n• **Complete 3-Piece Ensemble:** Includes the tailored rust textured waistcoat, milk-white kurta, and churidar pajama.\n• Embellished with bespoke gold-toned crest monogram buttons.\n• Raw-silk look exterior with 100% breathable pure cotton lining for maximum child comfort.\n\nWould you like to order this 3-Piece Waistcoat set via Cash on Delivery?`,
      roman: `Shadiyon, Walima aur formal events ke liye hamara sab se shaandar outfit **Festive Rust Embroidered Waistcoat 3-Piece Set (BEW03)** hai (Qeemat: **Rs. 3,450**, pehle Rs. 6,900 — 50% OFF, 5.0★ rating)! 🌟\n\nKhasusiyat:\n• **Mukammal 3-Piece Set:** Is mein textured rust waistcoat, milk-white kurta aur churidar pajama shamil hain.\n• Gold-toned monogram buttons aur nafees finishing.\n• Raw silk texture ke andar 100% pure breathable cotton lining hai taake bacha poora din aaram se pehn sakay.\n\nKya aap iska Cash on Delivery order abhi book karna chahte hain?`,
      ur: `شادیوں، ولیمے اور رسمی تقریبات کے لیے ہمارا سب سے شاندار جوڑا **Festive Rust Embroidered Waistcoat 3-Piece Set (BEW03)** ہے (قیمت: **3,450 روپے**، اصل قیمت 6,900 روپے — 50% رعایت، 5.0★ ریٹنگ)! 🌟\n\nخصوصیات:\n• **مکمل 3 پیس سیٹ:** اس میں کڑھائی والی رسٹ واسکٹ، مِلک وائٹ کُرتا اور چوڑی دار پاجامہ شامل ہے۔\n• گولڈ ٹونڈ مونوگرام بٹن اور بے داغ فنشنگ۔\n• را سلک کی اوپری لک کے اندر 100% نرم سوتی لائننگ تاکہ بچہ پورے دن پرسکون رہے۔\n\nکیا آپ اس کا کیش آن ڈیلیوری آرڈر ابھی بک کرنا چاہتے ہیں؟`,
    };

    return {
      found: true,
      product: bew03,
      message,
      quickChips: [
        "Order Waistcoat Set (BEW03)",
        "View Royal Cobalt Kurta",
        "View Size Chart",
        "Talk to Team",
      ],
    };
  }

  // C. PRINCE COAT
  if (
    normQuery.includes("prince coat") ||
    normQuery.includes("princecoat") ||
    normQuery.includes("prince suit") ||
    normQuery.includes("sherwani") ||
    normQuery.includes("پرنس کوٹ")
  ) {
    const bew04 = PRODUCTS.find((p) => p.sku === "BEW04")!;
    const message: Record<Lang, string> = {
      en: `Our regal formal recommendation is the **Mustard Gold Prince Coat & Kurta Set (BEW04)** (Rs. 3,850, was Rs. 7,700 — 50% OFF, 4.9★ rating)! 👑\n\nRoyal features:\n• Majestic mustard and honey-gold structured ban collar prince coat with detailed crest embroidery.\n• Includes matching formal inner kurta and straight pajama.\n• Lined with ultra-soft satin and cotton for a regal look with no stiffness.\n\nWould you like to order the Prince Coat set via Cash on Delivery?`,
      roman: `Shahi aur formal events ke liye hamari top recommendation **Mustard Gold Prince Coat & Kurta Set (BEW04)** hai (Qeemat: **Rs. 3,850**, pehle Rs. 7,700 — 50% OFF, 4.9★ rating)! 👑\n\nShahi features:\n• Structured ban collar prince coat jis par detailed crest embroidery hai.\n• Is ke sath matching kurta aur straight pajama bhi shamil hai.\n• Soft inner lining taake bacha royal dikhay bhi aur comfortable bhi rahay.\n\nKya aap is Prince Coat set ka COD order abhi book karna chahte hain?`,
      ur: `شاہی اور رسمی تقریبات کے لیے ہماری سرفہرست سفارش **Mustard Gold Prince Coat & Kurta Set (BEW04)** ہے (قیمت: **3,850 روپے**، پہلے 7,700 روپے — 50% رعایت، 4.9★ ریٹنگ)! 👑\n\nشاہی خوبیاں:\n• بین کالر پرنس کوٹ جس پر نفیس مونوگرام کریسٹ کڑھائی کی گئی ہے۔\n• ساتھ میچنگ کُرتا اور سیدھا پاجامہ شامل ہے۔\n• اندرونی نرم لائننگ تاکہ بچہ شاہانہ لگے اور ہر وقت پرسکون رہے۔\n\nکیا آپ اس پرنس کوٹ سیٹ کا کیش آن ڈیلیوری آرڈر بک کرنا چاہتے ہیں؟`,
    };

    return {
      found: true,
      product: bew04,
      message,
      quickChips: [
        "Order Prince Coat (BEW04)",
        "View Waistcoat Set",
        "View Size Chart",
        "Talk to Team",
      ],
    };
  }

  // D. CO-ORD SETS / SUMMER CASUALS
  if (
    normQuery.includes("coord") ||
    normQuery.includes("co-ord") ||
    normQuery.includes("co ord") ||
    normQuery.includes("summer set") ||
    normQuery.includes("two piece") ||
    normQuery.includes("2 piece") ||
    normQuery.includes("shorts") ||
    normQuery.includes("casual set") ||
    normQuery.includes("summer") ||
    normQuery.includes("garmi") ||
    normQuery.includes("کو آرڈ")
  ) {
    const bcsrc20 = PRODUCTS.find((p) => p.sku === "BCSRC20")!;
    const message: Record<Lang, string> = {
      en: `Our #1 customer-favorite casual suit is the **Boys Sky Blue Summer Co-ord Set (BCSRC20)** (Rs. 1,699, was Rs. 4,500 — 62% OFF, 4.9★ rating)! ☀️\n\nKey Highlights:\n• **100% Premium Combed Cotton:** Ultra-breathable interlock fabric tailored for warm Pakistani days.\n• Features custom collar tipping and elasticated drawstring shorts.\n• Pre-shrunk and colorfast through countless machine washes.\n\n💡 *Looking for earthy linen?* Our **Warm Terracotta Linen Co-ord Set (BCSRC21)** (Rs. 1,850, 53% OFF) is also extremely popular!\n\nWould you like to order this Sky Blue Co-ord Set via Cash on Delivery?`,
      roman: `Casual aur garmiyon ke liye hamara sab se best-selling suit **Boys Sky Blue Summer Co-ord Set (BCSRC20)** hai (Qeemat: **Rs. 1,699**, pehle Rs. 4,500 — 62% OFF, 4.9★ rating)! ☀️\n\nKhasusiyat:\n• **100% Combed Cotton:** Intehai hawa-daar aur naram fabric jo garmi mein bache ko thanda rakhta hai.\n• Collar tipping aur elasticated drawstring shorts.\n• Pre-shrunk fabric jo dhone ke baad chota nahi hota aur rang nahi chorta.\n\n💡 *Agar aap earthy linen chahte hain*, to hamara **Warm Terracotta Linen Set (BCSRC21)** (Rs. 1,850) bhi superhit hai!\n\nKya aap is Sky Blue Co-ord ka COD order abhi book karna chahte hain?`,
      ur: `کیژول اور گرمیوں کے لیے ہمارا سب سے زیادہ بکنے والا سیٹ **Boys Sky Blue Summer Co-ord Set (BCSRC20)** ہے (قیمت: **1,699 روپے**، پہلے 4,500 روپے — 62% رعایت، 4.9★ ریٹنگ)! ☀️\n\nنمایاں خوبیاں:\n• **100% کومبڈ کاٹن:** انتہائی ہوادار اور نرم تانے بانے جو گرمیوں میں بچے کو ٹھنڈا اور چست رکھتے ہیں۔\n• خوبصورت کالر ڈیزائن اور لچکدار ڈراسٹرنگ شارٹس۔\n• پری شرنک فیبرک جو دھلائی کے بعد سکڑتا نہیں اور نہ ہی رنگ چھوڑتا ہے۔\n\n💡 *اگر آپ ارتھی لینن چاہتے ہیں* تو ہمارا **Warm Terracotta Linen Set (BCSRC21)** (1,850 روپے) بھی بے حد مقبول ہے!\n\nکیا آپ اس کا کیش آن ڈیلیوری آرڈر ابھی بک کرنا چاہتے ہیں؟`,
    };

    return {
      found: true,
      product: bcsrc20,
      message,
      quickChips: [
        "Order Sky Blue Co-ord (BCSRC20)",
        "View Terracotta Co-ord",
        "View Size Chart",
        "Delivery Charges",
      ],
    };
  }

  // E. TODDLERS & BABY RANGE (3M to 24M)
  if (
    normQuery.includes("toddler") ||
    normQuery.includes("toddlers") ||
    normQuery.includes("baby") ||
    normQuery.includes("babies") ||
    normQuery.includes("infant") ||
    normQuery.includes("romper") ||
    normQuery.includes("onesie") ||
    normQuery.includes("chotay bachay") ||
    normQuery.includes("chotay bache") ||
    normQuery.includes("newborn") ||
    normQuery.includes("نوزائیدہ") ||
    normQuery.includes("بے بی")
  ) {
    const tdcr01 = PRODUCTS.find((p) => p.sku === "TDCR01")!;
    const message: Record<Lang, string> = {
      en: `For tender babies and toddlers (6–24 Months), our #1 recommended outfit is the **Toddler Dusty Rose Comfort Suit (TDCR01)** (Rs. 1,550, was Rs. 3,100 — 50% OFF, 5.0★ rating)! 👶\n\nTailored for infant comfort:\n• **100% GOTS Certified Organic Jersey Cotton:** Zero harsh chemicals or artificial dyes.\n• Flat-lock anti-chafing seams and expandable envelope neckline for effortless dressing.\n• Nickel-free snaps and tag-less inner neckline to protect delicate baby skin.\n\n💡 *Also check out our* **Toddler Mint Sage Play Set (TD03)** (Rs. 1,650) and **Ribbed Romper (TD02)** (Rs. 1,499)!\n\nWould you like to order this Toddler Comfort Suit via Cash on Delivery?`,
      roman: `Chotay bachon aur infants (6–24 Months) ke liye hamara sab se top-rated outfit **Toddler Dusty Rose Comfort Suit (TDCR01)** hai (Qeemat: **Rs. 1,550**, pehle Rs. 3,100 — 50% OFF, 5.0★ rating)! 👶\n\nBaby-care highlights:\n• **100% GOTS Organic Cotton:** Bilkul pure, hypoallergenic aur naram.\n• Flat-lock seams aur envelope neck taake pehnana intehai asan ho.\n• Zero-itch tag-free neck aur nickel-free buttons.\n\n💡 *Hamara* **Toddler Mint Sage Play Set (TD03)** (Rs. 1,650) aur **Ribbed Romper (TD02)** (Rs. 1,499) bhi bohot pasand kiya jata hai!\n\nKya aap iska Cash on Delivery order abhi book karna chahte hain?`,
      ur: `چھوٹے بچوں اور نوزائیدہ بیبیز (6 تا 24 ماہ) کے لیے ہمارا سب سے ٹاپ ریٹیڈ سوٹ **Toddler Dusty Rose Comfort Suit (TDCR01)** ہے (قیمت: **1,550 روپے**، اصل قیمت 3,100 روپے — 50% رعایت، 5.0★ ریٹنگ)! 👶\n\nبچوں کی دیکھ بھال کی خوبیاں:\n• **100% سرٹیفائیڈ آرگینک جرسی کاٹن:** حساس جلد کے لیے مکمل کیمیکل فری۔\n• فلیٹ لاک سلائی اور وسیع ہونے والا اینویلپ نیک تاکہ کپڑے پہنانا آسان ہو۔\n• بغیر ٹیگ کے نرم گلا اور نکل فری اسنیپ بٹن۔\n\n💡 *ہمارا* **Toddler Mint Sage Play Set (TD03)** (1,650 روپے) اور **Ribbed Romper (TD02)** (1,499 روپے) بھی کسٹمرز کا پسندیدہ ہے!\n\nکیا آپ اس کا کیش آن ڈیلیوری آرڈر بک کرنا چاہتے ہیں؟`,
    };

    return {
      found: true,
      product: tdcr01,
      message,
      quickChips: [
        "Order Dusty Rose (TDCR01)",
        "View Mint Sage Play Set",
        "View Size Chart",
        "Talk to Team",
      ],
    };
  }

  // F. ACCESSORIES (Beanies, Shawls, Socks, Bow Ties)
  if (
    normQuery.includes("accessories") ||
    normQuery.includes("accessory") ||
    normQuery.includes("beanie") ||
    normQuery.includes("cap") ||
    normQuery.includes("topi") ||
    normQuery.includes("socks") ||
    normQuery.includes("moze") ||
    normQuery.includes("shawl") ||
    normQuery.includes("bow tie") ||
    normQuery.includes("ٹوپی") ||
    normQuery.includes("شال")
  ) {
    const acc01 = PRODUCTS.find((p) => p.sku === "ACC01")!;
    const message: Record<Lang, string> = {
      en: `Our featured kids accessory is the **Kids Soft Knit Pom-Pom Beanie Cap (ACC01)** (Rs. 699, was Rs. 1,399 — 50% OFF)! 🧶\n\nHighlights:\n• Cozy stretch-knit fabric with soft pom-pom to keep little heads and ears snug.\n• Fits ages 1 to 8 years.\n\n💡 *Looking for festive wear?* Our **Handcrafted Kashmiri Embroidered Boys Shawl (ACC04)** (Rs. 1,850) pairs gorgeously with kurtas!\n\nWould you like to order this via Cash on Delivery?`,
      roman: `Accessories mein hamari sab se popular item **Kids Soft Knit Pom-Pom Beanie Cap (ACC01)** hai (Qeemat: **Rs. 699**, pehle Rs. 1,399 — 50% OFF)! 🧶\n\n• Naram stretch-knit fabric jo 1 se 8 saal ke bachon ko fit aata hai.\n\n💡 *Festive aur Eid ke liye* hamari **Handcrafted Kashmiri Boys Shawl (ACC04)** (Rs. 1,850) kurta pajama ke sath behad shaandar lagti hai!\n\nKya aap iska Cash on Delivery order abhi place karna chahte hain?`,
      ur: `ایکسیسریز میں ہماری سب سے زیادہ پسند کی جانے والی آئٹم **Kids Soft Knit Pom-Pom Beanie Cap (ACC01)** ہے (قیمت: **699 روپے**، پہلے 1,399 روپے — 50% رعایت)! 🧶\n\n• نرم اور لچکدار بنائی جو 1 تا 8 سال کے بچوں کے کانوں اور سر کو محفوظ رکھتی ہے۔\n\n💡 *تہواروں اور شادی کے لیے* ہمارا **Handcrafted Kashmiri Boys Shawl (ACC04)** (1,850 روپے) کرتہ پاجامہ کے ساتھ بے حد جچتا ہے!\n\nکیا آپ اس کا کیش آن ڈیلیوری آرڈر بک کرنا چاہتے ہیں؟`,
    };

    return {
      found: true,
      product: acc01,
      message,
      quickChips: [
        "Order Beanie Cap (ACC01)",
        "View Kashmiri Shawl",
        "Boys Eastern Wear",
        "Talk to Team",
      ],
    };
  }

  // G. CLEARANCE / SALE / BUDGET (Under Rs. 999)
  if (
    normQuery.includes("clearance") ||
    normQuery.includes("sale") ||
    normQuery.includes("discount") ||
    normQuery.includes("deals") ||
    normQuery.includes("under 1000") ||
    normQuery.includes("under 999") ||
    normQuery.includes("under 799") ||
    normQuery.includes("sasta") ||
    normQuery.includes("سیل")
  ) {
    const gcs79 = PRODUCTS.find((p) => p.sku === "GCS79")!;
    const message: Record<Lang, string> = {
      en: `Here are our hottest clearance and budget deals priced under Rs. 999! 🏷️\n\n• **Girls Pastel Floral Co-ord (GCS79):** Just **Rs. 749** (was Rs. 1,499 — 50% OFF)!\n• **Boys Graphic Safari Cotton Tee (BGT99):** Just **Rs. 899** (was Rs. 1,799 — 50% OFF)!\n\nBoth crafted from pure 100% breathable summer cotton. Would you like to order one of our clearance favorites?`,
      roman: `Yeh lijiye hamare top clearance aur bachat deals jo Rs. 999 se kam mein dastyab hain! 🏷️\n\n• **Girls Pastel Floral Co-ord (GCS79):** Sirf **Rs. 749** (pehle Rs. 1,499 — 50% OFF)!\n• **Boys Graphic Safari Cotton Tee (BGT99):** Sirf **Rs. 899** (pehle Rs. 1,799 — 50% OFF)!\n\nDono 100% pure cotton lawn se tayar kiye gaye hain. Kya aap in mein se koi order karna chahte hain?`,
      ur: `یہ لیجیے ہماری بہترین کلیئرنس اور بچت ڈیلز جو 999 روپے سے کم میں دستیاب ہیں! 🏷️\n\n• **Girls Pastel Floral Co-ord (GCS79):** صرف **749 روپے** (پہلے 1,499 روپے — 50% رعایت)!\n• **Boys Graphic Safari Cotton Tee (BGT99):** صرف **899 روپے** (پہلے 1,799 روپے — 50% رعایت)!\n\nکیا آپ ان میں سے کسی کا کیش آن ڈیلیوری آرڈر بک کرنا چاہتے ہیں؟`,
    };

    return {
      found: true,
      product: gcs79,
      message,
      quickChips: [
        "Order Floral Co-ord (GCS79)",
        "Order Safari Tee (BGT99)",
        "Boys Eastern Wear",
        "Delivery Charges",
      ],
    };
  }

  return { found: false };
}

/**
 * Returns store bestseller highlights when customer asks broad questions like
 * "what is best", "what do you recommend", "kya acha hai".
 */
function formatStoreRecommendation(lang: Lang): CatalogLookupResult {
  const bew01 = PRODUCTS.find((p) => p.sku === "BEW01")!;
  const message: Record<Lang, string> = {
    en: `Welcome to Maa Sadqay! Here are our two absolute top-rated bestsellers loved by parents across Pakistan: 🌟\n\n1. **Festive Bestseller:** **Boys Royal Cobalt Festive Kurta Pajama (BEW01)** — **Rs. 2,450** (was Rs. 4,899). Raw-silk jacquard look with 100% zero-itch lawn lining and white pajama included.\n2. **Casual Bestseller:** **Boys Sky Blue Summer Co-ord Set (BCSRC20)** — **Rs. 1,699** (was Rs. 4,500 — 62% OFF). 100% combed cotton tee and drawstring shorts.\n\nWhich of these would you like to explore for your child?`,
    roman: `Maa Sadqay par khush-amdeed! Yeh hamare pure Pakistan mein sab se zyada pasand kiye jane wale do top bestsellers hain: 🌟\n\n1. **Festive Bestseller:** **Boys Royal Cobalt Festive Kurta Pajama (BEW01)** — **Rs. 2,450** (pehle Rs. 4,899). Shahi raw-silk look, 100% naram lawn lining aur white pajama shamil.\n2. **Casual Bestseller:** **Boys Sky Blue Summer Co-ord Set (BCSRC20)** — **Rs. 1,699** (pehle Rs. 4,500 — 62% OFF). 100% combed cotton do-piece set.\n\nAap in mein se kis ko explore karna chahte hain?`,
    ur: `ماں صدقے پر خوش آمدید! یہ ہیں ہمارے پورے پاکستان میں سب سے زیادہ فروخت ہونے والے دو ٹاپ بیسٹ سیلرز: 🌟\n\n1. **تہواروں کے لیے:** **Boys Royal Cobalt Festive Kurta Pajama (BEW01)** — **2,450 روپے** (پہلے 4,899 روپے)۔ را سلک جیکارڈ لک، اندر 100% لان لائننگ اور سفید پاجامہ شامل۔\n2. **کیژول اور روزمرہ:** **Boys Sky Blue Summer Co-ord Set (BCSRC20)** — **1,699 روپے** (پہلے 4,500 روپے — 62% رعایت)۔ 100% کومبڈ کاٹن سیٹ۔\n\nآپ اپنے بچے کے لیے کس کا آرڈر بک کرنا چاہتے ہیں؟`,
  };

  return {
    found: true,
    product: bew01,
    message,
    quickChips: [
      "Order Royal Cobalt (BEW01)",
      "Order Sky Blue Co-ord (BCSRC20)",
      "Toddler Range",
      "View Size Chart",
    ],
  };
}

/**
 * Formats a rich, single product response with full specifications, fabric, sizes, and pricing.
 */
function formatProductResponse(product: Product, lang: Lang): CatalogLookupResult {
  const discountText =
    product.discountPercent > 0 ? ` (${product.discountPercent}% OFF)` : "";
  const sizeList = product.sizes.join(", ");
  const priceFormatted = `Rs. ${product.price.toLocaleString()}`;
  const origPriceFormatted = `Rs. ${product.originalPrice.toLocaleString()}`;
  const detailsList = product.details.map((d) => `• ${d}`).join("\n");

  const message: Record<Lang, string> = {
    en: `Here is what I found for **${product.name}** (SKU: ${product.sku}):\n\n• Price: **${priceFormatted}** (was ${origPriceFormatted})${discountText}\n• Rating: **★ ${product.rating}** (${product.reviewCount} customer reviews)\n• Available Sizes: **${sizeList}**\n• Status: ${product.inStock ? "✅ In Stock" : "⚠️ Out of Stock"}\n\nKey Highlights:\n${detailsList}\n\nWould you like to place a Cash on Delivery order for this now?`,
    roman: `Yeh lijiye **${product.name}** (SKU: ${product.sku}) ki details:\n\n• Qeemat: **${priceFormatted}** (pehle ${origPriceFormatted})${discountText}\n• Rating: **★ ${product.rating}** (${product.reviewCount} reviews)\n• Dastyab Sizes: **${sizeList}**\n• Status: ${product.inStock ? "✅ In Stock" : "⚠️ Out of Stock"}\n\nKhasusiyat:\n${detailsList}\n\nKya aap iska Cash on Delivery order abhi place karna chahte hain?`,
    ur: `یہ لیجیے **${product.name}** (SKU: ${product.sku}) کی تفصیلات:\n\n• قیمت: **${priceFormatted}** (پہلے ${origPriceFormatted})${discountText}\n• ریٹنگ: **★ ${product.rating}** (${product.reviewCount} کسٹمر ریویوز)\n• دستیاب سائزز: **${sizeList}**\n• اسٹیٹس: ${product.inStock ? "✅ دستیاب ہے" : "⚠️ آؤٹ آف اسٹاک"}\n\nاہم خوبیاں:\n${detailsList}\n\nکیا آپ اس کا کیش آن ڈیلیوری آرڈر ابھی بک کرنا چاہتے ہیں؟`,
  };

  return {
    found: true,
    product,
    message,
    quickChips: [
      `Order ${product.name.split(" ")[0]} (${product.sku})`,
      "View Size Chart",
      "Delivery Charges",
      "Talk to Team",
    ],
  };
}
