# Reply Deck

[中文](README.md) · [Live demo](https://reply.xiaosang.cc/) · [GitHub](https://github.com/holynova/how-to-reply)

The printer jams on your first day. A colleague says, “Funny how the printer broke just as you got here.” What would you say?

> Pat the printer and say, “Looks like this old thing only picks on new hires.”

That reply earned **over 100,000 likes** in Chinese. It turns the printer into the troublemaker and gives everyone a way to laugh. Open Notes for a tip on when each response fits.

<img src="assets/screenshot-en.png" width="330" alt="Mobile screenshot of the printer prompt and selected replies">

## Read on your phone

[Scan to open Reply Deck](https://reply.xiaosang.cc/)

<img src="assets/qr.png" width="144" alt="QR code for Reply Deck">

Swipe between prompts or use Prev, Shuffle and Next at the bottom of the screen. Each reply has its own Copy button.

- **Browse by topic.** The index follows your topic and the 1k+ likes filter. Switching languages keeps your prompt and filters.
- **Find a line.** Search checks the full deck. Selecting a reply takes you to its Copy button. If a filter hides the match, the app tells you which filter it turned off.
- **Keep a prompt.** Tap the bookmark on the card. Saved prompts stay in this browser.
- **Share a prompt.** Scroll through the image to review the visible replies. The link and QR code open the full prompt on the live site. Share the image for prompts that are still local.

<details>
<summary>Watch the nine-second walkthrough in Chinese</summary>

<img src="assets/demo.gif" width="330" alt="Switching cards, filtering replies and sharing a prompt">

</details>

## How the deck was selected

On December 26, 2026, 328 candidate Xiaohongshu posts had over 1,000 likes and 1,000 saves each. The deck includes **96 prompts and 315 replies**. 87 prompts have multiple replies and 61 have both tactful and playful options. 97 replies have at least 1,000 likes. View counts were unavailable.

AI reviewed the Chinese wording and the situation before considering likes. Tactful responses leave room for the other person and set boundaries. Playful responses use timing, wordplay or a twist. Busy discussions are worth reading, even when the opening comment has few likes. The deck keeps distinct approaches in editorial order, with no minimum number of likes or quota per prompt. All selections are stored locally and work offline.

For 51 prompts, review included a sample of the threads, with 16 nested replies selected. The other 45 currently use top-level comments only. Hearts show likes on the comment, and speech bubbles show the size of its discussion. Missing numbers are omitted. Some quotes are excerpts, and translations adapt wordplay. If the original post requires sign-in, try searching the Chinese title or prompt in Notes.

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
