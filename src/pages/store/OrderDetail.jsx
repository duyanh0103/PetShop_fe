import { Link, useLocation, useParams } from "react-router-dom";

import { EmptyState, ErrorState } from "@/components/store/ProductGrid";
import { Button } from "@/components/ui/button";
import useRemoteData from "@/hooks/useRemoteData";
import orderService from "@/services/orderService";

import OrderView, { PlacedBanner } from "./components/OrderView";

export default function OrderDetail() {
  const { id } = useParams();
  const location = useLocation();

  const { data: order, loading, error, refetch } = useRemoteData(
    `my-order:${id}`,
    () => orderService.getMineById(id),
    "Không tải được đơn hàng"
  );

  if (loading) {
    return <div className="skeleton mx-auto h-96 max-w-[1000px] rounded-3xl" />;
  }

  if (error?.status === 404) {
    return (
      <EmptyState
        title="Không tìm thấy đơn hàng"
        action={
          <Button asChild variant="outline">
            <Link to="/orders">Về danh sách đơn hàng</Link>
          </Button>
        }
      />
    );
  }

  if (error) return <ErrorState title="Không tải được đơn hàng" message={error.message} onRetry={refetch} />;

  return (
    <div className="mx-auto flex max-w-[1000px] flex-col gap-[18px]">
      {location.state?.justPlaced && order.status === "PENDING" ? <PlacedBanner /> : null}

      <Link to="/orders" className="text-sm font-bold text-primary hover:underline">
        ‹ Đơn của tôi
      </Link>

      <OrderView
        order={order}
        onCancel={async () => {
          await orderService.cancelMine(order.id);
          refetch();
        }}
      />
    </div>
  );
}
