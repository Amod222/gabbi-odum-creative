# Staging Redesign Notes (Dec 19, 2026)

This staging branch holds the upgraded Gabbi Odum Creative site redesign. `main` (live site) has NOT been modified or merged.

## Latest Update: "Why I do this" Story Integrated
Found Aaron's/Gabbi's original **"From my heart / Why I create"** passage in live `newsletter-issue-1.html` and wove a tightened, warm, first-person version into:
- **About tab (`#why-i-do-this`)**: Dedicated cream band right after the intro story, alternating cleanly before Content Pillars (white) and FAQ (cream).
- **Home tab**: Crisp one-line italic pull-quote teaser right below the metrics strip linking straight to the About tab.
- Re-verified on Desktop (`1440x900`) and Mobile (`390x844`): zero overflow, zero em dashes, zero public dollar rates.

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
