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

// SKUs in our catalog: BCSRC20, BCSRC21, TDCR01, TD02, TD03, ACC01, etc.
const SKU_REGEX = /\b(BCSRC\d+|TDCR\d+|TD\d+|ACC\d+|PROD-\d+)\b/i;

// Words that indicate a customer is asking about an apparel product
const PRODUCT_TYPE_WORDS = new Set([
  "coord", "co-ord", "suit", "kurta", "pajama", "pyjama", "shirt",
  "romper", "beanie", "mittens", "socks", "cap", "prince", "coat",
  "waistcoat", "toddler", "dress", "clothing"
]);

// Words to strictly ignore as general inquiries
const GENERAL_QUERY_WORDS = new Set([
  "delivery", "shipping", "return", "refund", "exchange", "charges",
  "days", "courier", "track", "tracking", "status", "policy", "store",
  "address", "location", "contact", "phone", "whatsapp", "email",
  "karachi", "lahore", "islamabad", "peshawar", "company", "use",
  "chart", "size chart", "guide", "sizing"
]);

/**
 * Searches the live product catalog by SKU, name, or specific product phrases.
 */
export function lookupCatalog(query: string, lang: Lang = "en"): CatalogLookupResult {
  const normQuery = normalize(query);
  if (!normQuery) {
    return { found: false };
  }

  // Check if query is dominated by general policy/logistics/chart words
  const words = normQuery.split(" ").filter(Boolean);
  const generalWordCount = words.filter((w) => GENERAL_QUERY_WORDS.has(w)).length;
  if ((generalWordCount >= 1 || normQuery.includes("chart")) && !SKU_REGEX.test(query)) {
    // If it's a general question or size chart question without explicit SKU, let the KB handle it
    return { found: false };
  }

  // 1. Direct SKU match
  const skuMatch = query.match(SKU_REGEX);
  let matchedProduct: Product | undefined;

  if (skuMatch) {
    const sku = skuMatch[1].toUpperCase();
    matchedProduct = PRODUCTS.find((p) => p.sku.toUpperCase() === sku || p.id.toUpperCase() === sku);
  }

  // 2. High-precision product title matching
  if (!matchedProduct) {
    const hasProductIntent = words.some((w) => PRODUCT_TYPE_WORDS.has(w));
    if (hasProductIntent) {
      let bestScore = 0;
      for (const product of PRODUCTS) {
        const normName = normalize(product.name);
        const nameWords = normName.split(" ").filter((w) => w.length > 2);

        // Count how many significant title words appear in query
        let matchCount = 0;
        for (const nw of nameWords) {
          if (normQuery.includes(nw)) {
            matchCount++;
          }
        }

        // Must match at least 2 specific words of the product name (e.g. "dusty rose", "sky blue", "beanie cap")
        if (matchCount >= 2 && matchCount > bestScore) {
          bestScore = matchCount;
          matchedProduct = product;
        }
      }
    }
  }

  if (!matchedProduct) {
    return { found: false };
  }

  const discountText =
    matchedProduct.discountPercent > 0 ? ` (${matchedProduct.discountPercent}% OFF)` : "";
  const sizeList = matchedProduct.sizes.join(", ");
  const priceFormatted = `Rs. ${matchedProduct.price.toLocaleString()}`;
  const origPriceFormatted = `Rs. ${matchedProduct.originalPrice.toLocaleString()}`;

  const message: Record<Lang, string> = {
    en: `Here is what I found for **${matchedProduct.name}** (SKU: ${matchedProduct.sku}):\n\n• Price: **${priceFormatted}** (was ${origPriceFormatted})${discountText}\n• Available Sizes: **${sizeList}**\n• Status: ${matchedProduct.inStock ? "✅ In Stock" : "⚠️ Out of Stock"}\n\nWould you like to place a Cash on Delivery order for this now?`,
    roman: `Yeh lijiye **${matchedProduct.name}** (SKU: ${matchedProduct.sku}) ki details:\n\n• Qeemat: **${priceFormatted}** (pehle ${origPriceFormatted})${discountText}\n• Dastyab Sizes: **${sizeList}**\n• Status: ${matchedProduct.inStock ? "✅ In Stock" : "⚠️ Out of Stock"}\n\nKya aap iska Cash on Delivery order abhi place karna chahte hain?`,
    ur: `یہ لیجیے **${matchedProduct.name}** (SKU: ${matchedProduct.sku}) کی تفصیلات:\n\n• قیمت: **${priceFormatted}** (پہلے ${origPriceFormatted})${discountText}\n• دستیاب سائزز: **${sizeList}**\n• اسٹیٹس: ${matchedProduct.inStock ? "✅ دستیاب ہے" : "⚠️ آؤٹ آف اسٹاک"}\n\nکیا آپ اس کا کیش آن ڈیلیوری آرڈر ابھی بک کرنا چاہتے ہیں؟`,
  };

  return {
    found: true,
    product: matchedProduct,
    message,
    quickChips: [
      `Order ${matchedProduct.sku} (COD)`,
      "View Size Chart",
      "Delivery Charges",
      "Talk to Team",
    ],
  };
}
