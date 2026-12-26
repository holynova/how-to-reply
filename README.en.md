# Reply Deck

[中文](README.md) · [Live demo](https://reply.xiaosang.cc/) · [GitHub](https://github.com/holynova/how-to-reply)

The printer jams on your first day. A colleague says, “Funny how the printer broke just as you got here.” What would you say?

> Pat the printer and say, “Looks like this old thing only picks on new hires.”

That reply earned **over 100,000 likes** in Chinese. It turns the printer into the troublemaker and gives everyone a way to laugh. Open Notes for a tip on when each response fits.

<img src="assets/screenshot-en.png" width="330" alt="Mobile screenshot of the printer prompt and two ways to respond">

## Read on your phone

[Scan to open Reply Deck](https://reply.xiaosang.cc/)

<img src="assets/qr.png" width="144" alt="QR code for Reply Deck">

Choose a topic or swipe through the cards. Prev, Shuffle and Next stay at the bottom of the screen as you scroll through longer replies. Search looks inside replies, including collapsed ones. The 1k+ filter narrows both the prompts and their answers. Use the bookmark on a card to save it in this browser. Share a direct link or download an illustrated PNG with a QR code for that prompt. The language switch keeps your place.

<details>
<summary>Watch the nine-second walkthrough in Chinese</summary>

<img src="assets/demo.gif" width="330" alt="Switching cards, filtering replies and sharing a prompt">

</details>

## How the deck was selected

On December 26, 2026, 327 candidate Xiaohongshu posts had over 1,000 likes and over 1,000 saves each. The deck features **95 prompts and 197 replies**. 106 replies received at least 1,000 likes. 52 prompts offer multiple answers and 33 have both tactful and funny options. Xiaohongshu did not show view counts.

We read visible top-level text comments, prioritizing those with at least 1,000 likes and including relevant answers with at least 100. Each group is sorted by the original comment’s likes at collection time. Displayed counts may be rounded. Prompts summarize conversations in posts or comments. Some replies are excerpts and some puns are adapted in translation. The selection omits nested and image-only replies. Source posts may require sign-in. If a link fails, use the Chinese title or prompt in Notes.

## Run locally

Use Node.js 22.12 or later, pnpm 10 and Python 3. Tests use Chrome on macOS or a Playwright Chromium installation. Run `pnpm exec playwright install chromium` if needed.

```sh
pnpm install --frozen-lockfile
pnpm run build
pnpm test
pnpm run preview
```

Open the [local preview](http://127.0.0.1:5187/). The build writes the static site to `dist/` and an offline HTML file named `接话小抄·高赞版.html` to the project root. Reading, search and image export work offline. Opening a shared link or source post requires a connection. Run `node scripts/visuals.mjs` to regenerate the screenshots, site QR code and social preview.

## Privacy and credit

`src/cards.js` contains selected Chinese replies and public post links. `src/words.js` contains translations and editorial notes. Raw captures, account details and access parameters stay out of the release. Umami records visits and interactions such as opening search, copying and sharing on the production host only. Search terms, copied text and bookmarks stay in the browser. See [sources and corrections](NOTICE.md) and [rights](LICENSE).
