export type OrderStatus = "WAITING" | "CALLED" | "PROCESSING" | "COMPLETED" | "CANCELLED";
export type PaymentMethod = "CASH" | "QRIS" | "TRANSFER";
export type PaymentStatus = "PAID" | "AWAITING_CONFIRMATION" | "REFUNDED" | "CANCELLED";
export type Role = "admin" | "cashier";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

export type Category = {
  id: string;
  name: string;
  sort_order: number;
  is_active: boolean;
};

export type Product = {
  id: string;
  category_id: string;
  category_name: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  is_available: boolean;
  sort_order: number;
};

export type OrderItem = {
  id: string;
  product_id: string | null;
  product_name: string;
  unit_price: number;
  quantity: number;
  note: string | null;
  line_total: number;
};

export type Order = {
  id: string;
  order_no: string;
  queue_number: number;
  queue_date: string;
  status: OrderStatus;
  item_count: number;
  subtotal: number;
  discount: number;
  total: number;
  note: string | null;
  customer_name: string | null;
  cashier_name: string | null;
  payment_method: PaymentMethod | null;
  payment_status: PaymentStatus | null;
  cash_received: number | null;
  change_amount: number | null;
  created_at: string;
  called_at: string | null;
  completed_at: string | null;
  items?: OrderItem[];
};

export type StoreSettings = {
  store_name: string;
  tagline: string;
  logo_url: string | null;
  hero_image_url: string;
  address: string | null;
  phone: string | null;
  open_hours: string;
  display_message: string;
  sound_enabled: boolean;
  announce_voice: boolean;
  timezone: string;
};

export type QueueEntry = {
  id: string;
  queue_number: number;
  status: OrderStatus;
  created_at: string;
  called_at: string | null;
};

export type QueueSnapshot = {
  now: string;
  storeName: string;
  displayMessage: string;
  logoUrl: string | null;
  heroImageUrl: string;
  soundEnabled: boolean;
  announceVoice: boolean;
  called: QueueEntry | null;
  waiting: QueueEntry[];
  lastNumber: number;
  nextNumber: number;
};
