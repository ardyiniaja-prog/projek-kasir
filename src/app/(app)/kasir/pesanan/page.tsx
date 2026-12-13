import { requireUser } from "@/lib/auth";
import { getActiveOrders, getTodayOrders } from "@/lib/queries";
import { OrdersBoard } from "./orders-board";

export const metadata = { title: "Pesanan" };

export default async function OrdersPage() {
  await requireUser();
  const [active, today] = await Promise.all([getActiveOrders(), getTodayOrders()]);
  const completed = today.filter((order) => order.status === "COMPLETED").slice(0, 8);
  const waitingCount = active.filter((order) => order.status === "WAITING").length;
  const calledCount = active.filter((order) => order.status === "CALLED").length;

  return (
    <OrdersBoard
      initialActive={active}
      initialCompleted={completed}
      stats={{ waiting: waitingCount, called: calledCount, done: completed.length }}
    />
  );
}
