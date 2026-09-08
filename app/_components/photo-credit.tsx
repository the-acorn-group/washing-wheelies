import type { TownPhoto } from "@/lib/town-photos";

// Attribution line for a town photo. Nearly all of them are CC BY-SA, where
// naming the photographer and linking the licence is a condition of use, not a
// courtesy, so this ships with the image rather than being optional chrome.
const linkClass = "underline underline-offset-2 hover:text-(--brand-forest-deep)/80";

export function PhotoCredit({ photo, className = "" }: { photo: TownPhoto; className?: string }) {
  return (
    <p className={`text-[12px] leading-relaxed text-(--brand-forest-deep)/45 ${className}`}>
      Photo:{" "}
      <a href={photo.sourceUrl} rel="noopener nofollow" target="_blank" className={linkClass}>
        {photo.author}
      </a>{" "}
      / {photo.source},{" "}
      <a href={photo.licenceUrl} rel="license noopener nofollow" target="_blank" className={linkClass}>
        {photo.licence}
      </a>
      , cropped
    </p>
  );
}
