import "server-only";
import { one, query } from "./db";
import { todayISO } from "./format";
import type {
  Category,
  Order,
  OrderItem,
  Product,
  QueueSnapshot,
  StoreSettings,
} from "./types";

const ORDER_COLUMNS = `
  o.id, o.order_no, o.queue_number, to_char(o.queue_date, 'YYYY-MM-DD') as queue_date,
  o.status, o.item_count, o.subtotal, o.discount, o.total, o.note, o.customer_name,
  o.created_at, o.called_at, o.completed_at,
  u.name as cashier_name,
  pay.method as payment_method, pay.status as payment_status,
  pay.cash_received, pay.change_amount
`;

const ITEMS_AGG = `
  coalesce(
    json_agg(
      json_build_object(
        'id', oi.id,
        'product_id', oi.product_id,
        'product_name', oi.product_name,
        'unit_price', oi.unit_price,
        'quantity', oi.quantity,
        'note', oi.note,
        'line_total', oi.line_total
      ) order by oi.created_at
    ) filter (where oi.id is not null),
    '[]'::json
  ) as items
`;

const ORDER_JOINS = `
  from public.orders o
  left join public.users u on u.id = o.cashier_id
  left join public.payments pay on pay.order_id = o.id
  left join public.order_items oi on oi.order_id = o.id
`;

function iso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return String(value ?? "");
}

function isoOrNull(value: unknown): string | null {
  return value ? iso(value) : null;
}

function mapOrder(row: any): Order {
  return {
    id: row.id,
    order_no: row.order_no,
    queue_number: row.queue_number,
    queue_date: row.queue_date,
    status: row.status,
    item_count: row.item_count,
    subtotal: row.subtotal,
    discount: row.discount,
    total: row.total,
    note: row.note,
    customer_name: row.customer_name,
    cashier_name: row.cashier_name ?? null,
    payment_method: row.payment_method ?? null,
    payment_status: row.payment_status ?? null,
    cash_received: row.cash_received ?? null,
    change_amount: row.change_amount ?? null,
    created_at: iso(row.created_at),
    called_at: isoOrNull(row.called_at),
    completed_at: isoOrNull(row.completed_at),
    items: (row.items as OrderItem[]) ?? [],
  };
}

export async function getSettings(): Promise<StoreSettings> {
  const row = await one<any>(
    `select store_name, tagline, logo_url, hero_image_url, address, phone, open_hours,
            display_message, sound_enabled, announce_voice, timezone
       from public.store_settings where id = 1`
  );
  return {
    store_name: row?.store_name ?? "Mie Ayam Sedap",
    tagline: row?.tagline ?? "Mie ayam kampung, kaldu asli setiap hari",
    logo_url: row?.logo_url ?? null,
    hero_image_url: row?.hero_image_url ?? "/images/hero.webp",
    address: row?.address ?? null,
    phone: row?.phone ?? null,
    open_hours: row?.open_hours ?? "Setiap hari, 09.00 – 21.00",
    display_message: row?.display_message ?? "Mohon menunggu nomor Anda dipanggil.",
    sound_enabled: row?.sound_enabled ?? true,
    announce_voice: row?.announce_voice ?? true,
    timezone: row?.timezone ?? "Asia/Jakarta",
  };
}

export async function getCategories(includeInactive = false): Promise<Category[]> {
  return query<Category>(
    `select id, name, sort_order, is_active from public.categories
     ${includeInactive ? "" : "where is_active = true"}
     order by sort_order, name`
  );
}

export async function getProducts(includeUnavailable = true): Promise<Product[]> {
  return query<Product>(
    `select p.id, p.category_id, c.name as category_name, p.name, p.description, p.price,
            p.image_url, p.is_available, p.sort_order
       from public.products p
       join public.categories c on c.id = p.category_id
      ${includeUnavailable ? "" : "where p.is_available = true"}
      order by c.sort_order, p.sort_order, p.name`
  );
}

export async function getActiveOrders(): Promise<Order[]> {
  const rows = await query<any>(
    `select ${ORDER_COLUMNS}, ${ITEMS_AGG}
     ${ORDER_JOINS}
     where o.status in ('WAITING', 'CALLED', 'PROCESSING')
     group by o.id, u.name, pay.method, pay.status, pay.cash_received, pay.change_amount
     order by
       case o.status when 'CALLED' then 0 when 'WAITING' then 1 else 2 end,
       o.created_at asc
     limit 60`
  );
  return rows.map(mapOrder);
}

