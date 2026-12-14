export function canPackerTransition(current: unknown, next: unknown): boolean {
  return (current === "pending" && next === "processing") ||
    (current === "processing" && next === "shipped");
}

export function canConfirmDelivery(current: unknown): boolean {
  return current === "shipped";
}
