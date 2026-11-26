<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/c0c298d3-eaba-482a-8f96-86af33840ff3

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` plus `VITE_SUPABASE_ANON_KEY` from the Supabase project's API settings. These are public client values; never use the service-role key here.
3. Optionally set `VITE_API_BASE_URL` to the Spring Boot API URL (defaults to `http://localhost:8081`).
4. Configure Supabase **Authentication → Providers → Email** to require email confirmation. Set the confirmation email template to display the OTP token with `{{ .Token }}`; the registration screen expects a six-digit code.
5. Run the app:
   `npm run dev`

The frontend stores and refreshes the Supabase Auth session, then sends its access token to Spring as a Bearer token. Supabase database credentials belong only in the backend environment. See [the backend Supabase setup](../backend/README.md#supabase-postgresql).