export async function getTodayOrders(): Promise<Order[]> {
  const rows = await query<any>(
    `select ${ORDER_COLUMNS}, ${ITEMS_AGG}
     ${ORDER_JOINS}
     where o.queue_date = $1
     group by o.id, u.name, pay.method, pay.status, pay.cash_received, pay.change_amount
     order by o.queue_number desc
     limit 200`,
    [todayISO()]
  );
  return rows.map(mapOrder);
}

export async function getOrderById(id: string): Promise<Order | null> {
  const rows = await query<any>(
    `select ${ORDER_COLUMNS}, ${ITEMS_AGG}
     ${ORDER_JOINS}
     where o.id = $1
     group by o.id, u.name, pay.method, pay.status, pay.cash_received, pay.change_amount`,
    [id]
  );
  return rows[0] ? mapOrder(rows[0]) : null;
}

export async function getRecentOrders(limit = 6): Promise<Order[]> {
  const rows = await query<any>(
    `select ${ORDER_COLUMNS}, ${ITEMS_AGG}
     ${ORDER_JOINS}
     group by o.id, u.name, pay.method, pay.status, pay.cash_received, pay.change_amount
     order by o.created_at desc
     limit $1`,
    [limit]
  );
  return rows.map(mapOrder);
}

export type Summary = {
  revenue: number;
  orders: number;
  items: number;
  active: number;
  waiting: number;
  average: number;
};

export async function getTodaySummary(): Promise<Summary> {
  const date = todayISO();
  const stats = await one<any>(
    `select coalesce(sum(total), 0)::int as revenue,
            count(*)::int as orders,
            coalesce(sum(item_count), 0)::int as items
       from public.orders
      where queue_date = $1 and status <> 'CANCELLED'`,
    [date]
  );
  const active = await one<any>(
    `select count(*)::int as active,
            count(*) filter (where status = 'WAITING')::int as waiting
       from public.orders
      where status in ('WAITING', 'CALLED', 'PROCESSING')`
  );
  const revenue = stats?.revenue ?? 0;
  const orders = stats?.orders ?? 0;
  return {
    revenue,
    orders,
    items: stats?.items ?? 0,
    active: active?.active ?? 0,
    waiting: active?.waiting ?? 0,
    average: orders > 0 ? Math.round(revenue / orders) : 0,
  };
}

export type OrderFilters = {
  q?: string;
  from?: string;
  to?: string;
  status?: string;
  method?: string;
  limit?: number;
};

export async function searchOrders(filters: OrderFilters): Promise<{ orders: Order[]; revenue: number; count: number }> {
  const from = filters.from || todayISO();
  const to = filters.to || from;
  const conditions = [`o.queue_date between $1::date and $2::date`];
  const params: unknown[] = [from, to];

  if (filters.q) {
    const q = filters.q.trim();
    const digits = q.replace(/^a-?/i, "");
    if (/^\d+$/.test(digits)) {
      params.push(Number(digits));
      conditions.push(`o.queue_number = $${params.length}`);
    } else {
      params.push(`%${q}%`);
      conditions.push(`(o.order_no ilike $${params.length} or coalesce(o.customer_name,'') ilike $${params.length})`);
    }
  }

  if (filters.status && filters.status !== "ALL") {
    params.push(filters.status);
    conditions.push(`o.status = $${params.length}::order_status`);
  }

  if (filters.method && filters.method !== "ALL") {
    params.push(filters.method);
    conditions.push(`pay.method = $${params.length}::payment_method`);
  }

  const limit = Math.min(filters.limit ?? 200, 500);
  params.push(limit);

  const rows = await query<any>(
    `select ${ORDER_COLUMNS}, ${ITEMS_AGG}
     ${ORDER_JOINS}
     where ${conditions.join(" and ")}
     group by o.id, u.name, pay.method, pay.status, pay.cash_received, pay.change_amount
     order by o.created_at desc
     limit $${params.length}`,
    params
  );

  const orders = rows.map(mapOrder);
  const countable = orders.filter((o) => o.status !== "CANCELLED");
  return {
    orders,
    revenue: countable.reduce((sum, o) => sum + o.total, 0),
    count: orders.length,
  };
}

