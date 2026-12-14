# lgtmkit

**LGTM images for your pull requests.** Pick one, click once, and paste the Markdown into your review.

[lgtmkit.com](https://lgtmkit.com) · [Chrome extension](https://lgtmkit.com/extension) · [MCP server](https://lgtmkit.com/ai) · [API](https://lgtmkit.com/docs/api) · [日本語](README.ja.md)

<table>
  <tr>
    <td><a href="https://lgtmkit.com/p/WdP6FNLNVJ"><img src="https://lgtmkit.com/i/WdP6FNLNVJ.webp" width="260" alt="LGTM"></a></td>
    <td><a href="https://lgtmkit.com/p/QUEUK7dr9J"><img src="https://lgtmkit.com/i/QUEUK7dr9J.webp" width="260" alt="SHIP IT"></a></td>
    <td><a href="https://lgtmkit.com/p/wBCEDdG4PP"><img src="https://lgtmkit.com/i/wBCEDdG4PP.webp" width="260" alt="APPROVED"></a></td>
  </tr>
</table>

<sub>Photos via Wikimedia Commons: <a href="https://commons.wikimedia.org/wiki/File:Koala_in_Zoo_Duisburg.jpg">Koala in Zoo Duisburg</a> by Till Niermann (<a href="https://creativecommons.org/licenses/by/3.0">CC BY 3.0</a>), <a href="https://commons.wikimedia.org/wiki/File:Seehund_(Phoca_vitulina)_auf_Spiekeroog_03.jpg">Seehund (Phoca vitulina) auf Spiekeroog 03</a> by Stephan Sprinz (<a href="https://creativecommons.org/licenses/by/4.0">CC BY 4.0</a>), <a href="https://commons.wikimedia.org/wiki/File:Rode_vos_-_red_fox_-_Vulpes_vulpes_7.jpg">Rode vos - red fox - Vulpes vulpes 7</a> by BouketenCate (<a href="https://creativecommons.org/licenses/by/4.0">CC BY 4.0</a>). Cropped to 800×500, darkened, and captioned.</sub>

## What it does

- **A gallery of ready-made images.** Photos come from [Wikimedia Commons](https://commons.wikimedia.org/), limited to CC0, public domain and CC BY works. The caption (`LGTM`, `LGTM!`, `LGTM!!`, `SHIP IT`, `APPROVED`) is rendered on the server.
- **One click to copy.** You get `[![LGTM](image)](credit page)`, which renders as an image in GitHub comments and links to the image's page (photo credit or uploader).
- **Make your own.** Search Commons for a photo and pick a caption, or sign in with GitHub and upload your own picture. Uploads are checked automatically and reviewed before they go public.
- **No account needed** to browse, copy or use the extension, the MCP server or the API.

## Use it

### On the web

Open [lgtmkit.com](https://lgtmkit.com), click an image, and paste into your review comment.

### Chrome extension

<img src="docs/images/extension-button.jpg" width="640" alt="The LGTM button in a GitHub comment box">

A button appears in GitHub comment boxes. Click **LGTM** for a random image, or **▾** to choose one. You can also right-click any text field, or press `Alt+Shift+L`.

Install it from [lgtmkit.com/extension](https://lgtmkit.com/extension). The Chrome Web Store listing is under review. The source is in [`extension/`](extension/).

### MCP server, for AI reviewers

Let an AI agent attach an LGTM image when it approves a pull request. The server is read-only and needs no sign-in or key.

```sh
claude mcp add --transport http --scope user lgtm https://lgtmkit.com/mcp
```

Tools: `get_lgtm_image` (one image, optionally filtered by keyword or caption) and `search_lgtm_images` (up to 10 candidates). Setup for other clients is on [lgtmkit.com/ai](https://lgtmkit.com/ai).

### API

The read-only JSON API allows cross-origin requests.

```sh
curl 'https://lgtmkit.com/api/images/random'
```

Every image includes a ready-to-paste `markdown` field. See [lgtmkit.com/docs/api](https://lgtmkit.com/docs/api) for the full reference.

## How it's built

Everything runs on Cloudflare.

| Part | Built with |
| --- | --- |
| App and API | [Void](https://void.cloud) (Vite, Hono, React) on Cloudflare Workers |
| Data | D1 (images, reports, sign-in) |
| Image files | R2, served through the Worker |
| Captions | Cloudflare Images binding (`text()` / `draw()`) |
| Upload checks | Workers AI |
| Collecting photos | Cron Triggers, from Wikimedia Commons |
| Deploy | GitHub Actions |

## Development

Requires Node.js 24.22 or later.

```sh
npm install
npm run db:migrate   # create tables in the local D1
npm run dev          # http://localhost:5173
npm run typecheck
```

The local Images simulator can't draw text, so images created in development have no caption. Architecture, the full API, deployment and moderation are described in [docs/development.md](docs/development.md) (Japanese).

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first. To report a vulnerability, see [SECURITY.md](SECURITY.md).

The story of how this was built, decisions and mistakes included, is in [docs/devlog/](docs/devlog/README.md) (Japanese).

## License

- **Code:** [MIT](LICENSE).
- **Photos:** each photo keeps its own license (CC0, public domain or CC BY) from Wikimedia Commons. The credit is on each image's page (`/p/:id`).
- **Uploaded images:** the uploader keeps the rights. Anyone may use them as LGTM images in code review and similar places, as described in the [terms of use](https://lgtmkit.com/terms). They are not covered by the MIT license.
- **Font:** [Anton](https://fonts.google.com/specimen/Anton), SIL Open Font License 1.1 ([`public/fonts/OFL-Anton.txt`](public/fonts/OFL-Anton.txt)).
