# leninbuilds-carousels

Public image hosting and the publishing workflow for @leninbuilds.ai Instagram carousels.

## How a post goes out

1. Slides are rendered (1080 x 1350 PNG) and pushed to `posts/<slug>/slide-01.png` …
2. After Lenin approves the preview, `posts/<slug>/publish.json` is pushed:

```json
{"account": "leninbuilds.ai", "approved": true, "caption": "..."}
```

3. The **Publish approved carousels** workflow posts it and commits `posts/<slug>/result.json` with the Instagram link (or the error).

A post is published once: a folder that already has `result.json` is skipped. To retry a failed post, delete its `result.json` and run the workflow again.

## Secret

`META_TOKEN`: Lenin's never-expiring long-lived Meta user token (the workflow looks up the leninbuilds.ai Page token from it) (Settings → Secrets and variables → Actions). It is never stored in files.
