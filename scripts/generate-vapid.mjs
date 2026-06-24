// Generate a VAPID key pair for web-push notifications.
// Usage: npm run vapid
import webpush from "web-push";

const keys = webpush.generateVAPIDKeys();
console.log("\nAdd these to your environment (Vercel project settings / .env.local):\n");
console.log(`NEXT_PUBLIC_VAPID_PUBLIC_KEY=${keys.publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${keys.privateKey}`);
console.log(`VAPID_SUBJECT=mailto:you@example.com`);
console.log("");
