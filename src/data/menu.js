import {
  BoxIcon,
  ChartIcon,
  GearIcon,
  GridIcon,
  ReceiptIcon,
  StarIcon,
  TagIcon,
  TicketIcon,
  UsersIcon,
} from "@/components/layout/sidebar/navIcons";

export const sidebarMenu = [
  {
    title: "Tổng quan",
    path: "/admin/dashboard",
    icon: GridIcon,
    roles: ["SUPER_ADMIN", "ADMIN", "STAFF"],
    group: "CHÍNH",
  },

  {
    title: "Sản phẩm",
    path: "/admin/products",
    icon: BoxIcon,
    roles: ["SUPER_ADMIN", "ADMIN", "STAFF"],
    group: "QUẢN LÝ",
  },
  {
    title: "Danh mục",
    path: "/admin/categories",
    icon: TagIcon,
    roles: ["SUPER_ADMIN", "ADMIN"],
    group: "QUẢN LÝ",
  },

  {
    title: "Đơn hàng",
    path: "/admin/orders",
    icon: ReceiptIcon,
    roles: ["SUPER_ADMIN", "ADMIN", "STAFF"],
    group: "BÁN HÀNG",
  },
  {
    title: "Khách hàng",
    path: "/admin/customers",
    icon: UsersIcon,
    roles: ["SUPER_ADMIN", "ADMIN"],
    group: "BÁN HÀNG",
  },

  {
    title: "Đánh giá",
    path: "/admin/reviews",
    icon: StarIcon,
    soon: true,
    roles: ["SUPER_ADMIN", "ADMIN"],
    group: "TIẾP THỊ",
  },
  {
    title: "Mã giảm giá",
    path: "/admin/coupons",
    icon: TicketIcon,
    soon: true,
    roles: ["SUPER_ADMIN", "ADMIN"],
    group: "TIẾP THỊ",
  },

  {
    title: "Báo cáo",
    path: "/admin/reports",
    icon: ChartIcon,
    soon: true,
    roles: ["SUPER_ADMIN", "ADMIN"],
    group: "PHÂN TÍCH",
  },

  {
    title: "Cài đặt",
    path: "/admin/settings",
    icon: GearIcon,
    soon: true,
    roles: ["SUPER_ADMIN", "ADMIN"],
    group: "HỆ THỐNG",
  },
];