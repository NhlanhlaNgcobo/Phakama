# Zivuse

Zivuse is a focused v1 SaaS for South African job seekers. A user signs up, saves one base CV, queues a generation job for selected roles, and downloads a durable application pack with tailored resumes, cover letters, and matched jobs.

## Stack

- Next.js 14 App Router
- Firebase Authentication
- Firestore
- Firebase Storage
- Anthropic for document generation
- SerpApi for job discovery
- PayFast for billing

## Local setup

1. Copy `.env.example` to `.env.local`.
2. Fill in the Firebase, Anthropic, SerpApi, and PayFast variables.
3. Install dependencies with `npm install`.
4. Run `npm run dev`.

## Required environment variables

### Public Firebase client config

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

### Firebase Admin SDK

- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`
- `FIREBASE_STORAGE_BUCKET`

### Product integrations

- `ANTHROPIC_API_KEY`
- `SERPAPI_KEY`
- `PAYFAST_MERCHANT_ID`
- `PAYFAST_MERCHANT_KEY`
- `PAYFAST_PASSPHRASE`
- `PAYFAST_MODE`
- `NEXT_PUBLIC_APP_URL`

## Scripts

- `npm run dev`
- `npm run lint`
- `npm run typecheck`
- `npm run build`

## Production notes

- Default production domain is `https://zivuse.co.za` unless you choose a different public domain later.
- Use PayFast ITN as the source of truth for plan activation.
- Keep Firebase Admin secrets server-side only.
- Deploy Firestore and Storage rules before exposing the app.
- Generation ZIP files are uploaded to Firebase Storage and returned through signed URLs.
- A one-click demo workspace is available outside production by default, or in production when `DEMO_ACCOUNT_ENABLED=true`.
