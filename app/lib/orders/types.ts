// app/lib/orders/types.ts

export type OrderItemType =
  | 'hanhaba'
  | 'kyobukuro'
  | 'kimono'
  | 'scarf'
  | 'tote'
  | 'textile';

export interface OrderPayload {
  title: string;
  serialNumber: string;
  imageUrl: string;
  itemType: OrderItemType;
  handleColor?: string;
}

export interface OrderResult {
  success: boolean;
  redirectUrl?: string;
  productId?: string | number;
  message?: string;
  error?: string;
}
