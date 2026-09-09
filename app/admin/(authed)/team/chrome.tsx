// Static, so loading.tsx renders the real thing rather than a grey bar.
export function TeamHeader() {
  return (
    <div>
      <h1 className="text-[1.5rem] leading-tight font-semibold tracking-tight">Team</h1>
      <p className="mt-1.5 text-[14.5px] text-(--brand-forest-deep)/70">
        Everyone here can log in to the admin and manage customers.
      </p>
    </div>
  );
}
