// Shared field styles for the admin auth screens (login, forgot, reset).
// 16px inputs so iOS Safari never zooms a focused field.

export const authLabelClass =
  "block text-[14px] font-medium text-(--brand-forest-deep)/70 mb-2";

export const authInputClass =
  "w-full rounded-xl border border-black/15 px-4 py-3.5 text-[16px] outline-none focus:border-(--brand-forest-deep) focus:ring-2 focus:ring-(--brand-forest-deep)/15 bg-(--brand-cream-soft)/40";

export const authButtonClass =
  "w-full rounded-xl bg-(--brand-forest-deep) text-white px-6 py-3.5 text-[16px] font-medium hover:bg-black disabled:opacity-60 transition-opacity";

export const authErrorClass =
  "rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[14px] text-rose-900";

export const authCardClass = "mt-7 rounded-2xl border border-black/10 bg-white p-5 shadow-sm";
