import { describe, expect, it } from "vitest";
import {
  isSpamSubmission,
  validateBooking,
  validateCommercial,
  validateContact,
  validateWaitlist,
} from "@/lib/submissions";

describe("isSpamSubmission", () => {
  it("flags honeypot values", () => {
    expect(isSpamSubmission("https://spam.example")).toBe(true);
  });

  it("allows normal submissions", () => {
    expect(isSpamSubmission("")).toBe(false);
  });
});

describe("validateWaitlist", () => {
  it("accepts valid waitlist data", () => {
    const result = validateWaitlist({ email: "hello@example.com", postcode: "RG4 7AA" });
    expect(result.ok).toBe(true);
  });

  it("rejects invalid email", () => {
    const result = validateWaitlist({ email: "bad", postcode: "RG4 7AA" });
    expect(result.ok).toBe(false);
  });
});

describe("validateBooking", () => {
  const base = {
    firstName: "Ellie",
    lastName: "West",
    email: "ellie@example.com",
    phone: "07700111222",
    address: "1 Example Street, Reading",
    notes: "",
    postcode: "RG4 7AA",
    general: "1",
    recycling: "1",
    garden: "0",
    food: "0",
  };

  it("accepts valid booking", () => {
    const result = validateBooking(base);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.totalBins).toBe(2);
      expect(result.data.totalPerClean).toBe(10);
    }
  });

  it("rejects too many bins", () => {
    const result = validateBooking({ ...base, general: "3", recycling: "2" });
    expect(result.ok).toBe(false);
  });
});

describe("validateContact", () => {
  it("accepts valid contact message", () => {
    const result = validateContact({
      name: "Alex",
      email: "alex@example.com",
      phone: "07700999000",
      subject: "General enquiry",
      message: "Can you cover my postcode next month?",
    });
    expect(result.ok).toBe(true);
  });

  it("rejects short messages", () => {
    const result = validateContact({
      name: "Alex",
      email: "alex@example.com",
      phone: "",
      subject: "General enquiry",
      message: "Hi",
    });
    expect(result.ok).toBe(false);
  });
});

describe("validateCommercial", () => {
  it("accepts valid commercial enquiry", () => {
    const result = validateCommercial({
      businessName: "Cafe Test",
      contactName: "Jamie",
      email: "jamie@cafetest.co.uk",
      phone: "02070001111",
      address: "12 Station Road, Reading",
      binSummary: "2x 1100L eurobins",
      frequency: "Weekly",
      notes: "Rear access after 6pm",
    });
    expect(result.ok).toBe(true);
  });

  it("rejects incomplete commercial enquiry", () => {
    const result = validateCommercial({
      businessName: "",
      contactName: "",
      email: "bad",
      phone: "1",
      address: "",
      binSummary: "",
      frequency: "",
      notes: "",
    });
    expect(result.ok).toBe(false);
  });
});
