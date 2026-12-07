export default function sitemap() {
  const base = process.env.APP_URL || "http://localhost:3000";
  return ["", "/explore", "/search"].map((p) => ({ url: `${base}${p}`, changeFrequency: "daily", priority: p ? 0.7 : 1 }));
}
