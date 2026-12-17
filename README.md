<p align="center">
  <a href="https://lgtmkit.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/images/banner-dark.png">
      <img alt="lgtmkit: LGTM images for your pull requests" src="docs/images/banner-light.png" width="100%">
    </picture>
  </a>
</p>

<p align="center">
  <b>Approve with a picture.</b> Free LGTM images for code review, one click to copy as Markdown.
</p>

<p align="center">
  <a href="https://lgtmkit.com"><b>lgtmkit.com</b></a> ·
  <a href="https://lgtmkit.com/en/extension">Chrome extension</a> ·
  <a href="https://lgtmkit.com/en/docs/mcp">MCP server</a> ·
  <a href="https://lgtmkit.com/en/docs/api">API</a> ·
  <a href="README.ja.md">日本語</a>
</p>

<p align="center">
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-17794a"></a>
  <a href="https://github.com/j19015/lgtmkit/releases"><img alt="Chrome extension version" src="https://img.shields.io/github/manifest-json/v/j19015/lgtmkit?filename=extension%2Fmanifest.json&label=extension&color=17794a"></a>
  <a href="https://github.com/j19015/lgtmkit/actions/workflows/deploy.yml"><img alt="Deploy status" src="https://img.shields.io/github/actions/workflow/status/j19015/lgtmkit/deploy.yml?branch=main&label=deploy"></a>
</p>

<p align="center">
  <img src="docs/images/extension-button.jpg" alt="The LGTM button in a GitHub comment box inserts the Markdown" width="100%"><br>
  <sub>Click <b>LGTM</b> in any GitHub comment box…</sub>
</p>

<p align="center">
  <img src="docs/images/extension-preview.jpg" alt="The comment preview shows a koala photo with LGTM written across it" width="720"><br>
  <sub>…and your approval comes with a picture.</sub>
</p>

## Highlights

