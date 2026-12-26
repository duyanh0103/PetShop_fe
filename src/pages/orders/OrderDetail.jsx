import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";

import OrderStatusBadge from "@/components/store/OrderStatusBadge";
import OrderSummary from "@/components/store/OrderSummary";
import { ErrorState } from "@/components/store/ProductGrid";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import useRemoteData from "@/hooks/useRemoteData";
import { formatDateTime, formatPrice } from "@/lib/format";
import {
  autoCancelSoonLabel,
  CANCEL_REASONS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from "@/lib/orderStatus";
import StatusBadge from "@/components/common/StatusBadge";
import useAuthStore from "@/store/authStore";
import adminService from "@/services/adminService";

import FlavorSplit from "./components/FlavorSplit";

const SPLITTABLE = ["PENDING", "CONFIRMED", "PREPARING"];
const OTHER_REASON = "Khác";

// S8-5: staff-set payment states; the API checks when each is allowed.
const PAYMENT_ACTIONS = {
  PAID: {
    label: "Đánh dấu đã thanh toán",
    title: "Xác nhận đã nhận tiền",
    description: "Chỉ bấm khi đã thấy tiền về tài khoản (hoặc đã thu COD). Đơn đang chờ xác nhận sẽ tự sang Đã xác nhận.",
  },
  REFUNDED: {
    label: "Đánh dấu đã hoàn tiền",
    title: "Xác nhận đã hoàn tiền",
    description: "Chỉ bấm sau khi đã chuyển trả tiền cho khách.",
  },
};

// Which statuses are reachable comes from the API (allowedStatuses); this only says how to show them.
const ACTIONS = {
  CONFIRMED: { label: "Xác nhận đơn" },
  PREPARING: { label: "Chuẩn bị hàng" },
  SHIPPING: { label: "Bắt đầu giao" },
  COMPLETED: {
    label: "Hoàn thành",
    confirm: {
      title: "Hoàn thành đơn hàng",
      description: "Xác nhận khách đã nhận hàng và đã thanh toán. Đơn sẽ được tính vào doanh thu và không đổi được nữa.",
    },
  },
  CANCELLED: {
    label: "Huỷ đơn",
    variant: "destructive",
    confirm: {
      title: "Huỷ đơn hàng",
      description: "Tồn kho sẽ được cộng lại và không thể hoàn tác thao tác này.",
    },
  },
};

export default function AdminOrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const canSeeCustomers = useAuthStore((state) => state.user?.role !== "STAFF");
  const [updating, setUpdating] = useState(false);
  const [pendingStatus, setPendingStatus] = useState(null);
  const [pendingPayment, setPendingPayment] = useState(null);
  const [reason, setReason] = useState("");
  const [otherReason, setOtherReason] = useState("");

  const { data: order, loading, error, refetch } = useRemoteData(
    `admin-order:${id}`,
    () => adminService.getOrder(id),
    "Không tải được đơn hàng"
  );

  const cancelReason = reason === OTHER_REASON ? otherReason.trim() : reason;

  const openStatus = (status) => {
    setReason("");
    setOtherReason("");
    setPendingStatus(status);
  };

  const changePayment = async (paymentStatus) => {
    setUpdating(true);

    try {
      await adminService.updateOrderPayment(id, paymentStatus);
      toast({ title: "Đã cập nhật thanh toán.", description: PAYMENT_STATUS_LABELS[paymentStatus] });
    } catch (err) {
      toast({
        title: "Không cập nhật được thanh toán.",
        description: err.response?.data?.message ?? "Vui lòng thử lại.",
      });
    } finally {
      setUpdating(false);
      setPendingPayment(null);
      refetch();
    }
  };

  const changeStatus = async (status) => {
    setUpdating(true);

    try {
      await adminService.updateOrderStatus(id, status, status === "CANCELLED" ? cancelReason : undefined);
      toast({ title: "Đã cập nhật đơn hàng.", description: ACTIONS[status].label });
    } catch (err) {
      toast({
        title: "Không cập nhật được đơn hàng.",
        description: err.response?.data?.message ?? "Vui lòng thử lại.",
      });
    } finally {
      setUpdating(false);
      setPendingStatus(null);
      // Also after a 409: someone else changed the order, so show its real state.
      refetch();
    }
  };

  if (loading) {
    return <div className="h-96 animate-pulse rounded-xl bg-muted" />;
  }

  if (error?.status === 404) {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <p className="text-muted-foreground">Không tìm thấy đơn hàng</p>
        <Button asChild variant="outline">
          <Link to="/admin/orders">Về danh sách đơn hàng</Link>
        </Button>
      </div>
    );
  }

  if (error) return <ErrorState message={error.message} onRetry={refetch} />;

  const pendingAction = pendingStatus ? ACTIONS[pendingStatus] : null;
  const paymentAction = pendingPayment ? PAYMENT_ACTIONS[pendingPayment] : null;
  const soon = autoCancelSoonLabel(order.autoCancelAt);
  const canMarkPaid = order.paymentStatus === "UNPAID" && order.status !== "CANCELLED";
  const canRefund = order.paymentStatus === "PAID" && order.status === "CANCELLED";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          {/* history -1 keeps the list's filters, which live in its URL. */}
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
            <ArrowLeft data-icon="inline-start" />
            Quay lại
          </Button>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-2xl font-semibold">{order.code}</h2>
            <OrderStatusBadge status={order.status} />
            {soon ? <StatusBadge tone="locked">{soon}</StatusBadge> : null}
          </div>
          <p className="text-sm text-muted-foreground">Đặt lúc {formatDateTime(order.createdAt)}</p>
          {order.autoCancelAt ? (
            <p className="text-sm text-muted-foreground">Tự huỷ lúc {formatDateTime(order.autoCancelAt)} nếu chưa xác nhận</p>
          ) : null}
          {order.status === "PENDING" && !order.autoCancelAt ? (
            <p className="text-sm text-muted-foreground">Không tự huỷ: đã thanh toán</p>
          ) : null}
          {order.status === "CANCELLED" && order.cancelReason ? (
            <p className="text-sm">
              Huỷ{order.cancelledAt ? ` lúc ${formatDateTime(order.cancelledAt)}` : ""} · Lý do: <b>{order.cancelReason}</b>
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2">
          {order.allowedStatuses.map((status) => {
            const action = ACTIONS[status];
            // The API refuses too (S7-4 AC2); disabling just says why up front.
            const blocked = status === "SHIPPING" && order.needsFlavorSplit;

            return (
              <Button
                key={status}
                size="lg"
                variant={action.variant ?? "default"}
                disabled={updating || blocked}
                title={blocked ? "Còn combo chưa chia vị" : undefined}
                onClick={() => (action.confirm ? openStatus(status) : changeStatus(status))}
              >
                {action.label}
              </Button>
            );
          })}
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <section className="rounded-xl border border-border bg-background">
          <ul className="divide-y divide-border">
            {order.items.map((item) => (
              <li key={item.id} className="p-4 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">{item.productName}</p>
                    <p className="text-muted-foreground">
                      SKU {item.sku} · {formatPrice(item.unitPrice)} × {item.quantity}
                    </p>
                    {item.mixNote ? <p className="text-muted-foreground">{item.mixNote}</p> : null}
                    {!item.flavorOptions && item.flavors.length ? (
                      <p className="text-muted-foreground">
                        {item.flavors.map((flavor) => `${flavor.flavorName} × ${flavor.quantity}`).join(", ")}
                      </p>
                    ) : null}
                  </div>
                  <span className="shrink-0 font-medium">{formatPrice(item.lineTotal)}</span>
                </div>
                {item.flavorOptions ? (
                  <FlavorSplit
                    // Remount after a save so the inputs start from what was stored.
                    key={item.flavorsConfirmedAt ?? "draft"}
                    orderId={order.id}
                    item={item}
                    editable={SPLITTABLE.includes(order.status)}
                    onSaved={refetch}
                  />
                ) : null}
              </li>
            ))}
          </ul>
          <div className="border-t border-border p-4">
            <OrderSummary subtotal={order.subtotal} shippingFee={order.shippingFee} total={order.total} />
          </div>
        </section>

        <div className="space-y-4">
          <section className="space-y-1 rounded-xl border border-border bg-background p-4 text-sm">
            <h3 className="mb-2 font-semibold">Giao hàng</h3>
            <p>{order.shippingName}</p>
            <a href={`tel:${order.shippingPhone}`} className="block hover:underline">
              {order.shippingPhone}
            </a>
            <p className="text-muted-foreground">{order.shippingAddress}</p>
            {order.note ? <p className="pt-2">Ghi chú: {order.note}</p> : null}
            {order.phoneOrderCount > 1 ? (
              <Link
                to={`/admin/orders?search=${encodeURIComponent(order.shippingPhone)}`}
                className="block pt-2 font-medium text-primary hover:underline"
              >
                Đơn khác của SĐT này ({order.phoneOrderCount - 1})
              </Link>
            ) : null}
          </section>

          <section className="space-y-2 rounded-xl border border-border bg-background p-4 text-sm">
            <h3 className="font-semibold">Thanh toán</h3>
            <p>{PAYMENT_METHOD_LABELS[order.paymentMethod]}</p>
            <p>
              <b>{PAYMENT_STATUS_LABELS[order.paymentStatus]}</b>
              {order.paidAt ? (
                <span className="text-muted-foreground">
                  {" "}
                  · {formatDateTime(order.paidAt)}
                  {order.paymentSource === "COD" ? " (thu khi giao)" : ""}
                </span>
              ) : null}
            </p>
            {order.paymentMethod === "BANK_TRANSFER" && canMarkPaid ? (
              <p className="text-muted-foreground">
                Khách chọn chuyển khoản, nội dung CK là mã đơn <b className="text-foreground">{order.code}</b>.
              </p>
            ) : null}
            {canMarkPaid ? (
              <Button variant="outline" className="w-full" disabled={updating} onClick={() => setPendingPayment("PAID")}>
                {PAYMENT_ACTIONS.PAID.label}
              </Button>
            ) : null}
            {canRefund ? (
              <Button variant="outline" className="w-full" disabled={updating} onClick={() => setPendingPayment("REFUNDED")}>
                {PAYMENT_ACTIONS.REFUNDED.label}
              </Button>
            ) : null}
          </section>

          <section className="space-y-1 rounded-xl border border-border bg-background p-4 text-sm">
            <h3 className="mb-2 font-semibold">Tài khoản đặt hàng</h3>
            {!order.customer ? (
              <p className="text-muted-foreground">Khách vãng lai (đặt bằng SĐT, không đăng nhập)</p>
            ) : canSeeCustomers ? (
              <Link to={`/admin/customers/${order.customer.id}`} className="font-medium hover:underline">
                {order.customer.fullName || order.customer.username}
              </Link>
            ) : (
              <p className="font-medium">{order.customer.fullName || order.customer.username}</p>
            )}
            {order.customer?.email ? <p className="text-muted-foreground">{order.customer.email}</p> : null}
          </section>
        </div>
      </div>

      <Dialog open={Boolean(pendingAction)} onOpenChange={(open) => !open && setPendingStatus(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{pendingAction?.confirm?.title}</DialogTitle>
            <DialogDescription>
              Đơn {order.code}. {pendingAction?.confirm?.description}
            </DialogDescription>
          </DialogHeader>
          {pendingStatus === "CANCELLED" ? (
            <fieldset className="space-y-2 text-sm">
              <legend className="mb-1 font-medium">Lý do huỷ</legend>
              {[...CANCEL_REASONS, OTHER_REASON].map((option) => (
                <label key={option} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="cancel-reason"
                    value={option}
                    checked={reason === option}
                    onChange={() => setReason(option)}
                  />
                  {option}
                </label>
              ))}
              {reason === OTHER_REASON ? (
                <Input
                  value={otherReason}
                  maxLength={200}
                  placeholder="Nhập lý do"
                  aria-label="Lý do huỷ khác"
                  onChange={(event) => setOtherReason(event.target.value)}
                />
              ) : null}
              {order.paymentStatus === "PAID" ? (
                <p role="alert" className="rounded-lg bg-warning-soft px-3 py-2 font-medium text-warning-text">
                  Đơn đã thanh toán, nhớ đối soát và hoàn tiền cho khách.
                </p>
              ) : null}
            </fieldset>
          ) : null}
          <DialogFooter>
            <Button variant="outline" disabled={updating} onClick={() => setPendingStatus(null)}>
              Quay lại
            </Button>
            <Button
              variant={pendingAction?.variant ?? "default"}
              disabled={updating || (pendingStatus === "CANCELLED" && !cancelReason)}
              onClick={() => changeStatus(pendingStatus)}
            >
              {updating ? "Đang cập nhật..." : pendingAction?.label}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(paymentAction)} onOpenChange={(open) => !open && setPendingPayment(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{paymentAction?.title}</DialogTitle>
            <DialogDescription>
              Đơn {order.code} · {formatPrice(order.total)}. {paymentAction?.description}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={updating} onClick={() => setPendingPayment(null)}>
              Quay lại
            </Button>
            <Button disabled={updating} onClick={() => changePayment(pendingPayment)}>
              {updating ? "Đang cập nhật..." : paymentAction?.label}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
