// The site's own address, for auth email links and share-image URLs.
// On Vercel it falls back to the project's production domain, so a deploy works
// without setting NEXT_PUBLIC_SITE_URL by hand.
export function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}
