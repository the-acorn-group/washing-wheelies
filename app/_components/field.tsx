type Props = {
  id: string;
  name: string;
  label: string;
  type?: React.HTMLInputTypeAttribute;
  autoComplete?: string;
  required?: boolean;
  defaultValue?: string;
  placeholder?: string;
  /** Helper text shown under the input. */
  hint?: string;
  /** Validation message from a failed submit, if any. */
  error?: string;
};

export function Field({
  id,
  name,
  label,
  type = "text",
  autoComplete,
  required = false,
  defaultValue,
  placeholder,
  hint,
  error,
}: Props) {
  return (
    <div>
      <label htmlFor={id} className="block text-[14px] font-medium text-(--brand-forest-deep)/70 mb-2">
        {label}
        {!required && <span className="font-normal text-(--brand-forest-deep)/50"> (optional)</span>}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        required={required}
        defaultValue={defaultValue}
        placeholder={placeholder}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`w-full rounded-md border px-3.5 py-3 text-[15px] outline-none bg-white ${
          error
            ? "border-red-600 focus:border-red-700"
            : "border-black/20 focus:border-(--brand-forest-deep)"
        }`}
      />
      {hint && !error && (
        <p className="mt-1.5 text-[12.5px] text-(--brand-forest-deep)/55">{hint}</p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-[13px] text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
