import { site } from "@/lib/site";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const POSTCODE_RE = /^(GIR\s?0AA|[A-Z]{1,2}\d{1,2}[A-Z]?\s*\d[A-Z]{2})$/;

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; errors: string[] };

export function clampInt(value: string | undefined, max = 4) {
  const n = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(max, n);
}

function clean(value: unknown) {
  return String(value ?? "").trim();
}

function fail<T>(...errors: string[]): ValidationResult<T> {
  return { ok: false, errors };
}

function validEmail(email: string) {
  return EMAIL_RE.test(email) && email.length <= 254;
}

function validPhone(phone: string) {
  return phone.replace(/\D+/g, "").length >= 7 && phone.length <= 30;
}

export function isSpamSubmission(honeypot: string) {
  return honeypot.trim().length > 0;
}

export function validateWaitlist(input: { email: string; postcode: string }) {
  const email = clean(input.email).toLowerCase();
  const postcode = clean(input.postcode).toUpperCase();

  if (!validEmail(email)) return fail<{ email: string; postcode: string }>("Invalid email");
  if (!POSTCODE_RE.test(postcode)) return fail<{ email: string; postcode: string }>("Invalid postcode");

  return { ok: true, data: { email, postcode } };
}

export type BookingSubmission = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  notes: string;
  postcode: string;
  bins: { general: number; recycling: number; garden: number; food: number };
  totalBins: number;
  totalPerClean: number;
};

export function validateBooking(input: {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  notes: string;
  postcode: string;
  general: string;
  recycling: string;
  garden: string;
  food: string;
}): ValidationResult<BookingSubmission> {
  const firstName = clean(input.firstName);
  const lastName = clean(input.lastName);
  const email = clean(input.email).toLowerCase();
  const phone = clean(input.phone);
  const address = clean(input.address);
  const notes = clean(input.notes);
  const postcode = clean(input.postcode).toUpperCase();

  const bins = {
    general: clampInt(input.general),
    recycling: clampInt(input.recycling),
    garden: clampInt(input.garden),
    food: clampInt(input.food),
  };

  const totalBins = bins.general + bins.recycling + bins.garden + bins.food;

  const errors: string[] = [];
  if (firstName.length < 2 || firstName.length > 60) errors.push("Invalid first name");
  if (lastName.length < 2 || lastName.length > 60) errors.push("Invalid last name");
  if (!validEmail(email)) errors.push("Invalid email");
  if (!validPhone(phone)) errors.push("Invalid phone");
  if (address.length < 8 || address.length > 220) errors.push("Invalid address");
  if (notes.length > 500) errors.push("Notes too long");
  if (!POSTCODE_RE.test(postcode)) errors.push("Invalid postcode");
  if (totalBins < 1) errors.push("At least one bin is required");
  if (totalBins > site.pricing.maxBins) errors.push("Too many bins for online booking");

  if (errors.length) return fail(...errors);

  return {
    ok: true,
    data: {
      firstName,
      lastName,
      email,
      phone,
      address,
      notes,
      postcode,
      bins,
      totalBins,
      totalPerClean: totalBins * site.pricing.perBin,
    },
  };
}

export type ContactSubmission = {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
};

export function validateContact(input: ContactSubmission): ValidationResult<ContactSubmission> {
  const data: ContactSubmission = {
    name: clean(input.name),
    email: clean(input.email).toLowerCase(),
    phone: clean(input.phone),
    subject: clean(input.subject),
    message: clean(input.message),
  };

  const errors: string[] = [];
  if (data.name.length < 2 || data.name.length > 80) errors.push("Invalid name");
  if (!validEmail(data.email)) errors.push("Invalid email");
  if (data.phone && !validPhone(data.phone)) errors.push("Invalid phone");
  if (data.subject.length < 2 || data.subject.length > 100) errors.push("Invalid subject");
  if (data.message.length < 8 || data.message.length > 2000) errors.push("Invalid message");

  if (errors.length) return fail(...errors);
  return { ok: true, data };
}

export type CommercialSubmission = {
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  address: string;
  binSummary: string;
  frequency: string;
  notes: string;
};

export function validateCommercial(
  input: CommercialSubmission,
): ValidationResult<CommercialSubmission> {
  const data: CommercialSubmission = {
    businessName: clean(input.businessName),
    contactName: clean(input.contactName),
    email: clean(input.email).toLowerCase(),
    phone: clean(input.phone),
    address: clean(input.address),
    binSummary: clean(input.binSummary),
    frequency: clean(input.frequency),
    notes: clean(input.notes),
  };

  const errors: string[] = [];
  if (data.businessName.length < 2 || data.businessName.length > 120) errors.push("Invalid business name");
  if (data.contactName.length < 2 || data.contactName.length > 80) errors.push("Invalid contact name");
  if (!validEmail(data.email)) errors.push("Invalid email");
  if (!validPhone(data.phone)) errors.push("Invalid phone");
  if (data.address.length < 8 || data.address.length > 220) errors.push("Invalid address");
  if (data.binSummary.length < 3 || data.binSummary.length > 300) errors.push("Invalid bin summary");
  if (data.frequency.length < 2 || data.frequency.length > 80) errors.push("Invalid frequency");
  if (data.notes.length > 1200) errors.push("Notes too long");

  if (errors.length) return fail(...errors);
  return { ok: true, data };
}
