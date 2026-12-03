/*
 * ============================================================
 *  SHOP SETTINGS — edit this file to change details and margins
 * ============================================================
 *
 * How a rate is calculated (per gram):
 *
 *   1. International price (USD/oz) is fetched live and converted to INR.
 *   2. INR per gram  = INR per ounce / 31.1035
 *   3. India 999 rate = INR per gram x (1 + indiaPremiumPct / 100)
 *        (covers import duty + the local Indian market premium)
 *   4. Item rate      = India 999 rate x (fineness / 999)
 *   5. Your price     = Item rate x (1 + marginPct / 100) + marginPerGram
 *
 * CALIBRATING indiaPremiumPct:
 *   Open the page with ?owner at the end of the address (e.g. index.html?owner).
 *   The "International market" strip then also shows "India gold 999" and
 *   "India silver 999" before your margin. Compare these with your bullion
 *   dealer's 999 rate: if ours is lower, raise the %; if higher, lower it.
 *   Re-check once a week or whenever import duty changes.
 *   (Defaults below were matched to a bullion dealer's rate on 3 Dec 2026.)
 */
window.SHOP_CONFIG = {
  shop: {
    name: "Shivam Jewellers",
    nameTe: "శివమ్ జ్యువెలర్స్",
    town: "Miryalaguda",
    townTe: "మిర్యాలగూడ",
    phone: "+91 92467 37960",            // shown on the Call button
    whatsapp: "919246737960",            // country code + number, digits only
    address: "",                         // TODO: street address line (optional)
    lat: 16.871226,
    lng: 79.566599
  },

  refreshSeconds: 30,

  indiaPremiumPct: {
    gold: 17.8,
    silver: 20.2
  },

  gstPct: 3,
  // false = show rates without GST (common practice) and note "+3% GST"
  // true  = show rates including GST
  includeGst: false,

  // "en" or "te" — used on a customer's first visit if their phone isn't set to Telugu
  defaultLanguage: "en",

  // Main price is always per gram; "secondary" is the line under it.
  // "stamp" is the purity mark shown beside each rate.
  items: [
    {
      label: "Gold 24K", labelTe: "బంగారం 24K",
      stamp: "999", stampSub: "24K",
      metal: "gold", fineness: 999,
      marginPct: 0, marginPerGram: 0,
      secondary: { grams: 10, label: "10 grams", labelTe: "10 గ్రాములు" }
    },
    {
      label: "Gold 22K", labelTe: "బంగారం 22K",
      stamp: "916", stampSub: "22K",
      metal: "gold", fineness: 916,
      marginPct: 0, marginPerGram: 0,
      secondary: { grams: 10, label: "10 grams", labelTe: "10 గ్రాములు" }
    },
    {
      label: "Silver", labelTe: "వెండి",
      stamp: "999", stampSub: "Ag",
      metal: "silver", fineness: 999,
      marginPct: 0, marginPerGram: 0,
      secondary: { grams: 1000, label: "1 kilogram", labelTe: "1 కిలో" }
    }
  ]
};
