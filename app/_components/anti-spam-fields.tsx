export function AntiSpamFields() {
  return (
    <div className="sr-only" aria-hidden>
      <label htmlFor="website">Website</label>
      <input id="website" name="website" tabIndex={-1} autoComplete="off" />
    </div>
  );
}
