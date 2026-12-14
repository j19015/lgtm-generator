# Contributing

[日本語は下にあります](#日本語)

Thanks for your interest. Bug reports, ideas and pull requests are all welcome.

## Before you start

- For anything bigger than a small fix, open an issue first so we can agree on the direction.
- Security problems go through [SECURITY.md](SECURITY.md), not public issues.
- To get an image taken down, use the report button on its page instead of an issue.

## Setup

Requires Node.js 24.22 or later.

```sh
npm install
npm run db:migrate
npm run dev          # http://localhost:5173
```

More details, including how to try sign-in and uploads locally, are in [docs/development.md](docs/development.md).

## Pull requests

- Run `npm run typecheck` and `npm run build` before you push. CI runs both.
- Keep each PR to one change, and describe what you checked (screenshots help for UI changes).
- Write UI text in Japanese, short and polite (です・ます).

## Commit messages

The history of `main` is public, so keep it readable. We follow [Conventional Commits](https://www.conventionalcommits.org/).

- PRs are merged with **squash**, and the PR title becomes the commit on `main`. Write the PR title as `type(scope): description`. CI checks it (`.github/workflows/pr-title.yml`).
- Types: `feat` (new for users), `fix` (bug fix), `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore` (maintenance, dependencies), `revert`.
- Scope is optional. Use it when the change is limited to one part, for example `extension`, `api`, `mcp`, `upload`, `admin`, `devlog`, `deps`.
- The description can be in Japanese or English. Don't start it with a capital letter or end it with a period. Add `!` after the type for a breaking change (`feat(api)!: ...`).
- Commits inside a branch are squashed away, but please give them the same prefix too.

Examples: `feat: お気に入りを入れる`, `fix(extension): 挿入位置のずれを直す`, `docs(devlog): 2026-12-15 の記録を足す`

## Project rules

These keep the service safe and free to run. PRs that break them can't be merged.

- **Cloudflare only.** No external hosting or databases, and no paid plans without the maintainer's OK.
- **Photo licenses.** Only CC0, public domain and CC BY from Wikimedia Commons. No BY-SA, ND, or photos with restrictions such as personality rights. Licenses are re-checked on the server.
- **Fixed captions.** Captions come from `src/captions.ts`. No free text for anonymous users.
- **No IP addresses stored.** Rate limits and report counts use salted hashes only.
- **Design.** Paper (`#f4f2ec`) and ink, with green as the only accent. No gradients, heavy shadows or emoji icons.
- **Extension permissions.** Don't add broad permissions such as `<all_urls>`.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).

## 日本語

バグの報告、アイデア、プルリクエストを歓迎します。

- 小さな修正より大きな変更は、先に Issue で方向をそろえてください。
- セキュリティの問題は公開の Issue ではなく [SECURITY.md](SECURITY.md) の方法で、画像の削除依頼は詳細ページの「問題を報告」からお願いします。
- 開発の始め方は上の Setup、詳しい手順は [docs/development.md](docs/development.md) にあります。
- コミットと PR のタイトルは [Conventional Commits](https://www.conventionalcommits.org/ja/v1.0.0/) の形にします。main へは squash でマージし、PR のタイトルがそのままコミットになるので、`feat: お気に入りを入れる` のように `種類(範囲): 説明` で書きます（CI が確かめます）。種類と範囲の一覧は上の「Commit messages」にあります。説明は日本語でよく、句点で終えません。
- push の前に `npm run typecheck` と `npm run build` を通してください。PR は1つの変更にまとめ、確かめたことを書いてください（画面の変更はスクリーンショットがあると助かります）。
- 画面の文言は日本語で、短く、です・ます調にします。
- 守ること: Cloudflare だけで動かす。写真は Commons の CC0・パブリックドメイン・CC BY だけで、BY-SA・ND・注意書き（Restrictions）付きは使わない。画像の文字は `src/captions.ts` から選ぶ。IP アドレスは保存しない（ソルト付きハッシュだけ）。デザインは紙とインクの2色に緑の差し色で、グラデーション・大きな影・絵文字のアイコンは使わない。拡張に `<all_urls>` などの広い権限を足さない。
- コントリビュートしたコードは [MIT ライセンス](LICENSE)で公開されます。
