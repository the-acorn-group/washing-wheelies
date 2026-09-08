import { site } from "@/lib/site";

export const metadata = { title: "Link expired" };

// Where /book/resume sends a link it can no longer honour. See that route for
// why the notice lives on its own page.
export default function ResumeExpired() {
  return (
    <main className="flex-1">
      <div className="mx-auto max-w-xl px-5 py-12 md:py-16">
        <h1 className="text-[1.9rem] md:text-[2.3rem] leading-tight font-semibold tracking-tight">
          That link has expired
        </h1>
        <p className="mt-3 text-[16px] text-(--brand-forest-deep)/75">
          Resume links last 30 days. Pop your postcode in again and it only takes a minute, or give
          us a ring and we&rsquo;ll sort it over the phone.
        </p>

        <form action="/book" method="get" className="mt-7 max-w-md">
          <label
            htmlFor="postcode"
            className="block text-[14px] font-medium text-(--brand-forest-deep)/70 mb-2"
          >
            Your postcode
          </label>
          <div className="flex shadow-sm">
            <input
              id="postcode"
              name="postcode"
              placeholder="e.g. RG4 7AA"
              autoComplete="postal-code"
              spellCheck={false}
              required
              className="flex-1 border border-black/20 rounded-l-md px-3.5 py-3.5 text-[16px] outline-none focus:border-(--brand-forest-deep) bg-white"
            />
            <button
              type="submit"
              className="rounded-r-md bg-(--brand-forest-deep) text-white px-6 py-3.5 text-[15px] font-medium hover:bg-black"
            >
              Start again <span aria-hidden>→</span>
            </button>
          </div>
          <p className="mt-2.5 text-[13.5px] text-(--brand-forest-deep)/55">
            Or call us on{" "}
            <a href={site.phoneHref} className="underline">
              {site.phone}
            </a>
            , {site.hours}.
          </p>
        </form>
      </div>
    </main>
  );
}
