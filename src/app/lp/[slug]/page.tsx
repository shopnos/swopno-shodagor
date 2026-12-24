import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminServices } from "@/lib/server/firebase-admin";
import { readPageBuilderSettings } from "@/lib/server/page-builder-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export default async function ProductLandingPublicPage({ params }: PageProps) {
  const { slug: rawSlug } = await params;
  let slug = rawSlug;
  try {
    slug = decodeURIComponent(rawSlug);
  } catch {
    slug = rawSlug;
  }

  const { db } = getAdminServices();
  const settings = await readPageBuilderSettings(db);
  const page = settings.landingPages.find(
    (item) => item.published && item.slug === slug
  );

  if (!page) {
    notFound();
  }

  const targetHref = page.productSlug
    ? `/products/${encodeURIComponent(page.productSlug)}`
    : page.productId
      ? `/products/${encodeURIComponent(page.productId)}`
      : "/products";

  return (
    <main
      className="min-h-[70vh] px-4 py-10 sm:py-14"
      style={{ backgroundColor: page.bgColor }}
    >
      <section className="mx-auto max-w-4xl overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm">
        <div
          className="px-6 py-10 text-white sm:px-10 sm:py-12"
          style={{ backgroundColor: page.accentColor }}
        >
          <p className="text-xs font-bold uppercase tracking-wider text-white/80">
            বিশেষ অফার
          </p>
          <h1 className="mt-2 text-2xl font-extrabold leading-tight sm:text-4xl">
            {page.headline}
          </h1>
          {page.description ? (
            <p className="mt-4 max-w-2xl whitespace-pre-line text-sm leading-6 text-white/95 sm:text-base">
              {page.description}
            </p>
          ) : null}
          <div className="mt-6">
            <Link
              href={targetHref}
              className="inline-flex items-center justify-center rounded-xl bg-white px-6 py-3 text-sm font-extrabold shadow-sm transition hover:bg-white/90"
              style={{ color: page.accentColor }}
            >
              {page.ctaLabel || "এখনই অর্ডার করুন"}
            </Link>
          </div>
        </div>

        <div className="px-6 py-8 sm:px-10">
          {page.highlights.length > 0 ? (
            <div>
              <h2 className="text-lg font-bold text-[#1e2d26]">মূল বৈশিষ্ট্য</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {page.highlights.map((item, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-2.5 rounded-xl border border-black/5 bg-[#faf9f6] p-3.5 text-sm text-[#22302a]"
                  >
                    <span
                      className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                      style={{ backgroundColor: page.accentColor }}
                    >
                      ✓
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-black/10 pt-6">
            <p className="text-xs text-[#5c6861]">
              {page.productId
                ? `প্রোডাক্ট ID: ${page.productId}`
                : "বিস্তারিত দেখতে নিচের বাটনে ক্লিক করুন।"}
            </p>
            <Link
              href={targetHref}
              className="inline-flex items-center justify-center rounded-xl px-6 py-3 text-sm font-bold text-white transition hover:opacity-90"
              style={{ backgroundColor: page.accentColor }}
            >
              {page.ctaLabel || "এখনই অর্ডার করুন"}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
