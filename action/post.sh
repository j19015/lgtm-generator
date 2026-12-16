#!/usr/bin/env bash
# lgtmkit の GitHub Action の本体（action.yml から呼ぶ）。PR が Approve されたら LGTM 画像を1枚コメントする。
# どこで止まっても exit 0 にする（画像はおまけなので、CI を赤にしない）。理由は notice に出す
set -uo pipefail

MARKER="<!-- lgtmkit-action -->"
skip() {
  echo "::notice title=lgtmkit::$1"
  exit 0
}

for tool in jq gh curl; do
  command -v "$tool" > /dev/null || skip "$tool is not installed on this runner. Use a GitHub-hosted runner or install it."
done

# GitHub Enterprise（GHES・GHE.com）でも、gh がそのサーバーに向くように
if [ -n "${GITHUB_SERVER_URL:-}" ] && [ "${GITHUB_SERVER_URL}" != "https://github.com" ] && [ -z "${GH_HOST:-}" ]; then
  export GH_HOST="${GITHUB_SERVER_URL#https://}"
  # GHES では gh は GH_TOKEN でなく GH_ENTERPRISE_TOKEN を読む（GHE.com は GH_TOKEN のままで動く）
  export GH_ENTERPRISE_TOKEN="${GH_ENTERPRISE_TOKEN:-${GH_TOKEN:-}}"
fi

# gh が詰まってもジョブの時間切れ（赤）にしない。timeout が無い環境（macOS など）ではそのまま
gh_api() {
  if command -v timeout > /dev/null; then timeout 30 gh api "$@"; else gh api "$@"; fi
}

event="${GITHUB_EVENT_PATH:-}"
[ "${GITHUB_EVENT_NAME:-}" = "pull_request_review" ] && [ -f "$event" ] ||
  skip "Runs only on pull_request_review events. Nothing to do."

# 本文を直した（edited）ときにまた貼らない
[ "$(jq -r '.action // "submitted"' "$event")" = "submitted" ] || skip "The review was not just submitted."
[ "$(jq -r '.review.state // ""' "$event")" = "approved" ] || skip "The review is not an approval."

if [ "$(jq -r '.review.user.type // ""' "$event")" = "Bot" ] && [ "${INCLUDE_BOTS:-false}" != "true" ]; then
  skip "A bot approved. Set include-bots: true to react to bots too."
fi

# 承認した人がもう画像を貼っていたら、重ねない。[skip lgtm] と書いてあれば貼らない
review_body="$(jq -r '.review.body // ""' "$event")"
if grep -qiF '[skip lgtm]' <<< "$review_body"; then
  skip "The review says [skip lgtm]."
fi
if grep -qiE '!\[|<img' <<< "$review_body"; then
  skip "The review already has an image."
fi

if [ -n "${SKIP_LABEL:-}" ] && jq -e --arg l "$SKIP_LABEL" '[.pull_request.labels[]?.name] | index($l)' "$event" > /dev/null; then
  skip "The pull request has the \"$SKIP_LABEL\" label."
fi

repo="${GITHUB_REPOSITORY:?}"
pr="$(jq -r '.pull_request.number // empty' "$event")"
[[ "$pr" =~ ^[0-9]+$ ]] || skip "No pull request number in the event."

if [ "${ONCE_PER_PR:-true}" = "true" ]; then
  # 自分が前に貼ったコメント（印つき）があれば何もしない。一覧を読めなければ、2枚目を貼らないよう止める
  found="$(gh_api --paginate "repos/$repo/issues/$pr/comments?per_page=100" --jq "[.[] | select(.body | contains(\"$MARKER\"))] | length" 2> /dev/null)" ||
    skip "Could not read the comments of this pull request. Skipped this time."
  total=0
  for n in $found; do total=$((total + n)); done
  [ "$total" -eq 0 ] || skip "An image was already posted on this pull request."
fi

base="${BASE_URL:-https://lgtmkit.com}"
base="${base%/}"
[[ "$base" =~ ^https://[A-Za-z0-9.-]+(:[0-9]+)?$ ]] || skip "base-url must be an https origin like https://lgtmkit.com."

url="$base/api/images/random"
[ "${SOURCE:-commons}" = "all" ] || url="$url?source=commons"

json="$(curl -fsS --max-time 10 --retry 1 -H "Accept: application/json" \
  -A "lgtmkit-action/1 (+https://lgtmkit.com/en/docs/github-action)" "$url")" ||
  skip "Could not reach $base. Skipped this time."

id="$(jq -r '.image.id // ""' <<< "$json" 2> /dev/null)"
caption="$(jq -r '.image.caption // "LGTM"' <<< "$json" 2> /dev/null)"
# 返ってきた値をそのまま Markdown に入れない。ID の形を確かめ、URL はこちらで組み立てる
[[ "$id" =~ ^[A-Za-z0-9_-]{1,40}$ ]] || skip "Got an unexpected response. Skipped this time."
caption="$(tr -cd 'A-Za-z0-9 !?.' <<< "$caption" | cut -c1-40 | sed -E 's/^ +| +$//g')"
[ -n "$caption" ] || caption="LGTM"

body="[![$caption]($base/i/$id.webp)]($base/p/$id)"
# 下の1行は language で英語か日本語に。リンク先の説明もその言語のページにする
if [ "${FOOTER:-true}" = "true" ]; then
  footer_lang="$(printf '%s' "${FOOTER_LANG:-en}" | tr '[:upper:]' '[:lower:]')"
  if [ "${footer_lang#ja}" != "$footer_lang" ]; then
    body="$body
<sub>画像: [lgtmkit](https://lgtmkit.com/docs/github-action) · 押すと写真のクレジットを見られます</sub>"
  else
    body="$body
<sub>Image from [lgtmkit](https://lgtmkit.com/en/docs/github-action) · click it for the photo credit</sub>"
  fi
fi
body="$body
$MARKER"

if ! gh_api -X POST "repos/$repo/issues/$pr/comments" -f body="$body" > /dev/null; then
  # フォークからの PR では GITHUB_TOKEN が読み取りだけになり、コメントできない
  skip "Could not post the comment. On pull requests from forks the token is read-only, so this is expected."
fi

echo "image-id=$id" >> "${GITHUB_OUTPUT:-/dev/null}"
echo "Posted $base/p/$id"
