export type RequestedItem = { productId: string; quantity: number };

/** Combine repeated product lines before checking stock or creating an order. */
export function aggregateItems(items: RequestedItem[]): RequestedItem[] {
  const quantities = new Map<string, number>();
  for (const item of items) {
    quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
  }
  return [...quantities].map(([productId, quantity]) => ({ productId, quantity }));
}

export function calculateDeliveryFee(
  fulfillment: 'DELIVERY' | 'PICKUP',
  subtotal: number,
  fee: number,
  freeDeliveryThreshold: number,
): number {
  if (fulfillment === 'PICKUP' || subtotal >= freeDeliveryThreshold) return 0;
  return Math.max(0, fee);
}
