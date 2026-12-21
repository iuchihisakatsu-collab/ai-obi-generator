// app/lib/orders/index.ts
export * from './types';
export * from './makeshop';

import { OrderPayload, OrderResult } from './types';
import { processMakeshopOrder } from './makeshop';

export async function submitOrder(payload: OrderPayload): Promise<OrderResult> {
  return await processMakeshopOrder(payload);
}
