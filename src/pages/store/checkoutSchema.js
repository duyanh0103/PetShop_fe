import { z } from "zod";

import { normalizePhone } from "@/lib/phone";

// Mirrors backend's createOrderSchema (src/modules/order/order.validation.js).
const checkoutSchema = z.object({
  shippingName: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập họ tên người nhận")
    .max(100, "Họ tên không được vượt quá 100 ký tự"),
  shippingPhone: z.string().refine((value) => normalizePhone(value), "Số điện thoại di động không hợp lệ"),
  shippingAddress: z
    .string()
    .trim()
    .min(5, "Địa chỉ phải có ít nhất 5 ký tự")
    .max(500, "Địa chỉ không được vượt quá 500 ký tự"),
  note: z.string().trim().max(500, "Ghi chú không được vượt quá 500 ký tự"),
  paymentMethod: z.enum(["COD", "BANK_TRANSFER"]),
  // Honeypot: hidden from people, so only bots fill it (S8-1 AC4).
  website: z.string(),
});

export default checkoutSchema;
