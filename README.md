# EV Range Tracker

A simple personal PWA to check whether your BYD's **estimated range** matches the
distance you **actually drive**. Take a daily photo of your dashboard — the app
reads the battery %, estimated range, and odometer, and over time tells you how
optimistic (or pessimistic) the dashboard estimate is.

Built with Next.js, deploys to Vercel, stores everything in Vercel Blob, and uses
Claude vision to read the dashboard automatically.

## How it works

Each day you snap the dashboard. For every consecutive pair of readings the app
computes:

- **actual** distance per 1% battery = `(odo₂ − odo₁) / (battery₁ − battery₂)`
- **predicted** distance per 1% = `estimatedRange₁ / battery₁` (what the dashboard implied)
- **accuracy ratio** = actual ÷ predicted

After ~15 driving intervals it reports the average accuracy, the day-to-day spread,
a 95% confidence interval, and a predicted-vs-actual chart. Verdict example:
_"Your dashboard over-estimates range by ~8% on average, and is fairly consistent."_

The ratio is unit-independent, so km vs mi is only a display label.

## Features

- 📸 Camera capture with **Claude-powered OCR** of battery %, range, odometer (always editable)
- ☁️ Cloud-synced storage via **Vercel Blob** (photos + readings) — no database to manage
- 📊 Statistics screen with verdict, confidence interval, and chart
- 🔔 Daily morning **push reminder** (web push + Vercel Cron)
- 📱 Installable PWA — Add to Home Screen, runs full-screen
- ⬇️ JSON export of your readings

## Deploy (get it on your iPhone)

1. **Push this repo** and import it into [Vercel](https://vercel.com/new).
2. **Add Blob storage:** Vercel project → Storage → Create → Blob. This auto-sets
   `BLOB_READ_WRITE_TOKEN`.
3. **Add your Anthropic key:** project → Settings → Environment Variables →
   `ANTHROPIC_API_KEY` (from https://console.anthropic.com/). Optionally set
   `ANTHROPIC_MODEL` (defaults to `claude-opus-4-8`).
4. **Enable daily reminders (optional):**
   - Run `npm run vapid` and add the printed `NEXT_PUBLIC_VAPID_PUBLIC_KEY`,
     `VAPID_PRIVATE_KEY`, and `VAPID_SUBJECT` env vars.
   - The cron in `vercel.json` fires `/api/cron/reminder` daily at **07:00 UTC**.
     Change the `schedule` to your timezone (cron is always UTC). Vercel sets
     `CRON_SECRET` automatically to protect the endpoint.
5. **Deploy.** Open the URL on your iPhone in Safari → Share → **Add to Home
   Screen**. Launch from the icon, then enable reminders in Settings.

## Local development

```bash
cp .env.example .env.local   # fill in ANTHROPIC_API_KEY and BLOB_READ_WRITE_TOKEN
npm install
npm run dev
```

Without `BLOB_READ_WRITE_TOKEN` the app runs but can't save (it tells you so).
Without `ANTHROPIC_API_KEY` the camera still works — you just type the numbers in.

## Privacy note

Blob objects are stored with public-but-unguessable URLs. The data (your car's
battery/range/odometer) isn't sensitive, but if you'd prefer it fully private,
that's a future enhancement (signed URLs or a private store).
