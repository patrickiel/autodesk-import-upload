# autodesk-import-upload

Private upload of test files for
[solidcraft-autodesk-import](https://github.com/patrickiel/solidcraft-autodesk-import):
https://autodesk-import-upload.oapp.workers.dev

A Cloudflare Worker (`src/`) in front of the private R2 bucket `autodesk-import-uploads`. The
page asks for the file, the issue number, the terms (testing only, or also a public fixture),
a name for credit, a note, and the rights confirmation; the visitor gets a receipt to mention
in the issue.

## How it stays safe

- The bucket has no public access and no custom domain; the Worker has no route that reads a
  file back. Only the owner's `wrangler` login fetches files.
- Starting an upload needs a Turnstile pass (action `upload`, this hostname) and is limited to
  5 a minute per IP address. The rest of the upload carries a session token signed with
  `TOKEN_KEY` (24 h) that names the one object it may write and its size; each part's size is
  checked, the finished object must have the size announced at the start, or it is deleted.
- Only CAD and archive extensions; 2 GiB a file (`MAX_FILE_BYTES`); no new upload once the
  bucket holds 8 GiB (`MAX_TOTAL_BYTES`, below R2's free 10 GB).
- Lifecycle rule `expire-90d`: files are deleted after 90 days, unfinished uploads after 1 day.
  Move a file into the importer's corpus well before that.
- Object keys are made by the Worker (`DATE/RECEIPT-NAME`), never taken from the visitor.
- The page has a strict CSP (scripts only from itself and Turnstile) and `noindex`.

## Owner's commands

```sh
export ADMIN_TOKEN=$(cat ~/.config/autodesk-import-upload/admin-token)
pnpm uploads list                 # what arrived: key, size, issue, terms, credit, note
pnpm uploads get KEY [DIR]        # download (default downloads/, git-ignored)
pnpm uploads delete KEY
```

A file for the importer goes to that repo's `corpus/fusion/files/` or
`corpus/inventor/files/` with its entry in the corpus `sources.json`, then is deleted here.

## Development

```sh
pnpm install
pnpm check                        # generated binding types + tsc
pnpm dev                          # wrangler dev; .dev.vars holds Turnstile's always-pass test secret
node scripts/smoke.ts             # end-to-end against wrangler dev (also run after a change)
pnpm deploy
```

`.dev.vars` (git-ignored) for local work:

```
TURNSTILE_SECRET=1x0000000000000000000000000000000AA
TOKEN_KEY=local-dev-key
ADMIN_TOKEN=local-admin
```

Production secrets (`wrangler secret put NAME`): `TURNSTILE_SECRET` (the widget
`autodesk-import-upload`), `TOKEN_KEY` (random; replacing it ends open sessions), `ADMIN_TOKEN`
(kept in `~/.config/autodesk-import-upload/admin-token`). The Turnstile always-pass test key is
accepted on `localhost` only.
