// Helper functions used in IssueTestComponent and RoomTestComponent
export const _checkIfNumber = (value: string): number | undefined =>
  value.trim() === "" ? undefined : Number(value);

// "" -> undefined (left out of the PATCH), otherwise the value.
// The backend rejects null, so blank fields must be omitted.
export const _optionalString = (value: string): string | undefined =>
  value.trim() === "" ? undefined : value;

export const _optionalNumber = (value: string): number | undefined =>
  value.trim() === "" ? undefined : Number(value);
