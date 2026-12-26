import api from "./api";

const withoutEmpty = (params) =>
  Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== "")
  );

const toPage = (response) => ({
  items: response.data.data,
  pagination: response.data.pagination,
});

export const adminService = {
  // params: { page, limit, status, from, to, search }
  async getOrders(params = {}) {
    return toPage(await api.get("/admin/orders", { params: withoutEmpty(params) }));
  },

  async getOrder(id) {
    const response = await api.get(`/admin/orders/${id}`);
    return response.data.data;
  },

  async saveOrderFlavors(id, itemId, flavors) {
    const response = await api.put(`/admin/orders/${id}/items/${itemId}/flavors`, { flavors });
    return response.data.data;
  },

  // cancelReason is required when status is CANCELLED (S8-4).
  async updateOrderStatus(id, status, cancelReason) {
    const response = await api.patch(`/admin/orders/${id}/status`, { status, cancelReason });
    return response.data.data;
  },

  // paymentStatus: "PAID" | "REFUNDED" (S8-5)
  async updateOrderPayment(id, paymentStatus) {
    const response = await api.patch(`/admin/orders/${id}/payment`, { paymentStatus });
    return response.data.data;
  },

  // params: { page, limit, search, isActive }
  async getCustomers(params = {}) {
    return toPage(await api.get("/admin/customers", { params: withoutEmpty(params) }));
  },

  async getCustomer(id) {
    const response = await api.get(`/admin/customers/${id}`);
    return response.data.data;
  },

  async updateCustomerStatus(id, isActive) {
    const response = await api.patch(`/admin/customers/${id}/status`, { isActive });
    return response.data.data;
  },

  async getDashboardSummary() {
    const response = await api.get("/admin/dashboard/summary");
    return response.data.data;
  },
};

export default adminService;
