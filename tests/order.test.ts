import test from 'node:test';
import assert from 'node:assert/strict';
import { aggregateItems, calculateDeliveryFee } from '../lib/order.ts';

test('aggregateItems combines duplicate product IDs', () => {
  assert.deepEqual(aggregateItems([
    { productId: 'water', quantity: 2 },
    { productId: 'juice', quantity: 1 },
    { productId: 'water', quantity: 3 },
  ]), [
    { productId: 'water', quantity: 5 },
    { productId: 'juice', quantity: 1 },
  ]);
});

test('delivery fee applies below threshold only for delivery', () => {
  assert.equal(calculateDeliveryFee('DELIVERY', 299, 25, 300), 25);
  assert.equal(calculateDeliveryFee('DELIVERY', 300, 25, 300), 0);
  assert.equal(calculateDeliveryFee('PICKUP', 100, 25, 300), 0);
  assert.equal(calculateDeliveryFee('DELIVERY', 100, -10, 300), 0);
});
