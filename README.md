# Notion Release Calendar Sync

A Node.js integration that syncs your **Catalog** data source to your **Release Calendar** data source.

What it does:

- when a Catalog item has a `Release Date`, it creates a matching item in Release Calendar
- when that Catalog item's `Release Date` changes, it updates the matching Release Calendar item
- it matches records using a stable `Catalog Page ID` field in Release Calendar instead of brittle title matching
- it can optionally provision missing Release Calendar properties for you

This project is wired around the property names found in your Notion export:

- Catalog title: `Product Name`
- Catalog release date: `Release Date`
- Catalog number: `Catalog Number`
- Catalog primary artist: `Primary Artist(s)`

## Why this shape

Your export shows the **Catalog** schema clearly, but the **Release Calendar** export is basically empty and does not reliably expose the schema. So this project uses the live Notion API for the target side and can auto-create the few columns it needs.

## Required Notion setup

1. Create an internal Notion integration and copy the API key.
2. Share **both** the Catalog database and the Release Calendar database with that integration.
3. Copy the **data source ID** for each database and place them in `.env`.

Notion’s current API separates **databases** from **data sources**, and page creation/querying should target the `data_source_id`. The data source ID can be copied from the database settings in Notion. citeturn2view4turn2view2

## Release Calendar columns used by this app

The app expects these properties on the Release Calendar data source:

- `Name` (title)
- `Release Date` (date)
- `Catalog Page ID` (rich text)
- `Catalog Number` (rich text) — optional but useful
- `Primary Artist(s)` (rich text) — optional but useful
- `Catalog URL` (url) — optional but useful

If `AUTO_PROVISION_RELEASE_CALENDAR_SCHEMA=true`, the app will add any missing non-title properties through the Notion API before syncing.

## Install

```bash
npm install
cp .env.example .env
```

Then fill in `.env`.

## Run a one-shot sync

```bash
npm run sync
```

Good for bootstrapping or cron.

## Run the webhook server

```bash
npm run webhook
```

Then expose it publicly with something like ngrok or Cloudflare Tunnel and paste the URL into your Notion integration webhook settings.

Example public URL:

```text
https://your-domain.example.com/webhooks/notion
```

### Webhook verification

When you create the webhook subscription, Notion sends a one-time POST containing a `verification_token`. Paste that token into the Notion UI to verify the subscription, and store the same token as `NOTION_WEBHOOK_VERIFICATION_TOKEN` so later webhook payloads can be validated with the `X-Notion-Signature` HMAC signature. citeturn4view3turn4view2

### Which webhook events to subscribe to

Subscribe to at least:

- `page.created`
- `page.properties_updated`
- `database.content_updated` or `data_source.content_updated`

Notion webhook events are signals, not full state dumps, so this app simply runs a sync after receiving a valid event. That is the boring, reliable choice. citeturn2view5turn1search5

## Commands

```bash
npm run doctor   # validate config and print detected schemas
npm run sync     # one-shot sync
npm run webhook  # start webhook server
```

## Behavior notes

- New Catalog items with a `Release Date` create Release Calendar items.
- Updated Catalog `Release Date` values update the matching Release Calendar item.
- Matching uses `Catalog Page ID` on the Release Calendar row.
- If `ARCHIVE_CALENDAR_ITEM_IF_RELEASE_DATE_REMOVED=true`, calendar items whose source Catalog row no longer has a release date are archived.
- Title changes in Catalog also propagate to Release Calendar.

## Deployment ideas

- cheap VPS + `systemd`
- Railway / Render / Fly.io
- Docker container in whatever stack you already use
- cron job for `npm run sync` if you do not care about real-time updates

## Notes on the Notion API this project uses

- Query rows from a data source with `query a data source`. citeturn2view0
- Create rows as pages under a data source with `create a page`. citeturn2view1turn2view4
- Inspect schema with `retrieve a data source`. citeturn2view2
- Add missing Release Calendar columns with `update a data source`. citeturn3view0turn5search1
- Respect rate limits; Notion documents an average of 3 requests per second per integration. citeturn1search15