export async function getDailyRevenue(days = 7): Promise<{ date: string; total: number; count: number }[]> {
  return query(
    `with days as (
       select generate_series($1::date - ($2::int - 1), $1::date, interval '1 day')::date as d
     )
     select to_char(days.d, 'YYYY-MM-DD') as date,
            coalesce(sum(o.total), 0)::int as total,
            count(o.id)::int as count
       from days
       left join public.orders o on o.queue_date = days.d and o.status <> 'CANCELLED'
      group by days.d
      order by days.d`,
    [todayISO(), days]
  );
}

export async function getTopProducts(days = 7, limit = 5) {
  return query<{ product_name: string; qty: number; revenue: number }>(
    `select oi.product_name,
            sum(oi.quantity)::int as qty,
            sum(oi.line_total)::int as revenue
       from public.order_items oi
       join public.orders o on o.id = oi.order_id
      where o.queue_date >= ($1::date - ($2::int - 1)) and o.status <> 'CANCELLED'
      group by oi.product_name
      order by qty desc
      limit $3`,
    [todayISO(), days, limit]
  );
}

export async function getPaymentBreakdown(days = 1) {
  return query<{ method: string; count: number; total: number }>(
    `select pay.method::text as method,
            count(*)::int as count,
            coalesce(sum(pay.amount), 0)::int as total
       from public.payments pay
       join public.orders o on o.id = pay.order_id
      where o.queue_date >= ($1::date - ($2::int - 1)) and o.status <> 'CANCELLED'
      group by pay.method
      order by total desc`,
    [todayISO(), days]
  );
}

export async function getQueueSnapshot(): Promise<QueueSnapshot> {
  const date = todayISO();
  const [settings, called, waiting, counter, last] = await Promise.all([
    getSettings(),
    one<any>(
      `select id, queue_number, status, created_at, called_at
         from public.orders
        where queue_date = $1 and called_at is not null and status in ('CALLED', 'PROCESSING')
        order by called_at desc limit 1`,
      [date]
    ),
    query<any>(
      `select id, queue_number, status, created_at, called_at
         from public.orders
        where queue_date = $1 and status = 'WAITING'
        order by queue_number asc limit 8`,
      [date]
    ),
    one<any>(`select last_number from public.queue_counters where queue_date = $1`, [date]),
    one<any>(`select max(queue_number)::int as last from public.orders where queue_date = $1`, [date]),
  ]);

  const lastNumber = Math.max(counter?.last_number ?? 0, last?.last ?? 0);

  return {
    now: new Date().toISOString(),
    storeName: settings.store_name,
    displayMessage: settings.display_message,
    logoUrl: settings.logo_url,
    heroImageUrl: settings.hero_image_url,
    soundEnabled: settings.sound_enabled,
    announceVoice: settings.announce_voice,
    called: called
      ? {
          id: called.id,
          queue_number: called.queue_number,
          status: called.status,
          created_at: iso(called.created_at),
          called_at: isoOrNull(called.called_at),
        }
      : null,
    waiting: waiting.map((row) => ({
      id: row.id,
      queue_number: row.queue_number,
      status: row.status,
      created_at: iso(row.created_at),
      called_at: isoOrNull(row.called_at),
    })),
    lastNumber,
    nextNumber: lastNumber + 1,
  };
}

export async function getQueueCounter(date = todayISO()) {
  const row = await one<any>(`select last_number from public.queue_counters where queue_date = $1`, [date]);
  const max = await one<any>(`select coalesce(max(queue_number),0)::int as last from public.orders where queue_date = $1`, [date]);
  return {
    date,
    lastNumber: Math.max(row?.last_number ?? 0, max?.last ?? 0),
    nextNumber: Math.max(row?.last_number ?? 0, max?.last ?? 0) + 1,
    totalOrders: max?.last ?? 0,
  };
}

export async function getActivityLogs(limit = 20) {
  return query<{ id: string; action: string; entity: string | null; created_at: string; user_name: string | null }>(
    `select l.id::text, l.action, l.entity, l.created_at, u.name as user_name
       from public.activity_logs l
       left join public.users u on u.id = l.user_id
      order by l.created_at desc limit $1`,
    [limit]
  );
}
