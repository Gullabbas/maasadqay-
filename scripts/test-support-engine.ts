import { matchIntent } from "../src/features/support/engine/match";
import { decide } from "../src/features/support/engine/decide";
import { detectLanguage } from "../src/features/support/engine/language-detect";

interface TestCase {
  query: string;
  expectedLang?: "en" | "roman" | "ur";
  expectedIntent?: string;
  expectedDecisionType?: string;
}

const TEST_CASES: TestCase[] = [
  // ==========================================
  // CATEGORY 1: DELIVERY & SHIPPING (15 cases)
  // ==========================================
  { query: "How many days for delivery?", expectedLang: "en", expectedIntent: "delivery_time", expectedDecisionType: "answer" },
  { query: "delivery kitne din mein hogi?", expectedLang: "roman", expectedIntent: "delivery_time", expectedDecisionType: "answer" },
  { query: "order kab tak pohnchega?", expectedLang: "roman", expectedIntent: "delivery_time", expectedDecisionType: "answer" },
  { query: "kab milega parcel", expectedLang: "roman", expectedIntent: "delivery_time", expectedDecisionType: "answer" },
  { query: "when can i expect my package", expectedLang: "en", expectedIntent: "delivery_time", expectedDecisionType: "answer" },
  { query: "how long does shipping take", expectedLang: "en", expectedIntent: "delivery_time", expectedDecisionType: "answer" },
  { query: "ڈیلیوری کتنے دن میں ہوگی؟", expectedLang: "ur", expectedIntent: "delivery_time", expectedDecisionType: "answer" },
  { query: "آرڈر کب پہنچے گا", expectedLang: "ur", expectedIntent: "delivery_time", expectedDecisionType: "answer" },
  { query: "what are your shipping charges?", expectedLang: "en", expectedIntent: "shipping_charges", expectedDecisionType: "answer" },
  { query: "delivery charges kitne hain?", expectedLang: "roman", expectedIntent: "shipping_charges", expectedDecisionType: "answer" },
  { query: "free shipping kab hoti hai?", expectedLang: "roman", expectedIntent: "shipping_charges", expectedDecisionType: "answer" },
  { query: "is shipping free above 10000?", expectedLang: "en", expectedIntent: "shipping_charges", expectedDecisionType: "answer" },
  { query: "do you ship to karachi and islamabad?", expectedLang: "en", expectedIntent: "cities_covered", expectedDecisionType: "answer" },
  { query: "pakistan ke konse shahron mein delivery hai?", expectedLang: "roman", expectedIntent: "cities_covered", expectedDecisionType: "answer" },
  { query: "which courier company do you use?", expectedLang: "en", expectedIntent: "cities_covered", expectedDecisionType: "answer" },

  // ==========================================
  // CATEGORY 2: ORDERS & MODIFICATIONS (12 cases)
  // ==========================================
  { query: "how do i place an order?", expectedLang: "en", expectedIntent: "how_to_order", expectedDecisionType: "answer" },
  { query: "order karne ka tareeqa kya hai", expectedLang: "roman", expectedIntent: "how_to_order", expectedDecisionType: "answer" },
  { query: "آرڈر کیسے کریں", expectedLang: "ur", expectedIntent: "how_to_order", expectedDecisionType: "answer" },
  { query: "i want to cancel my order", expectedLang: "en", expectedIntent: "cancel_order", expectedDecisionType: "answer" },
  { query: "order cancel karna hai", expectedLang: "roman", expectedIntent: "cancel_order", expectedDecisionType: "answer" },
  { query: "can i change the size in my placed order?", expectedLang: "en", expectedIntent: "modify_order", expectedDecisionType: "answer" },
  { query: "order me item add karna hai", expectedLang: "roman", expectedIntent: "modify_order", expectedDecisionType: "answer" },
  { query: "can i change my delivery address?", expectedLang: "en", expectedIntent: "change_address", expectedDecisionType: "answer" },
  { query: "address update karna hai", expectedLang: "roman", expectedIntent: "change_address", expectedDecisionType: "answer" },
  { query: "my order is delayed what happened", expectedLang: "en", expectedIntent: "delivery_delay", expectedDecisionType: "answer" },
  { query: "parcel abhi tak nahi mila der ho gayi", expectedLang: "roman", expectedIntent: "delivery_delay", expectedDecisionType: "answer" },
  { query: "آرڈر کینسل کرنا ہے", expectedLang: "ur", expectedIntent: "cancel_order", expectedDecisionType: "answer" },

  // ==========================================
  // CATEGORY 3: PAYMENTS & COD (10 cases)
  // ==========================================
  { query: "Is cash on delivery available?", expectedLang: "en", expectedIntent: "payment_cod", expectedDecisionType: "answer" },
  { query: "kya cod available hai?", expectedLang: "roman", expectedIntent: "payment_cod", expectedDecisionType: "answer" },
  { query: "paise delivery ke waqt dene hain", expectedLang: "roman", expectedIntent: "payment_cod", expectedDecisionType: "answer" },
  { query: "کیش آن ڈیلیوری دستیاب ہے؟", expectedLang: "ur", expectedIntent: "payment_cod", expectedDecisionType: "answer" },
  { query: "can I pay with credit card?", expectedLang: "en", expectedIntent: "payment_online", expectedDecisionType: "answer" },
  { query: "do you take easypaisa or jazzcash?", expectedLang: "en", expectedIntent: "payment_online", expectedDecisionType: "answer" },
  { query: "bank transfer payment ho sakti hai?", expectedLang: "roman", expectedIntent: "payment_online", expectedDecisionType: "answer" },
  { query: "advance payment karni hogi?", expectedLang: "roman", expectedIntent: "payment_online", expectedDecisionType: "answer" },
  { query: "online payment options", expectedLang: "en", expectedIntent: "payment_online", expectedDecisionType: "answer" },
  { query: "کیا آن لائن پیمنٹ ہو سکتی ہے", expectedLang: "ur", expectedIntent: "payment_online", expectedDecisionType: "answer" },

  // ==========================================
  // CATEGORY 4: RETURNS, EXCHANGES & REFUNDS (12 cases)
  // ==========================================
  { query: "what is your return and exchange policy?", expectedLang: "en", expectedIntent: "return_exchange_policy", expectedDecisionType: "answer" },
  { query: "wapsi ya exchange ho sakta hai?", expectedLang: "roman", expectedIntent: "return_exchange_policy", expectedDecisionType: "answer" },
  { query: "how many days for size exchange?", expectedLang: "en", expectedIntent: "return_exchange_policy", expectedDecisionType: "answer" },
  { query: "size exchange kitne din mein ho sakta hai?", expectedLang: "roman", expectedIntent: "return_exchange_policy", expectedDecisionType: "answer" },
  { query: "ریٹرن اور ایکسچینج پالیسی", expectedLang: "ur", expectedIntent: "return_exchange_policy", expectedDecisionType: "answer" },
  { query: "parcel damaged or wrong size mila", expectedLang: "roman", expectedIntent: "damaged_item", expectedDecisionType: "return_flow" },
  { query: "i received a damaged product", expectedLang: "en", expectedIntent: "damaged_item", expectedDecisionType: "return_flow" },
  { query: "wrong item was delivered", expectedLang: "en", expectedIntent: "damaged_item", expectedDecisionType: "answer" },
  { query: "kapra kharab nikla", expectedLang: "roman", expectedIntent: "damaged_item", expectedDecisionType: "return_flow" },
  { query: "can i get my money back refund", expectedLang: "en", expectedIntent: "refund_process", expectedDecisionType: "answer" },
  { query: "refund kitne din mein milega", expectedLang: "roman", expectedIntent: "refund_process", expectedDecisionType: "answer" },
  { query: "ریفرنڈ کیسے ملے گا", expectedLang: "ur", expectedIntent: "refund_process", expectedDecisionType: "answer" },

  // ==========================================
  // CATEGORY 5: SIZING & FIT (12 cases)
  // ==========================================
  { query: "size chart bhej dain", expectedLang: "roman", expectedIntent: "size_chart", expectedDecisionType: "answer" },
  { query: "do you have size chart for boys kurta?", expectedLang: "en", expectedIntent: "size_chart", expectedDecisionType: "answer" },
  { query: "what size for a 3 year old boy?", expectedLang: "en", expectedIntent: "size_chart", expectedDecisionType: "answer" },
  { query: "which age sizes do you have?", expectedLang: "en", expectedIntent: "size_chart", expectedDecisionType: "answer" },
  { query: "toddler sizes available", expectedLang: "en", expectedIntent: "size_chart", expectedDecisionType: "answer" },
  { query: "سائز چارٹ دکھائیں", expectedLang: "ur", expectedIntent: "size_chart", expectedDecisionType: "answer" },
  { query: "does your fabric shrink after wash?", expectedLang: "en", expectedIntent: "fabric_shrinkage", expectedDecisionType: "answer" },
  { query: "kapra dhulnay ke baad shrink to nahi hota?", expectedLang: "roman", expectedIntent: "fabric_shrinkage", expectedDecisionType: "answer" },
  { query: "wash care shrinkage instructions", expectedLang: "en", expectedIntent: "fabric_shrinkage", expectedDecisionType: "answer" },
  { query: "will it shrink when washed", expectedLang: "en", expectedIntent: "fabric_shrinkage", expectedDecisionType: "answer" },
  { query: "کیا کپڑا سکڑتا ہے", expectedLang: "ur", expectedIntent: "fabric_shrinkage", expectedDecisionType: "answer" },
  { query: "how to choose right size for healthy kid", expectedLang: "en", expectedIntent: "size_chart", expectedDecisionType: "answer" },

  // ==========================================
  // CATEGORY 6: PRODUCTS & FABRICS (12 cases)
  // ==========================================
  { query: "what fabric do you use for summer?", expectedLang: "en", expectedIntent: "fabric_quality", expectedDecisionType: "answer" },
  { query: "kapra kaisa hai cotton lawn hai?", expectedLang: "roman", expectedIntent: "fabric_quality", expectedDecisionType: "answer" },
  { query: "is raw silk lawn breathable?", expectedLang: "en", expectedIntent: "fabric_quality", expectedDecisionType: "answer" },
  { query: "کپڑے کا معیار کیسا ہے", expectedLang: "ur", expectedIntent: "fabric_quality", expectedDecisionType: "answer" },
  { query: "how should i wash these clothes?", expectedLang: "en", expectedIntent: "washing_instructions", expectedDecisionType: "answer" },
  { query: "washing instructions for eastern wear", expectedLang: "en", expectedIntent: "washing_instructions", expectedDecisionType: "answer" },
  { query: "dhone ka tareeqa kya hai", expectedLang: "roman", expectedIntent: "washing_instructions", expectedDecisionType: "answer" },
  { query: "do you have new eid collection?", expectedLang: "en", expectedIntent: "new_arrivals_collections", expectedDecisionType: "answer" },
  { query: "naye kapray aye hain eid ke?", expectedLang: "roman", expectedIntent: "new_arrivals_collections", expectedDecisionType: "answer" },
  { query: "what accessories do you sell?", expectedLang: "en", expectedIntent: "accessories_range", expectedDecisionType: "answer" },
  { query: "accessories mein kya kya hai?", expectedLang: "roman", expectedIntent: "accessories_range", expectedDecisionType: "answer" },
  { query: "caps socks mittens available", expectedLang: "en", expectedIntent: "accessories_range", expectedDecisionType: "answer" },

  // ==========================================
  // CATEGORY 7: PRICES, DISCOUNTS & CLEARANCE (10 cases)
  // ==========================================
  { query: "are there any discount coupon codes?", expectedLang: "en", expectedIntent: "discount_offers", expectedDecisionType: "answer" },
  { query: "koi discount code ya promo code hai?", expectedLang: "roman", expectedIntent: "discount_offers", expectedDecisionType: "answer" },
  { query: "sale kab lagti hai?", expectedLang: "roman", expectedIntent: "discount_offers", expectedDecisionType: "answer" },
  { query: "ڈسکاؤنٹ کوڈ موجود ہے", expectedLang: "ur", expectedIntent: "discount_offers", expectedDecisionType: "answer" },
  { query: "tell me about clearance deals by budget", expectedLang: "en", expectedIntent: "clearance_tiers", expectedDecisionType: "answer" },
  { query: "under 999 under 799 under 599 sale", expectedLang: "en", expectedIntent: "clearance_tiers", expectedDecisionType: "answer" },
  { query: "clearance sale mein kya hai", expectedLang: "roman", expectedIntent: "clearance_tiers", expectedDecisionType: "answer" },
  { query: "do you offer wholesale or bulk prices?", expectedLang: "en", expectedIntent: "bulk_wholesale", expectedDecisionType: "answer" },
  { query: "bulk order ya wholesale rate mil sakta hai?", expectedLang: "roman", expectedIntent: "bulk_wholesale", expectedDecisionType: "answer" },
  { query: "ہول سیل آرڈر مل سکتا ہے", expectedLang: "ur", expectedIntent: "bulk_wholesale", expectedDecisionType: "answer" },

  // ==========================================
  // CATEGORY 8: STORE & CONTACT (12 cases)
  // ==========================================
  { query: "where is your physical store?", expectedLang: "en", expectedIntent: "store_location", expectedDecisionType: "answer" },
  { query: "dukan kahan hai lahore mein?", expectedLang: "roman", expectedIntent: "store_location", expectedDecisionType: "answer" },
  { query: "دکان کہاں واقع ہے؟", expectedLang: "ur", expectedIntent: "store_location", expectedDecisionType: "answer" },
  { query: "karim block market shop address", expectedLang: "en", expectedIntent: "store_location", expectedDecisionType: "answer" },
  { query: "tariq plaza karim block market lahore", expectedLang: "en", expectedIntent: "store_location", expectedDecisionType: "answer" },
  { query: "what are your store opening timings?", expectedLang: "en", expectedIntent: "store_timings", expectedDecisionType: "answer" },
  { query: "shop kis waqt khulti hai timing kya hai", expectedLang: "roman", expectedIntent: "store_timings", expectedDecisionType: "answer" },
  { query: "what is your whatsapp helpline number?", expectedLang: "en", expectedIntent: "contact_helpline", expectedDecisionType: "answer" },
  { query: "rabta karne ke liye phone number kya hai?", expectedLang: "roman", expectedIntent: "contact_helpline", expectedDecisionType: "answer" },
  { query: "03154245424 whatsapp number", expectedLang: "en", expectedIntent: "contact_helpline", expectedDecisionType: "answer" },
  { query: "what is your email address?", expectedLang: "en", expectedIntent: "contact_helpline", expectedDecisionType: "answer" },
  { query: "واٹس ایپ نمبر کیا ہے", expectedLang: "ur", expectedIntent: "contact_helpline", expectedDecisionType: "answer" },

  // ==========================================
  // CATEGORY 9: ACCOUNT & WEBSITE (8 cases)
  // ==========================================
  { query: "how do i create an account?", expectedLang: "en", expectedIntent: "account_login", expectedDecisionType: "answer" },
  { query: "website par account banana zaroori hai?", expectedLang: "roman", expectedIntent: "account_login", expectedDecisionType: "answer" },
  { query: "can i order without making an account as guest?", expectedLang: "en", expectedIntent: "account_login", expectedDecisionType: "answer" },
  { query: "guest checkout available", expectedLang: "en", expectedIntent: "account_login", expectedDecisionType: "answer" },
  { query: "my cart is not working website issue", expectedLang: "en", expectedIntent: "website_issues", expectedDecisionType: "answer" },
  { query: "website error aa raha hai", expectedLang: "roman", expectedIntent: "website_issues", expectedDecisionType: "answer" },
  { query: "checkout button click nahi ho raha", expectedLang: "roman", expectedIntent: "website_issues", expectedDecisionType: "answer" },
  { query: "ویب سائٹ میں مسئلہ آ رہا ہے", expectedLang: "ur", expectedIntent: "website_issues", expectedDecisionType: "answer" },

  // ==========================================
  // CATEGORY 10: COURTESY, GREETINGS & BOT IDENTITY (10 cases)
  // ==========================================
  { query: "Assalam o Alaikum", expectedIntent: "greeting", expectedDecisionType: "answer" },
  { query: "Salam", expectedIntent: "greeting", expectedDecisionType: "answer" },
  { query: "hello there", expectedIntent: "greeting", expectedDecisionType: "answer" },
  { query: "hi good morning", expectedIntent: "greeting", expectedDecisionType: "answer" },
  { query: "thank you so much", expectedIntent: "thanks_farewell", expectedDecisionType: "answer" },
  { query: "shukriya bohot", expectedIntent: "thanks_farewell", expectedDecisionType: "answer" },
  { query: "allah hafiz", expectedIntent: "thanks_farewell", expectedDecisionType: "answer" },
  { query: "are you a real person or bot?", expectedIntent: "bot_identity", expectedDecisionType: "answer" },
  { query: "kya aap bot hain ya insan?", expectedIntent: "bot_identity", expectedDecisionType: "answer" },
  { query: "کیا آپ بوٹ ہیں", expectedIntent: "bot_identity", expectedDecisionType: "answer" },

  // ==========================================
  // CATEGORY 11: HUMAN HANDOFF & ESCALATION (10 cases)
  // ==========================================
  { query: "I want to speak with a human agent", expectedDecisionType: "handoff" },
  { query: "kisi bande se baat karni hai", expectedDecisionType: "handoff" },
  { query: "please call me or connect to representative", expectedDecisionType: "handoff" },
  { query: "mujhe team se baat karni hai", expectedDecisionType: "handoff" },
  { query: "connect me to a person", expectedDecisionType: "handoff" },
  { query: "نمائندے سے بات کروائیں", expectedDecisionType: "handoff" },
  { query: "worst service ever, complete scam, refund me my money!", expectedDecisionType: "handoff" },
  { query: "ye fraud hai mera parcel abhi tak nahi aya bakwas", expectedDecisionType: "handoff" },
  { query: "consumer court mein shikayat karunga", expectedDecisionType: "handoff" },
  { query: "fake website cheat fraud", expectedDecisionType: "handoff" },

  // ==========================================
  // ORDER LOOKUPS (6 cases)
  // ==========================================
  { query: "Where is my order MS-241128-4821?", expectedDecisionType: "order_lookup" },
  { query: "track order MS-230910-1092 please", expectedDecisionType: "order_lookup" },
  { query: "MS-240101-9981 status", expectedDecisionType: "order_lookup" },
  { query: "track consignment MS26112801", expectedDecisionType: "order_lookup" },
  { query: "order tracking MS-240512-1144", expectedDecisionType: "order_lookup" },
  { query: "parcel number MS-241129-3321 kahan pohncha", expectedDecisionType: "order_lookup" },

  // ==========================================
  // PRODUCT CATALOG & RECOMMENDATION LOOKUPS
  // ==========================================
  { query: "BCSRC20 ka price kya hai?", expectedDecisionType: "catalog_lookup" },
  { query: "BCSRC21 linen co-ord set sizes", expectedDecisionType: "catalog_lookup" },
  { query: "tell me about toddler dusty rose suit", expectedDecisionType: "catalog_lookup" },
  { query: "TD02 ribbed organic suit details", expectedDecisionType: "catalog_lookup" },
  { query: "ACC01 beanie cap and mittens price", expectedDecisionType: "catalog_lookup" },
  { query: "TDCR01 price and fabric", expectedDecisionType: "catalog_lookup" },
  { query: "can you tell me best kurta", expectedDecisionType: "catalog_lookup" },
  { query: "which kurta is best for boys", expectedDecisionType: "catalog_lookup" },
  { query: "konsa kurta sab se acha hai", expectedDecisionType: "catalog_lookup" },
  { query: "best toddler suit", expectedDecisionType: "catalog_lookup" },
  { query: "recommend a summer co-ord set", expectedDecisionType: "catalog_lookup" },
  { query: "waistcoat for wedding", expectedDecisionType: "catalog_lookup" },
  { query: "prince coat price", expectedDecisionType: "catalog_lookup" },
  { query: "BEW01 details", expectedDecisionType: "catalog_lookup" },
  { query: "BEW02 price", expectedDecisionType: "catalog_lookup" },
  { query: "what do you recommend for baby", expectedDecisionType: "catalog_lookup" },

  // ==========================================
  // BUY INTENT FLOWS (5 cases)
  // ==========================================
  { query: "I want to place an order now", expectedDecisionType: "buy_flow" },
  { query: "mujhe ye suit order karna hai", expectedDecisionType: "buy_flow" },
  { query: "how can i checkout my bag", expectedDecisionType: "buy_flow" },
  { query: "place order via cash on delivery", expectedDecisionType: "buy_flow" },
  { query: "order book karein mera", expectedDecisionType: "buy_flow" },

  // ==========================================
  // ORDER TRACKING & UNDELIVERED INQUIRIES
  // ==========================================
  { query: "okay my order is not delivered tell me where it is", expectedDecisionType: "order_lookup" },
  { query: "where is my order", expectedDecisionType: "order_lookup" },
  { query: "order nahi mila abhi tak", expectedDecisionType: "order_lookup" },
  { query: "Muja parcel receive ni huva", expectedDecisionType: "order_lookup", expectedLang: "roman" },
  { query: "parcel abhi tak receive nahi hua", expectedDecisionType: "order_lookup", expectedLang: "roman" },
  { query: "cancel my order", expectedDecisionType: "answer" },
  { query: "cancel order MS-261128-4821", expectedDecisionType: "order_lookup" },

  // ==========================================
  // RETURN & EXCHANGE RETENTION & FLOWS (INCLUDING WHATSAPP & TOO SMALL)
  // ==========================================
  { query: "i want to return this dress", expectedDecisionType: "return_flow" },
  { query: "wapsi karni hai suit ki", expectedDecisionType: "return_flow" },
  { query: "too small", expectedDecisionType: "return_flow" },
  { query: "too big", expectedDecisionType: "return_flow" },
  { query: "tight hai", expectedDecisionType: "return_flow" },
  { query: "Muja size ma issue he.", expectedDecisionType: "return_flow", expectedLang: "roman" },
  { query: "size chota hai fitting issue", expectedDecisionType: "return_flow" },
  { query: "size does not fit", expectedDecisionType: "return_flow" },
  { query: "color or design preference", expectedDecisionType: "return_flow" },
  { query: "color pasand nahi different shade", expectedDecisionType: "return_flow" },
  { query: "damaged product defective mila", expectedDecisionType: "return_flow" },
  { query: "proceed with return", expectedDecisionType: "return_flow" },
  { query: "Return Query: Name: Fatima, Order: MS-261128-4821, Phone: 0315-4245424, Reason: Defective", expectedDecisionType: "return_flow" },

  // ==========================================
  // PAKISTANI WHATSAPP CATALOG INQUIRIES
  // ==========================================
  { query: "Kurta shalwar ma kn kn sa size or colours hen", expectedDecisionType: "catalog_lookup", expectedLang: "roman" },
];

