import {
  differenceInLocalDays,
  formatLocalDate,
  isLocalDate,
  parseLocalDate,
} from "./date";
import { createId } from "./id";
import {
  ValidationError,
  requireNonEmptyString,
  validateLocalDate,
  validateRating,
} from "./validation";

describe("date, id, and validation utilities", () => {
  it("formats and validates local calendar dates without UTC string parsing", () => {
    expect(formatLocalDate(new Date(2026, 0, 2, 23, 30))).toBe("2026-01-02");
    expect(isLocalDate("2024-02-29")).toBe(true);
    expect(isLocalDate("2025-02-29")).toBe(false);
    expect(differenceInLocalDays("2026-12-31", "2027-01-01")).toBe(1);
    expect(parseLocalDate("2026-05-01").getDate()).toBe(1);
  });

  it("creates UUID v4 identifiers", () => {
    expect(createId()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });

  it("rejects invalid required values and ratings with field context", () => {
    expect(requireNonEmptyString("  title ", "title")).toBe("title");
    expect(() => requireNonEmptyString("  ", "title")).toThrow(ValidationError);
    expect(validateLocalDate("2024-02-29", "date")).toBe("2024-02-29");
    expect(() => validateLocalDate("2024-02-30", "date")).toThrow(
      ValidationError,
    );
    expect(validateRating(5)).toBe(5);
    expect(validateRating(2.5)).toBe(2.5);
    expect(() => validateRating(2.3)).toThrow(ValidationError);
    expect(() => validateRating(0)).toThrow(ValidationError);
    expect(() => validateRating(6)).toThrow(ValidationError);
  });
});
