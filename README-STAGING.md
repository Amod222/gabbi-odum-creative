# Staging Redesign Notes (Dec 19, 2026)

This staging branch holds the upgraded Gabbi Odum Creative site redesign. `main` (live site) has NOT been modified or merged.

## Upload Bundle (Zero Binary Corruption)
Because binary WebP/PNG assets and large HTML uploads via MCP text endpoints can be truncated or corrupted, the complete QA-verified build (`index.html` + all 17 WebP photos + `icon-192.png` + `apple-touch-icon.png`) is packaged in `gabbi-odum-creative-staging-dec19.zip`.

Before merging this PR:
1. Drag and drop `index.html` and the `assets/` folder from `gabbi-odum-creative-staging-dec19.zip` into this staging branch (`staging/hybrid-redesign-dec19`).
2. Confirm `CNAME`, `robots.txt`, `press.html`, `newsletter.html`, `newsletter-issue-1.html`, `rate-card.html`, and `rate-card-thanks.html` remain intact.
3. Confirm GTM container `GTM-NXXB325P` has GA4 tag and custom event triggers published for all 9 events:
   - `media_kit_download`
   - `rate_card_request`
   - `inquiry_submit`
   - `newsletter_signup`
   - `social_click`
   - `video_card_click`
   - `portfolio_filter`
   - `tab_view`
   - `faq_open`
4. Test one live submission on both Google Apps Script endpoints:
   - Newsletter signup
   - Company-domain gated rate card request
5. Submit `https://gabbiodumcreative.com/sitemap.xml` in Google Search Console after merge.

## Brand & Technical Checks Verified (Pass 2)
- Zero em dashes in visible copy
- Zero public dollar rates or rate tables
- Zero base64 image blobs
- Hello Kitty removed; IG 97% US unverified claim removed
- Exact invited-media disclaimer verbatim included
- Pinterest domain verification meta (`ff6b31aee7f216d0413ee806e134cad0`) present
- Single-load `GTM-NXXB325P` (no duplicate `gtag` script for `G-9HLJV8DB1G`)
- One deduplicated JSON-LD `Person` schema block (valid JSON)
- `sessionStorage` UTM & brand-slug attribution feeding all 9 `dataLayer` events and appended to inquiry `mailto:` body
- Safe Media Kit PDF link only; old rate card PDF never publicly linked
