import { useState } from "react";
import { Link } from "react-router-dom";

import logoSmall from "@/assets/brand/logo-128.webp";
import PawIcon from "@/components/brand/PawIcon";
import OrderStatusBadge from "@/components/store/OrderStatusBadge";
import OrderSummary from "@/components/store/OrderSummary";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import useRemoteData from "@/hooks/useRemoteData";
import { formatDateTime, formatPrice } from "@/lib/format";
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/orderStatus";
import { cn } from "@/lib/utils";
import publicService from "@/services/publicService";

import { ServerError } from "../auth/AuthCard";

function CancelOrderDialog({ order, open, onOpenChange, onConfirm }) {
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleConfirm = async () => {
    setSubmitting(true);
    setErrorMessage("");

    try {
      await onConfirm();
      onOpenChange(false);
    } catch (error) {
      setErrorMessage(error.response?.data?.message ?? "Không huỷ được đơn hàng. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Huỷ đơn {order.code}?</DialogTitle>
          <DialogDescription>
            Đơn sẽ dừng xử lý và không thể khôi phục. Bạn có thể đặt lại bất cứ lúc nào.
          </DialogDescription>
        </DialogHeader>
        <ServerError message={errorMessage} />
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={submitting}>
            Giữ đơn
          </Button>
          <Button variant="destructive" onClick={handleConfirm} disabled={submitting}>
            {submitting ? "Đang huỷ..." : "Huỷ đơn"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const STEPS = ["PENDING", "CONFIRMED", "PREPARING", "SHIPPING", "COMPLETED"];

// One bar per step filled up to the current status; a cancelled order greys the first.
function StatusSteps({ status }) {
  const cancelled = status === "CANCELLED";
  const current = STEPS.indexOf(status);

  return (
    <ol className="flex flex-wrap gap-2 rounded-3xl border-[1.5px] border-border bg-card p-5" aria-label="Tiến trình đơn hàng">
      {STEPS.map((step, index) => {
        const reached = !cancelled && index <= current;
        const isCurrent = cancelled ? index === 0 : index === current;

        return (
          <li
            key={step}
            className="flex flex-[1_1_140px] flex-col gap-2"
            aria-current={isCurrent ? "step" : undefined}
          >
            <span
              aria-hidden="true"
              className={cn(
                "h-2 rounded-full",
                cancelled && index === 0 ? "bg-[#9aa6b8]" : reached ? "bg-primary" : "bg-pastel"
              )}
            />
            <span className={cn("text-sm", isCurrent ? "font-extrabold text-foreground" : "font-semibold text-muted-foreground")}>
              {cancelled && index === 0 ? ORDER_STATUS_LABELS.CANCELLED : ORDER_STATUS_LABELS[step]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function CopyButton({ value, label }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked (http, old browser): the value is on screen to copy by hand.
    }
  };

  return (
    <Button type="button" size="sm" variant="outline" onClick={copy} aria-label={`Sao chép ${label}`}>
      {copied ? "Đã chép" : "Chép"}
    </Button>
  );
}

// S8-7 AC3: account, amount and the order code as transfer note, with a VietQR code.
function BankTransferBox({ order }) {
  const { data } = useRemoteData("payment-info", () => publicService.getPaymentInfo());
  const bank = data?.bankTransfer;
  if (!bank) return null;

  const qr = `https://img.vietqr.io/image/${bank.bankBin}-${bank.accountNo}-compact2.png?${new URLSearchParams({
    amount: String(order.total),
    addInfo: order.code,
    accountName: bank.accountName,
  })}`;

  const rows = [
    ["Ngân hàng", bank.bankName],
    ["Số tài khoản", bank.accountNo, true],
    ["Chủ tài khoản", bank.accountName],
    ["Số tiền", formatPrice(order.total)],
    ["Nội dung", order.code, true],
  ].filter(([, value]) => value);

  return (
    <section className="flex flex-wrap items-start gap-5 rounded-3xl border-[1.5px] border-warning-border bg-warning-soft p-5">
      <img
        src={qr}
        alt={`Mã QR chuyển khoản ${formatPrice(order.total)} cho đơn ${order.code}`}
        width={200}
        height={200}
        className="rounded-2xl bg-white"
      />
      <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-2.5">
        <h3 className="text-xl">Chuyển khoản để shop xác nhận đơn</h3>
        <dl className="flex flex-col gap-2 text-sm">
          {rows.map(([label, value, copyable]) => (
            <div key={label} className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <dt className="w-28 text-muted-foreground">{label}</dt>
              <dd className="font-extrabold break-all">{value}</dd>
              {copyable ? <CopyButton value={value} label={label.toLowerCase()} /> : null}
            </div>
          ))}
        </dl>
        <p className="text-sm text-warning-text">
          Ghi đúng nội dung <b>{order.code}</b> để shop đối chiếu. Đơn tự huỷ sau 12 giờ nếu shop chưa nhận được tiền.
        </p>
      </div>
    </section>
  );
}

// Shown right after checkout (S8-1 AC6).
export function PlacedBanner() {
  return (
    <div role="status" className="flex flex-wrap items-center gap-[18px] rounded-[28px] bg-pastel px-6 py-[22px]">
      <img src={logoSmall} alt="" width={92} height={92} className="object-contain" />
      <div className="flex-[1_1_300px]">
        <h1 className="text-[30px]">Đặt hàng thành công!</h1>
        <p className="mt-1 text-body">
          Shop sẽ liên hệ qua SĐT/Zalo để xác nhận. Đơn tự huỷ sau 12 giờ nếu chưa xác nhận được.
        </p>
      </div>
      <Button asChild>
        <Link to="/products">Tiếp tục mua sắm</Link>
      </Button>
    </div>
  );
}

// Order page body shared by "Đơn của tôi" and guest lookup. `onCancel` performs the cancel.
export default function OrderView({ order, onCancel }) {
  const [cancelOpen, setCancelOpen] = useState(false);
  const awaitingTransfer =
    order.paymentMethod === "BANK_TRANSFER" && order.paymentStatus === "UNPAID" && order.status !== "CANCELLED";

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[28px]">Đơn {order.code}</h2>
          <p className="mt-0.5 text-muted-foreground">Đặt lúc {formatDateTime(order.createdAt)}</p>
          {order.autoCancelAt ? (
            <p className="mt-0.5 text-sm text-muted-foreground">
              Tự huỷ lúc {formatDateTime(order.autoCancelAt)} nếu shop chưa xác nhận
            </p>
          ) : null}
        </div>
        <div className="flex items-center gap-2.5">
          <OrderStatusBadge status={order.status} />
          {order.status === "PENDING" ? (
            <Button variant="outline-destructive" onClick={() => setCancelOpen(true)}>
              Huỷ đơn
            </Button>
          ) : null}
        </div>
      </div>

      {order.status === "CANCELLED" && order.cancelReason ? (
        <p className="rounded-2xl bg-status-cancelled px-4 py-3 text-status-cancelled-foreground">
          Đã huỷ{order.cancelledAt ? ` lúc ${formatDateTime(order.cancelledAt)}` : ""} · Lý do: <b>{order.cancelReason}</b>
        </p>
      ) : null}

      <StatusSteps status={order.status} />

      {awaitingTransfer ? <BankTransferBox order={order} /> : null}

      <div className="flex flex-wrap items-start gap-[18px]">
        <section className="flex min-w-0 flex-[999_1_460px] flex-col gap-3.5 rounded-3xl border-[1.5px] border-border bg-card p-5">
          <h3 className="text-xl">Sản phẩm</h3>
          <ul className="flex flex-col gap-3.5">
            {order.items.map((item) => {
              const gone = !item.productId;
              const detail = (
                <>
                  {item.productName}
                  <br />
                  <span className="text-sm font-semibold text-muted-foreground">
                    {formatPrice(item.unitPrice)} × {item.quantity}
                    {gone ? " · Sản phẩm đã ngừng bán" : ""}
                  </span>
                  {item.mixNote && !item.flavors.length ? (
                    <span className="block text-sm font-semibold text-muted-foreground">{item.mixNote}</span>
                  ) : null}
                  {item.mixNote && item.flavors.length ? (
                    <span className="block text-sm font-semibold text-muted-foreground">
                      {item.flavors.map((flavor) => `${flavor.flavorName} × ${flavor.quantity}`).join(", ")}
                    </span>
                  ) : null}
                </>
              );

              return (
                <li key={item.id} className="flex items-center gap-3">
                  <span
                    className={cn(
                      "flex size-14 shrink-0 items-center justify-center rounded-xl",
                      gone ? "bg-status-cancelled text-status-cancelled-foreground" : "bg-tile text-tile-icon"
                    )}
                  >
                    <PawIcon size={22} />
                  </span>
                  {gone ? (
                    <span className="min-w-0 flex-1 leading-snug font-bold text-status-cancelled-foreground">{detail}</span>
                  ) : (
                    <Link to={`/products/${item.productId}`} className="min-w-0 flex-1 leading-snug font-bold text-foreground hover:underline">
                      {detail}
                    </Link>
                  )}
                  <b className="whitespace-nowrap">{formatPrice(item.lineTotal)}</b>
                </li>
              );
            })}
          </ul>
          <OrderSummary
            subtotal={order.subtotal}
            shippingFee={order.shippingFee}
            total={order.total}
            totalLabel={order.paymentMethod === "BANK_TRANSFER" ? "Tổng cộng" : "Tổng cộng (COD)"}
          />
        </section>

        <section className="flex flex-[1_1_280px] flex-col gap-2.5 rounded-3xl border-[1.5px] border-border bg-card p-5">
          <h3 className="text-xl">Giao hàng</h3>
          <p className="leading-relaxed">
            <b>{order.shippingName}</b>
            <br />
            {order.shippingPhone}
            <br />
            {order.shippingAddress}
          </p>
          {order.note ? (
            <p className="rounded-xl bg-muted px-3 py-2.5 text-sm">
              <b>Ghi chú:</b> {order.note}
            </p>
          ) : null}
          <p className="text-sm text-muted-foreground">
            {PAYMENT_METHOD_LABELS[order.paymentMethod] ?? PAYMENT_METHOD_LABELS.COD} ·{" "}
            <b className="text-foreground">{PAYMENT_STATUS_LABELS[order.paymentStatus] ?? PAYMENT_STATUS_LABELS.UNPAID}</b>
          </p>
        </section>
      </div>

      <CancelOrderDialog order={order} open={cancelOpen} onOpenChange={setCancelOpen} onConfirm={onCancel} />
    </>
  );
}
