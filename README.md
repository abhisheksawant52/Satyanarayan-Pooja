# Godrej Nest Satyanarayan Pooja 2027

The website plays the supplied devotional raga on its Pooja and legacy pages. The clip is trimmed to begin at the chosen 27-second point in the source audio, and playback position is carried across page navigation in the same tab. Playback attempts to start automatically and retries after a visitor interaction if the browser blocks audible autoplay. Register links open the separate `/pooja-register.html` page with the scannable QR and RSVP form. The event page shows the 7th Floor Podium Lawn venue, dinner between A and B Wing, the ₹1,200 family contribution for up to four people, and an additional ₹200 per person. Event time is marked “To be announced.”

Pooja registrations are stored separately from the prior Christmas data in `public.godrej_nest_pooja_2027_registrations`. The form collects the primary registrant's full name, wing, flat number, one family WhatsApp number, four included members plus any additional members, and a self-reported payment status and required payment date and time (IST). Only completed payments can be submitted. The team must reconcile each credit against bank records before approval. Multiple families can pay in the same minute. Legacy transaction IDs remain available in admin. The server calculates the amount; the browser cannot set it. Approved dinner coupons display a readable `GN-2027-000001` style serial number and keep using a private link for the coupon details. No registration or Christmas data is deleted by the Pooja migration.

The homepage shows every registered family name and member count so residents can find their entry, along with community-wide totals for verified payments and dinner coupons sent. Individual payment and coupon status, transaction details, wing/flat, and WhatsApp numbers remain available only in the admin area or a private coupon link. The homepage refreshes its roster and totals every minute.

The homepage shows every registered family name and member count so residents can find their entry, along with community-wide totals for verified payments and dinner coupons sent. The public endpoint returns no individual payment or coupon status, transaction reference, wing/flat, or WhatsApp number. Those details remain in the admin area and private coupon flow. The homepage refreshes its roster and totals every minute.

Open `/pooja-admin.html` and sign in with `ADMIN_PASSWORD` to review payments. Admins can edit or delete family registration details; edits update the Supabase row and recalculate the contribution, while deleting a family also revokes its coupon link. Approving a payment issues one unique family dinner coupon and a private view link. Preview the animated coupon, copy its link, or open a prefilled WhatsApp message containing the link; return to the dashboard and mark it sent after sharing.

## Run locally

1. In the connected Supabase project, run `supabase/pooja_2027.sql` in the SQL Editor.
2. Copy `.env.example` to `.env` and set `ADMIN_PASSWORD`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY`. Keep the service-role key server-only and do not commit it.
3. Run `npm start` and open `http://localhost:3000`.

The payment QR image is `satyanarayan-pooja-payment-qr.jpeg`; keep it flat and unmodified so it remains scannable. The hero, invitation, and kalash mark use original 3D-style vector artwork.

Existing Christmas registration and Secret Santa tables, APIs, and admin files are retained; they are not used by the new homepage.

On Vercel, configure `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (or the integration-provided `SUPABASE_SECRET_KEY`) as private server environment variables before accepting registrations. Set `ADMIN_PASSWORD` separately. Run `supabase/pooja_2027.sql` against that same Supabase project after adding coupon links; the migration backfills secure links for already-approved coupons.

`vercel.json` explicitly builds the `/api` handlers as Node functions and publishes the Pooja pages and their assets as static files. Keep the Vercel project root set to this repository root and redeploy after changing this configuration.

### Pooja reporting

Run `supabase/pooja_expenses.sql` once in the Supabase SQL editor before using the shared expense tracker. Deploy with the updated npm dependencies. Expense amounts are stored in paise. Dashboard counts include all registered families, including rejected registrations. Only approved payments count toward the balance. Pending payments are submitted contributions awaiting review. The dashboard refreshes every 30 seconds while visible with no dialog open.

Export Excel downloads all registrations regardless of filters, wing totals, an overview and expenses. Keep the workbook private because it contains contact information. Reminder links open a draft for the selected family. Review it in WhatsApp before sending.

### Voluntary donations

Apply `supabase/pooja_donations.sql` in Supabase before deploying. The Donate button opens `/pooja-donate.html`. Payment options are hidden if the donation table cannot be reached. Rerun the donation migration for existing tables. Approval with a positive dinner count issues a private GND coupon. Confirm the count excludes diners already covered by other coupons. Zero means donation only. For older approved donations use Issue coupon. Preview or share the link via WhatsApp and mark it sent after sending. The same WhatsApp number can donate repeatedly. A matching phone, amount and payment minute is treated as a duplicate.

In Admin, expand Donations and compare each entry against a separate bank credit before approving. Only approved donations increase the available balance. The Excel export contains a private Donations sheet.

### Virtual Aarti and community diyas

Apply `supabase/pooja_diyas.sql` in Supabase and use the existing server environment. The homepage at `/#aarti` requests the shared total every 15 seconds while visible. A random browser key prevents repeated lighting with the same key. Clearing site storage, private browsing or switching devices can create another entry. This is a devotional counter, not a verified attendance count. Offline lighting is local until a successful retry.

The WebGL source is `tools/pooja-thali.mjs`. Bundle it with esbuild using `--bundle --format=esm --minify --outfile=pooja-thali.bundle.js` and retain the Three.js MIT license at the beginning of the bundle.

### Mandir and flower offerings

Run `supabase/pooja_flowers.sql` in Supabase for the shared flower count. The existing diya migration is independent. The Mandir at `/#aarti` uses a pre-rendered shrine image and an interactive 3D thali. Rose, lotus and marigold each count once per browser identifier for the event. Repeated taps replay the visual offering. The total updates every 15 seconds while visible. When offline, tap again after reconnecting to record an offering.
