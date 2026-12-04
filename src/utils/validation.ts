import { isLocalDate } from "./date";

export class ValidationError extends Error {
  readonly field: string;

  constructor(message: string, field: string) {
    super(message);
    this.name = "ValidationError";
    this.field = field;
  }
}

export function requireNonEmptyString(value: string, field: string): string {
  const trimmed = value.trim();
  if (!trimmed) throw new ValidationError("This field is required.", field);
  return trimmed;
}

export function validateLocalDate(value: string, field: string): string {
  if (!isLocalDate(value)) {
    throw new ValidationError(
      "Enter a valid date in YYYY-MM-DD format.",
      field,
    );
  }
  return value;
}

/** 评分支持半星：0.5–5 分，步长 0.5。 */
export function validateRating(value: number, field = "rating"): number {
  const isHalfStep = Number.isFinite(value) && (value * 2) % 1 === 0;
  if (!isHalfStep || value < 0.5 || value > 5) {
    throw new ValidationError(
      "Rating must be a half-step number from 0.5 to 5.",
      field,
    );
  }
  return value;
}

export function validateNonNegativeNumber(
  value: number,
  field: string,
): number {
  if (!Number.isFinite(value) || value < 0) {
    throw new ValidationError(
      "Enter a finite number that is zero or greater.",
      field,
    );
  }
  return value;
}

export function validateLatitude(value: number, field = "latitude"): number {
  if (!Number.isFinite(value) || value < -90 || value > 90) {
    throw new ValidationError(
      "Latitude must be between -90 and 90 degrees.",
      field,
    );
  }
  return value;
}

export function validateLongitude(value: number, field = "longitude"): number {
  if (!Number.isFinite(value) || value < -180 || value > 180) {
    throw new ValidationError(
      "Longitude must be between -180 and 180 degrees.",
      field,
    );
  }
  return value;
}
