import { useState } from "react";
import { Banknote, Landmark } from "lucide-react";
import PawIcon from "@/components/brand/PawIcon";
import { useForm, useWatch } from "react-hook-form";
import { Link, Navigate, useNavigate } from "react-router-dom";

import OrderSummary from "@/components/store/OrderSummary";
import { Button } from "@/components/ui/button";
import useRemoteData from "@/hooks/useRemoteData";
import { formatPrice } from "@/lib/format";
import { LAST_ORDER_KEY } from "@/lib/orderStatus";
import { normalizePhone } from "@/lib/phone";
import { isAdminRole } from "@/lib/roles";
import { zodResolver } from "@/lib/zodResolver";
import orderService from "@/services/orderService";
import publicService from "@/services/publicService";
import useAuthStore from "@/store/authStore";
import useCartStore from "@/store/cartStore";

import { FormField, ServerError } from "./auth/AuthCard";
import checkoutSchema from "./checkoutSchema";
import useCartQuote from "./hooks/useCartQuote";
import { imageUrl } from "@/lib/image";

const FORM_FIELDS = new Set(["shippingName", "shippingPhone", "shippingAddress", "note", "paymentMethod"]);

const PAYMENT_OPTIONS = [
  {
    value: "COD",
    icon: Banknote,
    title: "Thanh toán khi nhận hàng (COD)",
    text: "Bạn trả tiền mặt cho shipper khi nhận được hàng.",
  },
  {
    value: "BANK_TRANSFER",
    icon: Landmark,
    title: "Chuyển khoản",
    text: "Sau khi đặt, web hiện số tài khoản và mã QR. Shop xác nhận đơn khi nhận được tiền.",
  },
];

