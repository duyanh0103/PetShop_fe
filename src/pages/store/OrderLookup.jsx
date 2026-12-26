import { useState } from "react";
import { useForm } from "react-hook-form";
import { useLocation } from "react-router-dom";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { LAST_ORDER_KEY } from "@/lib/orderStatus";
import { normalizePhone } from "@/lib/phone";
import { zodResolver } from "@/lib/zodResolver";
import orderService from "@/services/orderService";

import { FormField, ServerError } from "./auth/AuthCard";
import OrderView, { PlacedBanner } from "./components/OrderView";

const lookupSchema = z.object({
  code: z.string().trim().min(1, "Vui lòng nhập mã đơn"),
  phone: z.string().refine((value) => normalizePhone(value), "Số điện thoại di động không hợp lệ"),
});

function readLastOrder() {
  try {
    return JSON.parse(localStorage.getItem(LAST_ORDER_KEY)) ?? {};
  } catch {
    return {};
  }
}

// S8-2: guests find their order by code + phone; checkout lands here with the new order.
export default function OrderLookup() {
  const location = useLocation();
  const justPlaced = location.state?.order ?? null;
  const [order, setOrder] = useState(justPlaced);
  const [serverError, setServerError] = useState("");
  const last = readLastOrder();

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(lookupSchema),
    defaultValues: { code: justPlaced?.code ?? last.code ?? "", phone: justPlaced?.shippingPhone ?? last.phone ?? "" },
    mode: "onTouched",
  });

  const onSubmit = async ({ code, phone }) => {
    setServerError("");

    try {
      setOrder(await orderService.lookup(code.trim(), normalizePhone(phone)));
    } catch (error) {
      setOrder(null);
      setServerError(error.response?.data?.message ?? "Không tra cứu được đơn hàng. Vui lòng thử lại.");
    }
  };

  const cancel = async () => {
    const { code, phone } = getValues();
    setOrder(await orderService.cancelByLookup((order?.code ?? code).trim(), normalizePhone(order?.shippingPhone ?? phone)));
  };

  return (
    <div className="mx-auto flex max-w-[1000px] flex-col gap-[18px]">
      {justPlaced && order?.id === justPlaced.id && order.status === "PENDING" ? <PlacedBanner /> : null}

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-3.5 rounded-3xl border-[1.5px] border-border bg-card p-5"
      >
        <h1 className="text-[28px]">Tra cứu đơn hàng</h1>
        <div className="grid gap-3.5 sm:grid-cols-[1fr_1fr_auto] sm:items-start">
          <FormField
            id="code"
            label="Mã đơn"
            placeholder="Ví dụ: PS20261227-0001"
            autoCapitalize="characters"
            error={errors.code}
            registration={register("code")}
          />
          <FormField
            id="phone"
            label="Số điện thoại đặt hàng"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            error={errors.phone}
            registration={register("phone")}
          />
          <Button type="submit" size="lg" className="sm:mt-7" disabled={isSubmitting}>
            {isSubmitting ? "Đang tìm..." : "Tra cứu"}
          </Button>
        </div>
        <ServerError message={serverError} />
      </form>

      {order ? <OrderView key={order.id} order={order} onCancel={cancel} /> : null}
    </div>
  );
}