async function runTests() {
  console.log("================================================================");
  console.log(`  Maa Sadqay Support Bot Engine Automated Tests (${TEST_CASES.length} Cases)`);
  console.log("================================================================");

  let passed = 0;
  let total = TEST_CASES.length;

  for (let i = 0; i < TEST_CASES.length; i++) {
    const tc = TEST_CASES[i];
    const detectedLang = detectLanguage(tc.query);
    const match = matchIntent(tc.query);
    const decision = decide(tc.query, { lowConfidenceStreak: 0, lang: detectedLang }, match);

    let testPassed = true;
    const failures: string[] = [];

    if (tc.expectedLang && detectedLang !== tc.expectedLang) {
      testPassed = false;
      failures.push(`Lang expected ${tc.expectedLang}, got ${detectedLang}`);
    }

    if (tc.expectedDecisionType && decision.type !== tc.expectedDecisionType) {
      testPassed = false;
      failures.push(`Decision expected ${tc.expectedDecisionType}, got ${decision.type}`);
    }

    if (tc.expectedIntent) {
      const actualIntent = decision.type === "answer" ? decision.entryId : match.best?.[0];
      if (actualIntent !== tc.expectedIntent) {
        testPassed = false;
        failures.push(`Intent expected ${tc.expectedIntent}, got ${actualIntent} (conf: ${match.best?.[1]?.toFixed(2)})`);
      }
    }

    if (testPassed) {
      passed++;
      console.log(`✅ [${i + 1}/${total}] "${tc.query}" -> ${decision.type} (${detectedLang})`);
    } else {
      console.log(`❌ [${i + 1}/${total}] "${tc.query}"`);
      console.log(`   Failures: ${failures.join(" | ")}`);
    }
  }

  const accuracy = ((passed / total) * 100).toFixed(1);
  console.log("================================================================");
  console.log(`Results: ${passed}/${total} passed (${accuracy}%)`);
  console.log("================================================================");

  if (passed < total * 0.9) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error("Test execution error:", err);
  process.exit(1);
});