export default function Checkout() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const items = useCartStore((state) => state.items);
  const clearCart = useCartStore((state) => state.clear);
  const { quote, updating, error, refetch } = useCartQuote(items);
  // The transfer option only exists once the shop set its account on the server (S8-7 AC1).
  const { data: paymentInfo } = useRemoteData("payment-info", () => publicService.getPaymentInfo());
  const paymentOptions = PAYMENT_OPTIONS.filter((option) => option.value === "COD" || paymentInfo?.bankTransfer);
  const [serverError, setServerError] = useState("");
  // A 409 means price or stock moved; the design shows that as a yellow notice up top.
  const [quoteChanged, setQuoteChanged] = useState(false);
  // Emptying the cart on success must not trigger the empty-cart redirect below.
  const [placed, setPlaced] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      shippingName: user?.fullName ?? "",
      shippingPhone: user?.phone ?? "",
      shippingAddress: "",
      note: "",
      paymentMethod: "COD",
      website: "",
    },
    mode: "onTouched",
  });

  const paymentMethod = useWatch({ control, name: "paymentMethod" });

  // Admin accounts cannot buy; /cart says why.
  if ((items.length === 0 && !placed) || isAdminRole(user?.role)) {
    return <Navigate to="/cart" replace />;
  }


  const canSubmit = Boolean(quote?.canCheckout) && !updating && !error && !isSubmitting && !placed;

  const onSubmit = async (values) => {
    setServerError("");
    setQuoteChanged(false);

    try {
      // The mix note the customer is looking at, so the API can tell if it changed (S7-2 AC4).
      const mixCounts = new Map(quote.items.map((line) => [line.productId, line.mixFlavorCount]));
      const order = await orderService.create(
        items.map((item) => ({ ...item, mixFlavorCount: mixCounts.get(item.productId) })),
        { ...values, shippingPhone: normalizePhone(values.shippingPhone), expectedTotal: quote.total }
      );
      setPlaced(true);
      clearCart();

      if (user?.role === "CUSTOMER") {
        navigate(`/orders/${order.id}`, { replace: true, state: { justPlaced: true } });
        return;
      }

      try {
        localStorage.setItem(LAST_ORDER_KEY, JSON.stringify({ code: order.code, phone: order.shippingPhone }));
      } catch {
        // Storage blocked: the lookup form just starts empty next time.
      }
      navigate("/tra-cuu-don", { replace: true, state: { order } });
    } catch (submitError) {
      const data = submitError.response?.data;

      if (data?.errors) {
        Object.entries(data.errors).forEach(([field, messages]) => {
          if (FORM_FIELDS.has(field)) setError(field, { message: messages[0] });
        });
      }

      // Price or stock moved under the customer: show them the current numbers.
      if (submitError.response?.status === 409) {
        setQuoteChanged(true);
        refetch();
      } else {
        setServerError(data?.message ?? "Đặt hàng thất bại. Vui lòng thử lại.");
      }
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col" noValidate>
      <Link to="/cart" className="text-sm font-bold text-primary hover:underline">
        ‹ Quay lại giỏ hàng
      </Link>
      <h1 className="mt-2 mb-5 text-[34px]">Thanh toán</h1>

      {quoteChanged ? (
        <div
          role="alert"
          className="mb-5 rounded-2xl border-[1.5px] border-warning-border bg-warning-soft px-4 py-3.5 leading-normal font-bold text-warning-text"
        >
          Giá hoặc tồn kho vừa thay đổi. Shop đã cập nhật số mới bên dưới — bạn kiểm tra lại rồi xác nhận nhé.
        </div>
      ) : null}

      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-5">
          <section className="flex flex-col gap-3.5 rounded-3xl border-[1.5px] border-border bg-card p-5">
            <h2 className="text-[22px]">Thông tin giao hàng</h2>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <FormField
                id="shippingName"
                label="Họ tên"
                autoComplete="name"
                error={errors.shippingName}
                registration={register("shippingName")}
              />
              <FormField
                id="shippingPhone"
                label="Số điện thoại"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                error={errors.shippingPhone}
                registration={register("shippingPhone")}
              />
            </div>
            <FormField
              id="shippingAddress"
              label="Địa chỉ nhận hàng"
              autoComplete="street-address"
              placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành"
              error={errors.shippingAddress}
              registration={register("shippingAddress")}
            />
            <FormField
              id="note"
              label="Ghi chú"
              hint="(không bắt buộc)"
              multiline
              placeholder="Ví dụ: gọi trước khi giao"
              error={errors.note}
              registration={register("note")}
            />
          </section>

          <fieldset className="flex flex-col gap-3 rounded-3xl border-[1.5px] border-border bg-card p-5">
            <legend className="float-left mb-1 font-heading text-[22px] font-extrabold">Thanh toán</legend>
            {paymentOptions.map(({ value, icon: Icon, title, text }) => (
              <label
                key={value}
                className={
                  paymentMethod === value
                    ? "flex cursor-pointer items-center gap-3.5 rounded-2xl border-[1.5px] border-primary bg-pastel p-4"
                    : "flex cursor-pointer items-center gap-3.5 rounded-2xl border-[1.5px] border-border p-4 hover:bg-muted"
                }
              >
                <input type="radio" value={value} className="size-4 accent-primary" {...register("paymentMethod")} />
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-card text-primary">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-bold">{title}</span>
                  <span className="mt-0.5 block text-sm text-body">{text}</span>
                </span>
              </label>
            ))}
          </fieldset>

          {/* Honeypot: off-screen and skipped by keyboard and screen readers; bots fill every field. */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label htmlFor="website">Website</label>
            <input id="website" type="text" tabIndex={-1} autoComplete="off" {...register("website")} />
          </div>
        </div>

        <aside className="flex flex-[1_1_340px] flex-col gap-3 rounded-3xl border-[1.5px] border-border bg-card p-5 lg:sticky lg:top-24">
          <h2 className="text-[22px]">Tóm tắt đơn</h2>

          {quote ? (
            <>
              <ul className="flex flex-col gap-3 text-sm">
                {quote.items.map((line) => {
                  const cartItem = items.find((item) => item.productId === line.productId);

                  return (
                    <li key={line.productId} className="flex items-start gap-3">
                      <span className="relative size-12 shrink-0 rounded-xl bg-tile">
                        {cartItem?.imageUrl ? (
                          <img src={imageUrl(cartItem.imageUrl, 120)} alt="" className="h-full w-full rounded-xl object-cover" />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-tile-icon">
                            <PawIcon size={20} />
                          </span>
                        )}
                        <span className="absolute -top-1.5 -right-1.5 rounded-full bg-[#13306e] px-1.5 text-[11px] leading-4 font-extrabold text-white">
                          {line.quantity}
                        </span>
                      </span>
                      <span className="min-w-0 flex-1 leading-snug">
                        {line.name ?? "Sản phẩm không còn bán"}
                        {line.mixNote ? <span className="block text-xs text-muted-foreground">{line.mixNote}</span> : null}
                      </span>
                      <b className="whitespace-nowrap">{formatPrice(line.lineTotal)}</b>
                    </li>
                  );
                })}
              </ul>
              <div className="border-t-[1.5px] border-border pt-3">
                <OrderSummary subtotal={quote.subtotal} shippingFee={quote.shippingFee} total={quote.total} />
              </div>
            </>
          ) : (
            <div className="skeleton h-40" />
          )}

          {error ? (
            <div className="flex flex-col gap-2">
              <ServerError message={error.message} />
              <Button type="button" variant="outline" className="w-full" onClick={refetch}>
                Thử lại
              </Button>
            </div>
          ) : null}

          {quote && !quote.canCheckout && !updating ? (
            <p className="text-sm font-bold text-danger-text">
              Một số sản phẩm không đủ hàng.{" "}
              <Link to="/cart" className="underline underline-offset-4">
                Quay lại giỏ hàng
              </Link>
            </p>
          ) : null}

          <ServerError message={serverError} />

          <Button type="submit" size="lg" className="h-14 w-full text-[17px] whitespace-normal" disabled={!canSubmit}>
            {isSubmitting
              ? "Đang đặt hàng..."
              : `Xác nhận đặt hàng${quote && canSubmit ? ` · ${formatPrice(quote.total)}` : ""}`}
          </Button>
        </aside>
      </div>
    </form>
  );
}
