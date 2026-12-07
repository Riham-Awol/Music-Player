export default function robots() {
  const base = process.env.APP_URL || "http://localhost:3000";
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/profile", "/playlists", "/library", "/favorites", "/recent", "/reset-password"] }],
    sitemap: `${base}/sitemap.xml`,
  };
}
