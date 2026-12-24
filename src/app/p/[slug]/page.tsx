import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminServices } from "@/lib/server/firebase-admin";
import { readPageBuilderSettings } from "@/lib/server/page-builder-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export default async function CustomPublicPage({ params }: PageProps) {
  const { slug: rawSlug } = await params;
  let slug = rawSlug;
  try {
    slug = decodeURIComponent(rawSlug);
  } catch {
    slug = rawSlug;
  }

  const { db } = getAdminServices();
  const settings = await readPageBuilderSettings(db);
  const page = settings.customPages.find(
    (item) => item.published && item.slug === slug
  );

  if (!page) {
    notFound();
  }

  const paragraphs = page.body
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  const isExternalCta =
    page.ctaHref.startsWith("http://") ||
    page.ctaHref.startsWith("https://") ||
    page.ctaHref.startsWith("mailto:") ||
    page.ctaHref.startsWith("tel:");

  return (
    <main
      className="min-h-[70vh] px-4 py-10 sm:py-14"
      style={{ backgroundColor: page.bgColor }}
    >
      <article className="mx-auto max-w-3xl overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm">
        <div
          className="px-6 py-8 text-white sm:px-10 sm:py-10"
          style={{ backgroundColor: page.accentColor }}
        >
          <h1 className="text-2xl font-extrabold leading-tight sm:text-4xl">
            {page.title}
          </h1>
          {page.subtitle ? (
            <p className="mt-3 text-sm leading-6 text-white/90 sm:text-base">
              {page.subtitle}
            </p>
          ) : null}
        </div>

        <div className="space-y-5 px-6 py-8 text-[15px] leading-7 text-[#22302a] sm:px-10">
          {paragraphs.length > 0 ? (
            paragraphs.map((paragraph, index) => (
              <p key={index} className="whitespace-pre-line">
                {paragraph}
              </p>
            ))
          ) : (
            <p className="text-sm text-[#5c6861]">
              এই পেজে এখনো বিস্তারিত লেখা যুক্ত করা হয়নি।
            </p>
          )}

          {page.ctaLabel && page.ctaHref ? (
            <div className="pt-4">
              {isExternalCta ? (
                <a
                  href={page.ctaHref}
                  className="inline-flex items-center justify-center rounded-xl px-6 py-3 text-sm font-bold text-white transition hover:opacity-90"
                  style={{ backgroundColor: page.accentColor }}
                >
                  {page.ctaLabel}
                </a>
              ) : (
                <Link
                  href={page.ctaHref}
                  className="inline-flex items-center justify-center rounded-xl px-6 py-3 text-sm font-bold text-white transition hover:opacity-90"
                  style={{ backgroundColor: page.accentColor }}
                >
                  {page.ctaLabel}
                </Link>
              )}
            </div>
          ) : null}
        </div>
      </article>
    </main>
  );
}
