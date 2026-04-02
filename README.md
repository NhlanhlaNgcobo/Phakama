# Phakama App

This is a Next.js 14 project bootstrapped with `create-next-app` using TypeScript, Tailwind CSS, and shadcn/ui.

## Environment Variables

To run this project, you will need to add the following environment variables to your `.env.local` file:

- \`ANTHROPIC_API_KEY\`: Your API key from Anthropic to interact with Claude models.
- \`SUPABASE_URL\`: The base URL for your Supabase project (find it under Project Settings > API).
- \`SUPABASE_ANON_KEY\`: The public anonymous key for your Supabase project (find it under Project Settings > API).
- \`SERPAPI_KEY\`: The secret key for SerpApi to allow web searching capabilities.
- \`PAYFAST_MERCHANT_ID\`: Your unique Payfast Merchant ID provided upon registration.
- \`PAYFAST_MERCHANT_KEY\`: Your unique secret Payfast Merchant Key for authenticating payment requests.
- \`NEXT_PUBLIC_APP_URL\`: The public-facing URL of your deployed application (e.g., \`http://localhost:3000\` or \`https://your-domain.com\`).
