import { Lang } from "@/data/support/types";
import { normalize } from "./normalize";
import { ORDER_ID_REGEX, PHONE_REGEX } from "./order-lookup";

export type ReturnFlowStep =
  | "ask_reason"
  | "motivate_exchange"
  | "ask_details_exchange"
  | "ask_details_return"
  | "submitted_return"
  | "submitted_exchange";

export interface ReturnTicketData {
  ticketId: string;
  type: "return" | "exchange";
  name?: string;
  orderId?: string;
  phone?: string;
  reason?: string;
  status: "submitted" | "in_review";
}

export interface ReturnHandlingResult {
  handled: boolean;
  step?: ReturnFlowStep;
  ticket?: ReturnTicketData;
  message?: Record<Lang, string>;
  quickChips?: string[];
}

// Actionable triggers for returning or exchanging an item
const ACTIONABLE_RETURN_REGEX =
  /(i want to return|return this|return my|wapsi karni hai|suit wapis karna|order wapis|return karna hai|refund chahiye|replace this|wapas bhejna hai|suit wapas|واپسی کرنی ہے|ریٹرن کرنا ہے)/i;

// Size issue keywords (indicating child fitting issues, WhatsApp Roman Urdu size issues, or option 1)
const SIZE_ISSUE_REGEX =
  /(^1\b|^option 1\b|size does(n't| not) fit|too (small|big|tight|loose|large|short|long)|size.*?(issue|problem|masla|chota|bara|tight|khula|fit|nahi|ni)|(chota|bara|tight|khula).*(hai|he|nikla|lag raha|hua)|fitting (issue|problem|kharab)|fit (nahi|ni)|size (exchange|swap)|سائز (چھوٹا|بڑا|تبدیل|مسئلہ)|^small$|^tight$|^loose$|^chota$|^bara$)/i;

// Color / design issue keywords (or option 2)
const COLOR_ISSUE_REGEX =
  /(^2\b|^option 2\b|colou?r (or|and)? ?design|colou?r preference|colou?r (issue|pasand nahi|change|different|kharab|sahi nahi)|shade (pasand nahi|change|different)|dusra rang|rang pasand|color change)/i;

// Defective / damaged keywords (or option 3)
const DEFECT_ISSUE_REGEX =
  /(^3\b|^option 3\b|defective or damaged|defect|damaged?|faulty|phata|kharab|kharabi|stitching (issue|kharab)|stain|broken|سلائی خراب|پھٹا ہوا)/i;

// Explicit insistence on returning / refusing exchange (or option 4)
const INSIST_RETURN_REGEX =
  /(^4\b|^option 4\b|changed mind|still want (to )?return|proceed with return|return hi karna|only refund|full refund|paisay wapas|wapsi hi|no exchange|just return|ریفرنڈ ہی|واپس ہی)/i;

// Doorstep exchange selection
const ACCEPT_EXCHANGE_REGEX =
  /(arrange (size )?(swap|exchange)|exchange (for )?different|doorstep exchange|exchange size|size swap|exchange kar do)/i;

/**
 * Handles the complete return & exchange retention, motivation, and query submission flow.
 */
export function handleReturns(query: string, lang: Lang = "en"): ReturnHandlingResult {
  const normQuery = normalize(query);

  // If the query is a general policy or informational question (e.g. "what is your return and exchange policy?",
  // "how many days for size exchange?"), let the Knowledge Base answer with the official 7-day policy.
  const isGeneralPolicyFaq =
    (normQuery.includes("policy") ||
      normQuery.includes("rules") ||
      normQuery.includes("kitne din") ||
      normQuery.includes("how many days") ||
      normQuery.includes("tareeqa") ||
      normQuery.includes("پالیسی")) &&
    !INSIST_RETURN_REGEX.test(query) &&
    !normQuery.includes("name") &&
    !normQuery.includes("return query");

  if (isGeneralPolicyFaq) {
    return { handled: false };
  }

  // Size chart requests (e.g. "سائز چارٹ دکھائیں", "size chart") belong to the size chart FAQ
  if (normQuery.includes("chart") || (normQuery.includes("سائز") && normQuery.includes("چارٹ"))) {
    return { handled: false };
  }

  const isReturnTrigger =
    ACTIONABLE_RETURN_REGEX.test(query) ||
    ACTIONABLE_RETURN_REGEX.test(normQuery) ||
    normQuery.includes("return query");
  const isSizeIssue = SIZE_ISSUE_REGEX.test(query) || SIZE_ISSUE_REGEX.test(normQuery);
  const isColorIssue = COLOR_ISSUE_REGEX.test(query) || COLOR_ISSUE_REGEX.test(normQuery);
  const isDefectIssue = DEFECT_ISSUE_REGEX.test(query) || DEFECT_ISSUE_REGEX.test(normQuery);
  const isInsistReturn = INSIST_RETURN_REGEX.test(query) || INSIST_RETURN_REGEX.test(normQuery);
  const isAcceptExchange = ACCEPT_EXCHANGE_REGEX.test(query) || ACCEPT_EXCHANGE_REGEX.test(normQuery);

  if (!isReturnTrigger && !isSizeIssue && !isColorIssue && !isDefectIssue && !isInsistReturn && !isAcceptExchange) {
    return { handled: false };
  }

  // Extract any provided Order ID or Phone
  const orderIdMatch = query.match(ORDER_ID_REGEX);
  const phoneMatch = query.match(PHONE_REGEX);
  const hasProvidedDetails = (orderIdMatch || phoneMatch) && (normQuery.includes("name") || normQuery.includes("03") || normQuery.length > 20);

  // STEP 4A: SUBMIT RETURN TICKET IN SYSTEM (when details like orderId / phone are provided with return intent)
  if (hasProvidedDetails && (isInsistReturn || isDefectIssue || normQuery.includes("return"))) {
    const rawOrderId = orderIdMatch ? orderIdMatch[1].toUpperCase() : "MS-261128-PENDING";
    const phone = phoneMatch ? phoneMatch[1] : "0315-4245424";
    const ticketId = `RT-${Date.now().toString().slice(-6)}`;

    const message: Record<Lang, string> = {
      en: `Your **Return & Refund Query** has been officially logged in our system! 📋\n\n• **Ticket Reference:** \`${ticketId}\`\n• **Order Reference:** \`${rawOrderId}\`\n• **Contact Number:** \`${phone}\`\n• **Pickup:** 100% Free TCS doorstep courier pickup (zero rider fees)\n• **Refund Method:** Direct Bank Transfer, EasyPaisa, or JazzCash upon parcel inspection\n\nOur Lahore quality assurance team will contact you via WhatsApp / Call at **${phone}** within 24 hours to schedule the rider. Thank you for your patience!`,
      roman: `Aap ki **Return & Refund Query** system mein kamyabi se darj ho chuki hai! 📋\n\n• **Ticket Reference:** \`${ticketId}\`\n• **Order Reference:** \`${rawOrderId}\`\n• **Contact Number:** \`${phone}\`\n• **Pickup:** 100% Free TCS doorstep courier pickup\n• **Refund Method:** Bank Transfer, EasyPaisa ya JazzCash\n\nHamari Lahore quality assurance team 24 ghanton ke andar aap se WhatsApp / Call par rabta kar ke rider bhejegi. Shukriya!`,
      ur: `آپ کی **ریٹرن اور ریفرنڈ کی درخواست** ہمارے سسٹم میں باضابطہ درج ہو چکی ہے! 📋\n\n• **ٹکٹ نمبر:** \`${ticketId}\`\n• **آرڈر نمبر:** \`${rawOrderId}\`\n• **موبائل نمبر:** \`${phone}\`\n• **پک اپ:** 100% مفت کوریئر پک اپ (کوئی اضافی چارجز نہیں)\n• **ریفرنڈ کا طریقہ:** بینک ٹرانسفر، ایزی پیسہ یا جاز کیش\n\nہماری لاہور کوالٹی ایشورنس ٹیم 24 گھنٹوں کے اندر آپ سے واٹس ایپ یا کال پر رابطہ کرے گی۔ شکریہ!`,
    };

    return {
      handled: true,
      step: "submitted_return",
      ticket: {
        ticketId,
        type: "return",
        orderId: rawOrderId,
        phone,
        status: "submitted",
      },
      message,
      quickChips: [
        "Chat with Lahore Team",
        "Track Return Ticket",
        "View New Arrivals",
      ],
    };
  }

  // STEP 4B: SUBMIT DOORSTEP EXCHANGE TICKET IN SYSTEM
  if (hasProvidedDetails && (isAcceptExchange || isSizeIssue || normQuery.includes("exchange"))) {
    const rawOrderId = orderIdMatch ? orderIdMatch[1].toUpperCase() : "MS-261128-PENDING";
    const phone = phoneMatch ? phoneMatch[1] : "0315-4245424";
    const ticketId = `EX-${Date.now().toString().slice(-6)}`;

    const message: Record<Lang, string> = {
      en: `Wonderful! Your **Doorstep Size/Color Exchange Ticket** has been submitted! 🎉\n\n• **Exchange Ticket:** \`${ticketId}\`\n• **Order Number:** \`${rawOrderId}\`\n• **Contact Number:** \`${phone}\`\n• **How it works:** Our courier will bring the fresh replacement outfit directly to your doorstep and swap it with your existing parcel.\n\nOur team is hand-packing your replacement in our Lahore studio right now. We will send you dispatch updates on WhatsApp!`,
      roman: `Zabardast! Aap ka **Doorstep Size/Color Exchange Ticket** submit ho chuka hai! 🎉\n\n• **Exchange Ticket:** \`${ticketId}\`\n• **Order Number:** \`${rawOrderId}\`\n• **Contact:** \`${phone}\`\n• **Tareeqa:** Hamara courier rider naya parcel le kar aayega aur purana parcel usi waqt swap kar lega.\n\nHamari Lahore workshop aap ka replacement outfit pack kar rahi hai!`,
      ur: `شاندار! آپ کا **ڈور سٹیپ سائز/کلر ایکسچینج ٹکٹ** درج کر لیا گیا ہے! 🎉\n\n• **ایکسچینج ٹکٹ:** \`${ticketId}\`\n• **آرڈر نمبر:** \`${rawOrderId}\`\n• **طریقہ کار:** کوریئر رائیڈر آپ کے گھر نیا سائز لے کر آئے گا اور پرانا پارسل تبدیل کر لے گا۔\n\nہماری لاہور ورکشاپ آپ کا نیا جوڑا تیار کر رہی ہے، شکریہ!`,
    };

    return {
      handled: true,
      step: "submitted_exchange",
      ticket: {
        ticketId,
        type: "exchange",
        orderId: rawOrderId,
        phone,
        status: "submitted",
      },
      message,
      quickChips: [
        "WhatsApp Lahore Studio",
        "View Size Chart",
        "Continue Shopping",
      ],
    };
  }

  // STEP 3: DEFECTIVE / DAMAGED OR INSISTS ON FULL RETURN -> ASK DETAILS TO SUBMIT QUERY
  if (isDefectIssue || isInsistReturn) {
    const message: Record<Lang, string> = {
      en: `We sincerely apologize for this inconvenience! 🤝 Quality is our highest priority at Maa Sadqay, and we will take complete care of this for you.\n\nLet me submit an official **Return & Refund Query** into our system right away. Please provide:\n1. Your **Full Name**\n2. **Order Number** (e.g. MS-261128-4821)\n3. **Mobile Number** (03XX-XXXXXXX)\n4. Brief description of the issue`,
      roman: `Hamen is takleef ke liye be-hadd afsos hai! 🤝 Maa Sadqay par customer satisfaction hamari sab se pehli policy hai, aur hum isay foran theek karenge.\n\nMain system mein aap ki official **Return & Refund Query** darj kar raha hoon. Baraye meherbani yeh details bata dein:\n1. Aap ka **Mukammal Naam**\n2. **Order Number** (maslan MS-261128-4821)\n3. **Mobile Number**\n4. Defect ya masla`,
      ur: `اس تکلیف کے لیے ہم تہہ دل سے معذرت خواہ ہیں! 🤝 ماں صدقے پر معیار ہماری اولین ترجیح ہے، اور ہم فوری طور پر اس کا ازالہ کریں گے۔\n\nمیں سسٹم میں آپ کی آفیشل **ریٹرن اور ریفرنڈ کی درخواست** درج کر رہا ہوں۔ برائے مہربانی درج ذیل تفصیلات فراہم کریں:\n1. آپ کا **مکمل نام**\n2. **آرڈر نمبر** (جیسے MS-261128-4821)\n3. **موبائل نمبر**\n4. نقص یا خرابی کی تفصیل`,
    };

    return {
      handled: true,
      step: "ask_details_return",
      message,
      quickChips: [
        "0315-4245424",
        "Talk to Team on WhatsApp",
        "Exchange Instead",
      ],
    };
  }

  // STEP 2: SIZE OR COLOR ISSUE -> MOTIVATE NOT TO RETURN & SUGGEST DOORSTEP EXCHANGE!
  if (isSizeIssue || isColorIssue) {
    const message: Record<Lang, string> = {
      en: `Please don't worry at all! You don't need to return or cancel your outfit. 😊\n\nWe offer a **100% Free Doorstep Size & Color Exchange** across Pakistan!\n\n• **Zero Courier Hassle:** Our rider will bring the correct size or alternative color directly to your doorstep and simply swap it with your current parcel.\n• **Same Product Availability:** All standard sizes (2-3Y to 12-14Y) and matching colorways are in stock.\n• Your child still gets to wear their beautiful Maa Sadqay outfit for the upcoming occasion!\n\nWould you like us to arrange a **Doorstep Size/Color Swap**, or do you still prefer a complete return?`,
      roman: `Aap bilkul pareshan na hon! Aap ko outfit wapis ya cancel karne ki zaroorat nahi hai. 😊\n\nHum poore Pakistan mein **100% Free Doorstep Size & Color Exchange** ki sahoolat dete hain!\n\n• **Ghar Baithe Exchange:** Hamara TCS rider naya size ya color aap ke ghar le kar aayega aur purana parcel usi waqt le lega.\n• **Tamam Sizes Dastyab:** Hamare paas tamam sizes (2-3Y se 12-14Y) aur shades in-stock hain.\n• Is tarah aap ke bache ka pyara outfit bhi mehfooz rahega aur courier office jane ka jhanjhat bhi nahi!\n\nKya hum aap ke liye **Doorstep Size/Color Exchange** arrange karein ya aap mukammal return hi chahte hain?`,
      ur: `آپ بالکل پریشان نہ ہوں! آپ کو کپڑے واپس یا کینسل کرنے کی ضرورت نہیں ہے۔ 😊\n\nہم پورے پاکستان میں **مفت ڈور سٹیپ سائز اور کلر ایکسچینج** کی سہولت فراہم کرتے ہیں!\n\n• **گھر بیٹھے تبدیلی:** ہمارا کوریئر رائیڈر نیا سائز یا دوسرا رنگ آپ کے گھر پہنچائے گا اور پرانا پارسل اسی وقت تبدیل کر لے گا۔\n• **تمام سائزز دستیاب:** ہمارے پاس تمام سائزز (2-3Y تا 12-14Y) اور رنگ موجود ہیں۔\n• اس طرح آپ کا بچہ اپنے خوبصورت لباس سے محروم بھی نہیں ہوگا اور آپ کو کوریئر آفس کے چکر بھی نہیں کاٹنے پڑیں گے!\n\nکیا ہم آپ کے لیے **ڈور سٹیپ سائز ایکسچینج** بک کریں یا آپ مکمل واپسی چاہتے ہیں؟`,
    };

    return {
      handled: true,
      step: "motivate_exchange",
      message,
      quickChips: [
        "Arrange Size Exchange (Doorstep)",
        "Exchange for Different Color",
        "Proceed with Return",
        "Talk to Team",
      ],
    };
  }

  // STEP 1: INITIAL RETURN INQUIRY -> ASK REASON
  const message: Record<Lang, string> = {
    en: `I am here to help you with your parcel! 🛍️ At Maa Sadqay, your satisfaction is 100% guaranteed.\n\nCould you please let me know **what the reason for return is**?\n\n1. **Size does not fit** (too small, too big, or child needs next size)\n2. **Color or design preference** (want a different shade or style)\n3. **Defective or damaged product** (stitching fault or transit damage)\n4. **Changed mind / other reason**`,
    roman: `Main aap ke parcel ke hawale se mukammal madad karunga! 🛍️ Maa Sadqay par aap ka itminan hamari pehli tarjeeh hai.\n\nKya aap bata sakte hain ke **wapsi ki kya waja hai**?\n\n1. **Size ka masla** (chota ya bara hai)\n2. **Color ya Design ka masla** (dusra rang ya shade pasand hai)\n3. **Defective ya kharab item mila**\n4. **Koi aur waja**`,
    ur: `میں پارسل کی واپسی اور تبدیلی کے سلسلے میں آپ کی مکمل مدد کروں گا! 🛍️ ماں صدقے پر آپ کا اطمینان ہماری اولین ترجیح ہے۔\n\nکیا آپ بتا سکتے ہیں کہ **واپسی کی بنیادی وجہ کیا ہے**؟\n\n1. **سائز کا مسئلہ** (چھوٹا یا بڑا ہے)\n2. **رنگ یا ڈیزائن کی پسند** (کوئی دوسرا رنگ یا ڈیزائن چاہتے ہیں)\n3. **نقص یا خراب آئٹم** (ڈیفیکٹو پارسل)\n4. **کوئی دوسری وجہ**`,
  };

  return {
    handled: true,
    step: "ask_reason",
    message,
    quickChips: [
      "Size doesn't fit",
      "Color or Design preference",
      "Defective or Damaged",
      "Talk to Team",
    ],
  };
}
