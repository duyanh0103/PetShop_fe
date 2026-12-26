// [status, label] in workflow order, for filters and summaries.
export const ORDER_STATUS_OPTIONS = [
  ["PENDING", "Chờ xác nhận"],
  ["CONFIRMED", "Đã xác nhận"],
  ["PREPARING", "Đang chuẩn bị"],
  ["SHIPPING", "Đang giao"],
  ["COMPLETED", "Hoàn thành"],
  ["CANCELLED", "Đã huỷ"],
];

export const ORDER_STATUS_LABELS = Object.fromEntries(ORDER_STATUS_OPTIONS);

export const PAYMENT_STATUS_OPTIONS = [
  ["UNPAID", "Chưa thanh toán"],
  ["PAID", "Đã thanh toán"],
  ["REFUNDED", "Đã hoàn tiền"],
];

export const PAYMENT_STATUS_LABELS = Object.fromEntries(PAYMENT_STATUS_OPTIONS);

export const PAYMENT_METHOD_LABELS = {
  COD: "Thanh toán khi nhận hàng (COD)",
  BANK_TRANSFER: "Chuyển khoản",
};

// Last guest order, so the lookup page opens without retyping (S8-2 AC4).
export const LAST_ORDER_KEY = "cucmeow:last-order";

const SOON_MS = 2 * 3600 * 1000;

// "Sắp tự huỷ · còn 1h 20m" once a pending order has 2 hours or less left (S8-3 AC2).
export function autoCancelSoonLabel(autoCancelAt, now = Date.now()) {
  if (!autoCancelAt) return null;
  const left = new Date(autoCancelAt).getTime() - now;
  if (left > SOON_MS) return null;
  if (left <= 0) return "Sắp tự huỷ";
  const minutes = Math.ceil(left / 60000);
  return `Sắp tự huỷ · còn ${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export const CANCEL_REASONS = ["Khách huỷ", "Không liên lạc được", "Hết hàng"];
