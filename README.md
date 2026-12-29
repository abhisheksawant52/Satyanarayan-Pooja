# Godrej Nest Satyanarayan Pooja 2027

The homepage is the English Godrej Nest Satyanarayan Pooja event page for 26 January 2027, with devotional artwork, gentle animations, and reduced-motion support. The supplied raga starts at 27 seconds when the browser permits autoplay; otherwise visitors can start it with the music button. Register links open the separate `/pooja-register.html` page with the QR and RSVP form. The event page shows the 7th Floor Podium Lawn venue, dinner between A and B Wing, the ₹1,200 family contribution for up to four people, and an additional ₹200 per person. Event time is marked “To be announced.”

Pooja registrations are stored separately from the prior Christmas data in `public.godrej_nest_pooja_2027_registrations`. The form collects the primary registrant's full name, wing, flat number, one family WhatsApp number, four included members plus any additional members, and either a transaction/reference ID or the payment date and time. The server calculates the amount; the browser cannot set it. No registration or Christmas data is deleted by the Pooja migration.

Open `/pooja-admin.html` and sign in with `ADMIN_PASSWORD` to review payments. Approving a payment issues one unique family dinner coupon; rejecting it does not. Open the prefilled WhatsApp message, send it manually, then return to the dashboard and mark the coupon sent. WhatsApp delivery is not detectable by the site.

## Run locally

1. In the connected Supabase project, run `supabase/pooja_2027.sql` in the SQL Editor.
2. Copy `.env.example` to `.env` and set `ADMIN_PASSWORD`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY`. Keep the service-role key server-only and do not commit it.
3. Run `npm start` and open `http://localhost:3000`.

The payment QR image is `satyanarayan-pooja-payment-qr.jpeg`. The Pooja illustrations are SVGs, so they remain sharp at 8K and larger sizes. Public image generation was unavailable in the current Vercel AI Gateway account, so no generated raster artwork was added.

Existing Christmas registration and Secret Santa tables, APIs, and admin files are retained; they are not used by the new homepage.

On Vercel, configure `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` as private server environment variables before accepting registrations. Run the SQL migration against that same Supabase project first.

`vercel.json` explicitly builds the `/api` handlers as Node functions and publishes the Pooja pages and their assets as static files. Keep the Vercel project root set to this repository root and redeploy after changing this configuration.
