This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Push notifications

Admins send them from **Admin → Notifications**. Visitors opt in with "Get notifications" in the footer or mobile menu. On iPhone and iPad the app must be added to the Home Screen first.

1. In the [Firebase Console](https://console.firebase.google.com), create a project and add a Web app.
2. Copy the web config from Project settings → General.
3. Generate a key pair in Project settings → Cloud Messaging → Web Push certificates.
4. Generate a private key in Project settings → Service accounts. Never commit that file.
5. In [Google Cloud IAM](https://console.cloud.google.com/iam-admin/iam), give the `firebase-adminsdk` service account the extra role **Firebase Cloud Messaging API Admin** (`roles/firebasecloudmessaging.admin`). Its default role can send messages but cannot subscribe devices.
6. Add these to `.env` and to the hosting provider's environment variables, then rebuild:

```bash
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
NEXT_PUBLIC_FIREBASE_VAPID_KEY=
FIREBASE_CLIENT_EMAIL=   # client_email from the service account file
FIREBASE_PRIVATE_KEY=""  # private_key from the service account file, keep the \n
```

7. On an existing database, run `prisma/push-device.sql` and then `prisma/guest-orders-and-options.sql`, once each. They link devices to accounts and guests, and save the chosen colour and size on orders. Then run `prisma/app-installs.sql` once, for the list under Admin → App installs.

New orders, customer cancellations and contact messages notify admins only. Order status changes and replies notify only that customer: on devices where they are signed in, or on the browser a guest ordered or wrote from (for 30 days).

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
