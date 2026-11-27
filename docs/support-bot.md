# Maa Sadqay Smart Customer Support System

> **Architecture:** Hybrid Local-First Multilingual AI Support Engine  
> **Brand:** Maa Sadqay (ماں صدقے) — Lahore, Pakistan  
> **Zero Paid API Cost:** 100% free operation, zero tokens or paid third-party dependencies required.  
> **Languages Covered:** English, Roman Urdu (`"delivery kab tak hogi"`, `"size chart bhej dain"`), and Urdu script (`"ڈیلیوری کتنے دن میں ہوگی"`).

---

## 1. System Architecture

```mermaid
flowchart TD
    Customer["Customer on Storefront"] --> Launcher["Unified Launcher (Bottom-Right)"]
    Launcher --> ModeSwitcher{"Select Mode"}
    
    ModeSwitcher -->|"Place an Order"| OrderFlow["Existing AI Order-Taker Flow (Preserved & 100% Intact)"]
    ModeSwitcher -->|"Help & Support"| SupportFlow["Sadqay Support Engine"]
    
    OrderFlow -->|"Needs Support?"| SupportFlow
    SupportFlow -->|"Wants to Buy?"| OrderFlow
    
    SupportFlow --> Normalizer["Multilingual Normalizer (Urdu Diacritics + Roman Urdu Expansion)"]
    Normalizer --> FastRouter{"Special Intent Detection"}
    
    FastRouter -->|"Human Agent Requested / Frustration"| Handoff["Human Handoff Bridge"]
    FastRouter -->|"Order Tracking (MS-YYMMDD-XXXX)"| Tracker["Live Courier Milestones (TCS/Trax)"]
    FastRouter -->|"Apparel SKU / Product Query"| Catalog["Live Catalog Resolver"]
    FastRouter -->|"General Inquiry"| KBMatcher["Weighted Token + Phrase Overlap Matcher"]
    
    KBMatcher --> Score{"Confidence Score"}
    Score -->|">= 0.60"| Answer["Instant Verified Answer + Contextual Chips"]
    Score -->|"0.40 - 0.59"| Clarify["Clarifying Options Prompt"]
    Score -->|"< 0.40 twice"| Handoff
    
    Handoff --> Hours{"Within 10 AM - 10 PM PKT?"}
    Hours -->|"Yes"| Telegram["Telegram Bot Bridge (Direct to Team Phone)"]
    Hours -->|"No"| NightNotice["Offline Notice + Morning Priority Callback"]
    Handoff --> WhatsApp["One-Tap WhatsApp Summary (0315-4245424)"]
    Handoff --> Callback["Pakistani Phone Callback Ticket"]
```

---

## 2. Knowledge Base & Policy Ground Truth

All answers are grounded in real, authentic store policies:
- **Delivery & Shipping:** Flat Rs. 250 nationwide; **Free Shipping** on orders over Rs. 10,000; delivery takes 3–5 working days (Lahore 2–3 days) via TCS & Trax couriers.
- **Physical Store & Contact:** First Floor, Tariq Plaza, Karim Block Market, Allama Iqbal Town, Lahore. Open daily 12:00 PM – 10:00 PM. Helpline: `0315-4245424`, Email: `maasadqay11@gmail.com`.
- **Payment:** Cash on Delivery (COD) across Pakistan. Direct Bank Transfer & JazzCash available via WhatsApp assistance.
- **Size Exchange & Returns:** 7-Day Size Exchange on unworn garments with tags attached. (Clearance deals under Rs. 599 are final sale). Damaged or wrong items receive free door-to-door replacement.
- **Sizing Categories:** Toddler Range (6-24 Months), Boys Eastern & Western (2-14 Years), Girls Festive & Casuals (2-14 Years), Accessories (caps, socks, shawls, mittens, suspenders).

---

## 3. Human Handoff Bridge (Telegram + WhatsApp)

When a customer asks for a real person (`"kisi bande se baat karni hai"`, `"talk to a representative"`), exhibits frustration, or asks an unknown question twice in a row:
1. **Telegram Bridge (Zero Cost):**
   - Posts a clean summary to the private support team group: customer name, phone, page URL, and the last 10 messages.
   - Any team member simply taps **Reply** on their phone in Telegram.
   - The customer sees the reply directly inside the website chat with the team member's first name: e.g. `"Fatima from our team has joined the chat"`.
2. **WhatsApp Fallback:**
   - One-tap button automatically formats and opens a WhatsApp chat to `923154245424` with the conversation reference and inquiry pre-filled.
3. **Night-time Callback Tickets:**
   - Outside operating hours (10:00 AM – 10:00 PM PKT), the system informs the customer and creates a callback ticket for the morning team.

---

## 4. Admin Command Center (`/admin/support`)

The admin portal is password-protected via `SUPPORT_ADMIN_PASSWORD` (default: `maasadqay2026`) and provides:
1. **Unanswered Questions Training Inbox:**
   - Lists every customer message that triggered low confidence or handoff.
   - Grouped and sorted by frequency.
   - **1-Click "Create FAQ Answer":** Instantly promotes the customer's exact phrasing into the knowledge base.
2. **Knowledge Base Editor & Matcher Simulator:**
   - Test any sentence to inspect real-time intent match and confidence scores.
   - Edit answers in English, Roman Urdu, and Urdu script.
3. **Live Conversations & Tickets:**
   - Review complete transcripts, customer phone numbers, and callback requests.
4. **Data Export:**
   - 1-click JSON export of all analytics, transcripts, and tickets.

---

## 5. Rollback & Safety Guardrails

- **Feature Flag:** Set `NEXT_PUBLIC_SUPPORT_BOT_ENABLED=false` in your environment or Vercel settings to disable the support assistant instantly and revert to the baseline single order-taker mode.
- **Error Boundary:** The widget is wrapped in `SupportErrorBoundary`. If a client-side exception ever occurs inside the support module, the storefront will continue functioning smoothly without interruption.
