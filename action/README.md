# lgtmkit GitHub Action

Post an LGTM image on a pull request when someone approves it. Add one workflow file and every approval on the repository comes with a picture.

[![LGTM](https://lgtmkit.com/i/WdP6FNLNVJ.webp)](https://lgtmkit.com/p/WdP6FNLNVJ)

日本語の説明: [lgtmkit.com/docs/github-action](https://lgtmkit.com/docs/github-action)

## Usage

`.github/workflows/lgtm.yml`:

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

`v1` moves to the latest 1.x release. If your organization requires pinning to a commit SHA, use the SHA shown on the [releases page](https://github.com/j19015/lgtmkit-action/releases) (for example `j19015/lgtmkit-action@<sha> # v1.1.1`).

The source lives in [j19015/lgtmkit](https://github.com/j19015/lgtmkit/tree/main/action) and is copied to [j19015/lgtmkit-action](https://github.com/j19015/lgtmkit-action) for the GitHub Marketplace. Both run the same files; `j19015/lgtmkit/action@action-v*` keeps working.

**Works for teams, not for fork-based open source.** On pull requests from forks GitHub gives the workflow a read-only token, so nothing can be posted.

## Options

All optional.

| Input | Default | What it does |
| --- | --- | --- |
| `source` | `commons` | `commons`: only Wikimedia Commons photos (CC0, public domain, CC BY; licenses checked on the server). `all`: also reviewed user uploads. |
| `skip-label` | `no-lgtm-image` | Do nothing on pull requests with this label. |
| `include-bots` | `false` | Also react when a bot approves. GitHub does not start workflows for approvals made with a workflow's `GITHUB_TOKEN`, so AI reviewers only trigger this when they approve with a GitHub App or another token. |
| `once-per-pr` | `true` | At most one image per pull request. |
| `footer` | `true` | A small "Image from lgtmkit" line under the image. |
| `language` | `en` | Language of that line: `en` or `ja`. |
| `base-url` | `https://lgtmkit.com` | Where to get images from. |

If the reviewer already put an image in the review, or wrote `[skip lgtm]` in it, nothing is posted. Editing a review does not post again.

## Before you allow it in your organization

- **Permissions**: `pull-requests: write` only. It does not check out the pull request's code and does not use `pull_request_target`.
- **What runs**: a composite action of about 100 lines of bash using `curl`, `jq` and `gh` ([post.sh](https://github.com/j19015/lgtmkit-action/blob/main/post.sh)). No other actions, no npm packages.
- **Network**: one `GET https://lgtmkit.com/api/images/random?source=commons`. Your repository name, pull request content and token are never sent; lgtmkit only sees the runner's IP address and the `lgtmkit-action` User-Agent.
- **What lgtmkit stores**: nothing. IP addresses are not stored (rate limiting uses a salted hash).
- **Images in the pull request**: GitHub shows them through its image proxy (camo), so viewers' IP addresses and referrers do not reach lgtmkit. Every image links to its credit page.
- **Removed images**: if an image is taken down (for example after reports), comments that used it show a broken image.
- **Stopping it**: add the `no-lgtm-image` label to a pull request, write `[skip lgtm]` in the review, or delete the workflow file. Posted comments carry `<!-- lgtmkit-action -->` so you can find them later.
- **Failures**: if lgtmkit is unreachable or the comment cannot be posted, the step still succeeds and writes the reason as a notice.
- **Runners**: needs `bash`, `curl`, `jq` and `gh` (all on GitHub-hosted runners). Works on GHE.com too. On GitHub Enterprise Server, actions from github.com need GitHub Connect to be enabled.

## License

MIT. Photos keep their own licenses; see each image's page.
