# Naomi Knight · website preview

A preview redesign of [naomiknight.co](https://naomiknight.co), built by Code Bunny from Naomi's own words, photos and brand.

- **Live preview:** https://naomiknight.codebunny.net
- **Pitch page (noindex):** https://naomiknight.codebunny.net/preview-pack.html
- **Notes mode:** add `?notes=1` to any page to see why each section was changed.

Plain static site (HTML/CSS/JS, no framework). GitHub Pages serves the repo root.

## Pages

| Page | What it does |
| --- | --- |
| `index.html` | Home: who Naomi helps in the first screen, the Ouch Check teaser, offers, kintsugi signature, proof |
| `programs.html` | Masterclass Series + Diversity & Inclusion offers, five sideways chapters, the **Program builder**, FAQ |
| `mentoring.html` | 1:1 and small-group mentoring, "Why have a mentor?" |
| `trusted-adviser.html` | Advisory services and deep dives, the **Toxicity → Trust culture scan** |
| `speaking.html` | Three keynotes, each with a one-tap enquiry, and the speaking form |
| `about.html` | Naomi's story, credentials up front, values, "glitter in our teacups" |
| `manifesto.html` | "What I know about leadership" set as an editorial long read |
| `kindness.html` | The Kindness Project and the free sample-kit form |
| `insights.html` | The fort(k)nightly Insight Report sign-up and the Leadership Hurts whitepaper |
| `ouch-check.html` | **The Ouch Check**: a 60-second self-check that cracks (and mends) a kintsugi bowl |
| `contact.html` | The 4-step enquiry. It adapts to the topic and carries tool results with it |
| `404.html` | Branded not-found page |
| `preview-pack.html` | Pitch page for Naomi: what we noticed, what we built, next steps (noindex, not in the nav) |

## How the tools connect

Every tool result travels with the enquiry, so Naomi knows what someone needs before the first call:

- **Ouch Check** → "Send my reading to Naomi" opens the enquiry with the topic chosen and the reading attached.
- **Program builder** → "Send this brief to Naomi" attaches the outline and fills in the number of people.
- **Culture scan** → "Send this scan to Naomi" attaches the scores and the weakest areas.
- **Keynote buttons** pre-select the talk in the speaking form.
- The enquiry saves a draft on the visitor's device as they type, records where they came from (`?from=`, referrer, UTM), and tags the lead by topic, size and timing.

Attachments live in `sessionStorage` (`nk:attach`) and the draft in `nk:draft`. Both are cleared once the enquiry is sent.

## Connecting the forms (first step once Naomi is happy)

Everything lives in **`assets/js/config.js`**:

| Setting | What it's for |
| --- | --- |
| `formEndpoint` | Where enquiries, speaking and kindness-kit requests go: any JSON POST endpoint (Formspree, Make/Zapier webhook, monday.com via Make…). **While empty, forms open a pre-filled email to Naomi. Nothing is sent anywhere.** |
| `bookingUrl` | Optional Calendly / TidyCal / Acuity link. When set, every `[data-book]` button opens it. |
| `newsletterEndpoint` | Mailchimp form action URL (or any JSON endpoint) for the Insight Report. While empty, sign-ups open a pre-filled email. |
| `replyPromise` | Message shown after an enquiry is sent. |

## Editing

```bash
node build.mjs
```

- Pages: `src/pages/*.html`, each with a `<!--meta {…} -->` block (title, description, nav, accent, curtain text, `bodyClass`, `ctaClass`).
- Shared parts: `src/partials/` (header, footer, menu, mobile bar, seam…). Insert one with `{{> name}}`.
- Site details (email, links, nav): `src/site.json`, available as `{{site.x}}`.
- Styles: `src/css/01-base.css` → `04-pages.css`, bundled to `assets/css/main.css`. Design tokens are at the top of `01-base.css`.
- Images: `<x-img src="name" alt="…" sizes="…">` expands to a responsive `<img>` using `assets/img/name-<width>.webp`.
- Motion: `assets/js/motion.js` (GSAP + ScrollTrigger + Lenis, vendored in `assets/vendor/`). Page changes swap in place behind the patchwork curtain (`assets/js/site.js`).
- Tools: `assets/js/tools.js`.
- The OG image is drawn from `src/og/og.html`.

The build writes the pages, `sitemap.xml` and `robots.txt` to the repo root. `.nojekyll` and `CNAME` stay in place.

## Content for the client to confirm

Everything uses Naomi's own copy, photos and credentials. No testimonials, figures or results have been invented. Please check these points:

1. **Testimonials:** the current site has none, so this preview has none either. Two or three real quotes (with names and roles) would be the single biggest upgrade to Programs, Mentoring and Speaking.
2. **Oxford word of the year:** the original copy says Oxford chose "toxicity" in 2018. Oxford's 2018 word was actually "toxic", so the site says "toxic".
3. **Cohort size:** the original says cohorts of ">10". We read this as "up to 10" (the builder groups people into cohorts of up to 10). Please confirm.
4. **"Award-winning perspective"** (Everyone Belongs keynote) is Naomi's own wording, but no award is named anywhere. If there is one, naming it would make the claim much stronger.
5. **About stats:** "20+ years", "CEO" and "3 sectors" are taken from her bio ("over twenty years", "CEO and senior executive…", "global corporate, public and not-for-profit").
6. **Drafted by us, in Naomi's voice. Please approve or rewrite:**
   - Page headlines (e.g. "Talks that leave a mark.", "A trusted adviser beside you.", "Great content, hard to act on.");
   - the short descriptors next to each value on About;
   - the six monthly themes and the add-ons (diagnosis, follow-up, kindness kick-off) in the Program builder;
   - the eight Ouch Check statements, the four result levels and their recommendations (all drawn from the manifesto and the Leadership Hurts page);
   - the culture-scan bands ("Toxicity risk", "Fragile", "Building trust", "Trust culture");
   - the four "in every report" cards on Insights (thought leadership, speaking dates, e-books, learning links). They expand the sign-up text on the current site.
7. **Delivery options:** the builder offers face to face, online and blended. The current site describes the Masterclass Series as face-to-face delivery (mentoring is face to face or online), so please confirm online and blended programs are offered.
8. **Kindness card:** the card on the Kindness page is a stand-in design. A photo or scan of the real card should replace it.
9. **Kindness story:** the timeline labels ("One day", "The next morning", "Next time") are ours. The story itself is Naomi's.
10. **Phone number:** left off the site on purpose (it isn't on the current site either). The ABN in the footer comes from the current site.
11. **Bibliography:** the current site's Bibliography page holds placeholder text, so it isn't carried over.
12. **Newsletter:** the current site's sign-up form code appears to have no storage connected. Worth checking that sign-ups are actually reaching the mailing list. In this preview, the whitepaper button goes to Naomi's existing Mailchimp sign-up page.
13. **Lifeline:** the Ouch Check adds a short "reflection tool, not a clinical assessment" note with Lifeline's number (13 11 14). Recommended to keep.
