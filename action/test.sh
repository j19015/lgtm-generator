#!/usr/bin/env bash
# post.sh の動きを、gh と curl を差し替えて確かめる（.github/workflows/action.yml から呼ぶ。手元でも bash action/test.sh。j19015/lgtmkit-action では直下で bash test.sh）
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/bin"

cat > "$work/bin/gh" << 'STUB'
#!/usr/bin/env bash
echo "gh $*" >> "$WORK/calls"
case "$*" in
  *"/comments?per_page"*) [ -z "${LISTFAIL:-}" ] || exit 1; echo "${EXISTING:-0}" ;;
  *"-X POST"*) exit "${POSTFAIL:-0}" ;;
esac
STUB
cat > "$work/bin/curl" << 'STUB'
#!/usr/bin/env bash
echo "curl ${*: -1}" >> "$WORK/calls"
[ -z "${CURLFAIL:-}" ] || exit 22
printf '%s\n' "$RESP"
STUB
chmod +x "$work/bin/gh" "$work/bin/curl"

ok_resp='{"image":{"id":"AbC_12","caption":"LGTM!"}}'
fails=0

# event STATE USER_TYPE BODY LABELS_JSON
event() {
  jq -n --arg s "$1" --arg t "$2" --arg b "$3" --argjson l "$4" \
    '{action:"submitted",review:{state:$s,user:{type:$t},body:$b},pull_request:{number:7,labels:$l}}' > "$work/event.json"
}

# check NAME EXPECT(posted|skipped) [PATTERN] -- ENV...
check() {
  local name="$1" expect="$2" pattern="$3"
  shift 3
  : > "$work/calls"
  local ev="$work/event.json"
  if [[ " $* " == *" EVENT_ACTION=edited "* ]]; then
    jq '.action = "edited"' "$work/event.json" > "$work/event-edited.json"
    ev="$work/event-edited.json"
  fi
  local out
  out="$(env PATH="$work/bin:$PATH" WORK="$work" RESP="$ok_resp" GITHUB_EVENT_NAME=pull_request_review \
    GITHUB_EVENT_PATH="$ev" GITHUB_REPOSITORY=o/r GITHUB_OUTPUT=/dev/null \
    SOURCE=commons SKIP_LABEL=no-lgtm-image INCLUDE_BOTS=false ONCE_PER_PR=true FOOTER=true BASE_URL=https://lgtmkit.com \
    "$@" bash "$here/post.sh" 2>&1)" || { echo "FAIL $name: exit $?"; fails=$((fails + 1)); return; }
  local posted=skipped
  grep -q -- "-X POST" "$work/calls" && ! grep -q "Could not post" <<< "$out" && posted=posted
  if [ "$posted" != "$expect" ]; then
    echo "FAIL $name: expected $expect, got $posted"; echo "$out"; cat "$work/calls"; fails=$((fails + 1)); return
  fi
  if [ -n "$pattern" ] && ! grep -qF -- "$pattern" "$work/calls"; then
    echo "FAIL $name: calls do not contain: $pattern"; cat "$work/calls"; fails=$((fails + 1)); return
  fi
  echo "ok   $name"
}

event approved User "" '[]'
check "approve posts an image" posted 'body=[![LGTM!](https://lgtmkit.com/i/AbC_12.webp)](https://lgtmkit.com/p/AbC_12)'
check "commons only by default" posted 'curl https://lgtmkit.com/api/images/random?source=commons'
check "source all" posted 'curl https://lgtmkit.com/api/images/random' SOURCE=all
check "no footer" posted '' FOOTER=false
check "footer links to the English docs" posted 'Image from [lgtmkit](https://lgtmkit.com/en/docs/github-action)'
check "footer in Japanese" posted '画像: [lgtmkit](https://lgtmkit.com/docs/github-action)' FOOTER_LANG=ja
check "already posted" skipped '' EXISTING=1
check "already posted on page 2" skipped '' EXISTING=$'0\n1'
check "fork (read-only token)" skipped '' POSTFAIL=1
check "comments cannot be read" skipped '' LISTFAIL=1
check "edited review" skipped '' EVENT_ACTION=edited
check "site down" skipped '' CURLFAIL=1
check "bad id" skipped '' RESP='{"image":{"id":"../x","caption":"LGTM"}}'
check "not json" skipped '' RESP='<html>'
check "caption is cleaned" posted '[![javascriptx b](https://lgtmkit.com/i/ok1.webp)]' RESP='{"image":{"id":"ok1","caption":"](javascript:x) <b>"}}'
check "caption is trimmed" posted '[![LGTM](' RESP='{"image":{"id":"ok1","caption":"猫 LGTM 犬"}}'
check "base-url must be https" skipped '' BASE_URL=http://example.com
check "base-url without path" skipped '' BASE_URL=https://example.com/x
check "once-per-pr off" posted '' EXISTING=1 ONCE_PER_PR=false
check "other event" skipped '' GITHUB_EVENT_NAME=issue_comment

event commented User "" '[]'
check "comment review" skipped ''
event changes_requested User "" '[]'
check "changes requested" skipped ''
event approved Bot "" '[]'
check "bot" skipped ''
check "bot with include-bots" posted '' INCLUDE_BOTS=true
event approved User "Nice ![x](y)" '[]'
check "review has an image" skipped ''
event approved User "<IMG src=x>" '[]'
check "review has an img tag" skipped ''
event approved User "Looks good [skip lgtm]" '[]'
check "skip lgtm in review" skipped ''
event approved User "" '[{"name":"no-lgtm-image"}]'
check "skip label" skipped ''
check "custom skip label" posted '' SKIP_LABEL=quiet

[ "$fails" -eq 0 ] || { echo "$fails failed"; exit 1; }
echo "all passed"
