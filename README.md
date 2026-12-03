<img src="assets/icon.svg" width="64" height="64" alt="">

# Live Gold & Silver Rates

A mobile-friendly page that shows customers today's gold and silver rates. It refreshes every 30 seconds from the live international market price, adds the Indian premium, and then applies the shop's margin.

## Files

| File | What it is |
|---|---|
| `config.js` | **Edit this.** Shop name, phone, WhatsApp, location, margins, Indian premium %, GST setting |

Open the page with `?owner` at the end of the address to see the before-margin India 999 rates used for calibration.
| `index.html`, `styles.css`, `app.js` | The page itself |

## How a rate is calculated

```
INR per gram   = live price (INR/oz, from gold-api.com) / 31.1035
India 999 rate = INR per gram × (1 + indiaPremiumPct%)      ← import duty + local premium
Item rate      = India 999 rate × fineness / 999            ← 999, 916, 750
Your price     = Item rate × (1 + marginPct%) + marginPerGram
```

To calibrate `indiaPremiumPct`, open "International market reference" at the bottom of the page and compare **India gold 999** with your bullion dealer's rate. Adjust the percentage until the two match. Do this weekly, and whenever import duty changes.

## Data sources

- [gold-api.com](https://gold-api.com): free, needs no API key, CORS enabled. It provides live XAU/XAG prices with built-in USD→INR conversion.
- If the feed is down, the page shows the last rates it loaded and labels them "Offline".

## Run locally

Open `index.html` in a browser, or run `npx serve .`.

## Publish (free)

GitHub Pages: push this repo, then go to Settings → Pages → Deploy from branch → `main` / root.
