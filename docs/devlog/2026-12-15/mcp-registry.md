# MCP サーバーを公式の MCP Registry に載せる

- 日付: 2026-12-15
- PR: #（この PR）
- スレッド: Web アプリの安定性と知名度を総点検する

## ひとことで

lgtmkit の MCP サーバー（`https://lgtmkit.com/mcp`）を、公式の MCP Registry に `io.github.j19015/lgtmkit` として載せる仕組みを入れました。`server.json` を main に入れると GitHub Actions が出します。

## やったこと

- 02:05 総点検の中で、知ってもらう先として MCP Registry を挙げた。Koki さんが「載せる（GitHub Actions で自動）」を選んだ。
- 02:10 `server.json`（リモートのサーバー、Streamable HTTP）を書き、`mcp-publisher validate` が通るのを確かめた。
- 02:15 `.github/workflows/mcp-registry.yml` を足した。`mcp-publisher` は版を固定し、配布元のチェックサムで確かめてから使う。出す前に本番の `/mcp` が `initialize` に答えるのを確かめる。

## 判断と理由

- **名前は `io.github.j19015/lgtmkit`。** 独自ドメインの `com.lgtmkit/...` も使えるが、DNS に鍵を置いて秘密鍵を secrets に入れる手間が増える。GitHub の OIDC なら secrets が要らない。
- **出すのは `server.json` を変えたときだけ。** Registry は同じ version を出し直せないので、毎回のデプロイでは出さない。
- 公式の Registry に載ると、GitHub の MCP Registry など、そこを読む一覧にも出る。

## 関連

- 公式の手順（リモートのサーバー）: https://modelcontextprotocol.io/registry/remote-servers
- GitHub Actions で出す: https://modelcontextprotocol.io/registry/github-actions