- **No sign-up, no API key.** Open the site, click an image, paste.
- **Works where you review.** A button inside GitHub's comment box, a right-click menu, and `Alt+Shift+L`.
- **AI reviewers too.** An MCP server lets Claude Code, Codex and other agents attach an image when they approve.
- **Safe to paste at work.** Photos come only from [Wikimedia Commons](https://commons.wikimedia.org/) under CC0, public domain or CC BY, and every image links to its credit. Captions are a fixed set, and uploads are reviewed before they go public.
- **Free and open source.** MIT-licensed, running entirely on Cloudflare.

## Get started

### 1. On the web

Open **[lgtmkit.com](https://lgtmkit.com)**, click any image, and paste into your review. You get:

```md
[![LGTM](https://lgtmkit.com/i/WdP6FNLNVJ.webp)](https://lgtmkit.com/p/WdP6FNLNVJ)
```

Can't decide? The おまかせでコピー button at the top copies a random one. Pick a tag such as Cats first, and it picks only from that tag. Star the images you use often and they show up at the top next time (no account needed; saved in your browser).

The [weekly ranking](https://lgtmkit.com/en/ranking) shows the images copied most often each week (Monday to Sunday, Japan time).

### 2. Chrome extension

Install it from the **[Chrome Web Store](https://chromewebstore.google.com/detail/dpdgjmleoojebcenannplkihhcekijbc)** (guide: [lgtmkit.com/extension](https://lgtmkit.com/extension)). Then on GitHub:

| Do this | To get |
| --- | --- |
| Click **LGTM** in a comment box | A random image, inserted at the cursor |
| Click **▾** next to it | A picker with favorites and recent images |
| Right-click a text field → **LGTM** | The same, on any site |
| `Alt+Shift+L` | A random image, no mouse needed |

To get only cats (or dogs, birds…) from the random picks, choose a tag in the extension's settings or on the Random tab.

It only runs on its own on GitHub (and lgtmkit.com). Elsewhere it does nothing until you right-click or press the shortcut.

### 3. MCP server for AI reviewers

```sh
# Claude Code
claude mcp add --transport http --scope user lgtm https://lgtmkit.com/mcp

# Codex CLI
codex mcp add lgtm --url https://lgtmkit.com/mcp
```

Then ask: *"Review this PR and approve it with an LGTM image if it looks good."* Any client that supports Streamable HTTP works. See [lgtmkit.com/en/docs/mcp](https://lgtmkit.com/en/docs/mcp) for other clients and a one-line instruction for `CLAUDE.md` or `AGENTS.md`.

### 4. GitHub Action for the whole team

Add `.github/workflows/lgtm.yml` and every approval on the repository gets an LGTM image:

```yaml
name: LGTM image
on:
  pull_request_review:
    types: [submitted]
permissions:
  pull-requests: write
jobs:
  lgtm:
    if: github.event.review.state == 'approved'
    runs-on: ubuntu-latest
    timeout-minutes: 2
    concurrency:
      group: lgtmkit-${{ github.event.pull_request.number }}
    steps:
      - uses: j19015/lgtmkit-action@v1
```

It only needs `pull-requests: write`, sends nothing about your repository, uses only Wikimedia Commons photos by default, and never fails your CI. It is built for team repositories: on pull requests from forks GitHub gives a read-only token, so nothing is posted. It is also on the [GitHub Marketplace](https://github.com/marketplace/actions/lgtmkit-lgtm-image-on-approve). Options and the security notes: [lgtmkit.com/en/docs/github-action](https://lgtmkit.com/en/docs/github-action) or [action/README.md](action/README.md).

### 5. API and the command line

```sh
# a random image, copied to the clipboard (macOS; use xclip or clip elsewhere)
curl -s https://lgtmkit.com/api/images/random | jq -r .image.markdown | pbcopy

# a random cat (tags: cat, dog, bird, sky...)
curl -s 'https://lgtmkit.com/api/images/random?tag=cat' | jq -r .image.markdown

# search by keyword and caption
curl -s 'https://lgtmkit.com/api/images?q=otter&caption=ship-it'

# browse by tag (cat, dog, cute, bird, ...)
curl -s 'https://lgtmkit.com/api/images?tag=cat&sort=popular'
```

The read-only JSON API needs no key and allows cross-origin requests. Full reference: [lgtmkit.com/en/docs/api](https://lgtmkit.com/en/docs/api). For AI agents there is also [/llms.txt](https://lgtmkit.com/llms.txt). The API, MCP, and GitHub Action docs are also available in Japanese at [lgtmkit.com/docs](https://lgtmkit.com/docs).

## Add your own

Have a photo of your cat that deserves to approve PRs? Sign in with GitHub at [lgtmkit.com](https://lgtmkit.com), upload it, and pick a caption. Uploads are checked automatically and reviewed before they appear in the gallery.

No photo of your own? Search Wikimedia Commons from the site and turn a freely licensed photo into an LGTM image. No sign-in needed.

<table>
  <tr>
    <td><a href="https://lgtmkit.com/p/WdP6FNLNVJ"><img src="https://lgtmkit.com/i/WdP6FNLNVJ.webp" width="260" alt="LGTM"></a></td>
    <td><a href="https://lgtmkit.com/p/QUEUK7dr9J"><img src="https://lgtmkit.com/i/QUEUK7dr9J.webp" width="260" alt="SHIP IT"></a></td>
    <td><a href="https://lgtmkit.com/p/wBCEDdG4PP"><img src="https://lgtmkit.com/i/wBCEDdG4PP.webp" width="260" alt="APPROVED"></a></td>
  </tr>
</table>

<sub>Photos via Wikimedia Commons: <a href="https://commons.wikimedia.org/wiki/File:Koala_in_Zoo_Duisburg.jpg">Koala in Zoo Duisburg</a> by Till Niermann (<a href="https://creativecommons.org/licenses/by/3.0">CC BY 3.0</a>), <a href="https://commons.wikimedia.org/wiki/File:Seehund_(Phoca_vitulina)_auf_Spiekeroog_03.jpg">Seehund (Phoca vitulina) auf Spiekeroog 03</a> by Stephan Sprinz (<a href="https://creativecommons.org/licenses/by/4.0">CC BY 4.0</a>), <a href="https://commons.wikimedia.org/wiki/File:Rode_vos_-_red_fox_-_Vulpes_vulpes_7.jpg">Rode vos - red fox - Vulpes vulpes 7</a> by BouketenCate (<a href="https://creativecommons.org/licenses/by/4.0">CC BY 4.0</a>). Cropped to 800×500, darkened, and captioned. The koala also appears in the screenshot at the top.</sub>

## FAQ

<details>
<summary><b>Is it free? Can I use it at work or in private repositories?</b></summary>

Yes. There is no account or paid plan, and the only limits are rate limits generous enough for everyday reviews. Paste them wherever you review code, including private repositories. Images load from lgtmkit.com (on GitHub, via GitHub's image proxy).
</details>

<details>
<summary><b>Do I need to credit the photographer?</b></summary>

The Markdown you copy already links to the image's page, which shows the title, author, license and changes. Keep that link and you're covered.
</details>

<details>
<summary><b>What do you collect?</b></summary>

Nothing about you is recorded when you use the gallery, the extension, the MCP server or the API. Page views are counted with Cloudflare Web Analytics, which uses no cookies. IP addresses are never stored; rate limits and duplicate reports use salted hashes. Signing in with GitHub (only needed to upload) stores your GitHub name, avatar and email. See the [terms](https://lgtmkit.com/terms).
</details>

<details>
<summary><b>I found an image that shouldn't be there.</b></summary>

Use the report button (問題を報告) on the image's page, or email support@lgtmkit.com. After a few reports, an image is hidden until it's reviewed. Copyright claims work the same way.
</details>

<details>
<summary><b>Why is the site in Japanese?</b></summary>

It started as a tool for Japanese developers. The images, the Markdown, the extension and the API work the same in any language.
</details>

## How it's built

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/architecture-dark.png">
  <img src="docs/images/architecture.png" alt="Architecture: reviewers and the Chrome extension reach Void on Cloudflare Workers through the edge cache, and AI agents call /mcp on Void directly; Void uses Images, D1, R2 and Workers AI, fetches photos from Wikimedia Commons and signs in with GitHub OAuth; GitHub Actions deploys and builds the extension ZIP" width="100%">
</picture>

Everything runs on Cloudflare: [Void](https://void.cloud) (Vite, Hono, React) on Workers, D1 for data, R2 for image files, the Images binding to draw captions, Workers AI to check uploads, and Cron Triggers to collect new photos. Deployed with GitHub Actions.

```sh
npm install
npm run db:migrate   # create tables in the local D1
npm run dev          # http://localhost:5173
```

Requires Node.js 24.22 or later. The local Images simulator can't draw text, so images made in development have no caption. Architecture, the full API, deployment and moderation are in [docs/development.md](docs/development.md) (Japanese). The story of building it, decisions and mistakes included, is in [docs/devlog/](docs/devlog/README.md) (Japanese).

## Contributing

Bug reports, ideas and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, and report security issues privately as described in [SECURITY.md](SECURITY.md).

If lgtmkit makes your reviews a little brighter, **star the repo** so more developers can find it.

## License

- **Code:** [MIT](LICENSE).
- **Photos:** each keeps its own license (CC0, public domain or CC BY) from Wikimedia Commons. The credit is on each image's page (`/p/:id`).
- **Uploaded images:** the uploader keeps the rights. Anyone may use them as LGTM images in code review and similar places, as described in the [terms of use](https://lgtmkit.com/terms). They are not covered by the MIT license.
- **Font:** [Anton](https://fonts.google.com/specimen/Anton), SIL Open Font License 1.1 ([`public/fonts/OFL-Anton.txt`](public/fonts/OFL-Anton.txt)).
