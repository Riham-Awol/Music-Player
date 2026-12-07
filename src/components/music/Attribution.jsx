import { providerLabel } from "@/lib/track";

/** Data-source attribution required/recommended by the providers' terms. */
export default function Attribution({ provider, link, extra }) {
  return (
    <p className="mt-10 text-xs text-subtle">
      Catalog data and previews from{" "}
      {link ? (
        <a href={link} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">
          {providerLabel(provider)}
        </a>
      ) : (
        providerLabel(provider)
      )}
      {extra}. Previews are 30-second clips; full tracks are available on the provider&apos;s service.
    </p>
  );
}
