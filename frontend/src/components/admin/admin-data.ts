export type AdminSection =
  | "orders"
  | "kitchens"
  | "customers"
  | "delivery"
  | "payments"
  | "reports"
  | "support"
  | "settings";

export type AdminRecord = {
  id: string;
  primary: string;
  secondary: string;
  status: string;
  amount?: string;
  date: string;
};

export type AdminSectionConfig = {
  title: string;
  description: string;
  searchPlaceholder: string;
  filters: string[];
  columns: string[];
  records: AdminRecord[];
};

export const dashboardMetrics = [
  { label: "Gross order value", value: "₹2,84,650", change: "+12.8%", note: "vs. previous 30 days", icon: "wallet" },
  { label: "Total orders", value: "1,284", change: "+8.2%", note: "vs. previous 30 days", icon: "shopping-bag" },
  { label: "Active kitchens", value: "38", change: "+4", note: "2 pending review", icon: "store" },
  { label: "Customers", value: "6,420", change: "+16.4%", note: "vs. previous 30 days", icon: "users" },
];

export const recentOrders: AdminRecord[] = [
  { id: "FOS-10482", primary: "Aarav Sharma", secondary: "TS Kitchen · 3 items", status: "Delivered", amount: "₹489", date: "Today, 12:42 PM" },
  { id: "FOS-10481", primary: "Priya Verma", secondary: "Spice Route · 2 items", status: "Preparing", amount: "₹320", date: "Today, 12:38 PM" },
  { id: "FOS-10480", primary: "Rohan Gupta", secondary: "The Curry Leaf · 4 items", status: "Out for delivery", amount: "₹725", date: "Today, 12:21 PM" },
  { id: "FOS-10479", primary: "Meera Singh", secondary: "TS Kitchen · 1 item", status: "Cancelled", amount: "₹199", date: "Today, 11:56 AM" },
  { id: "FOS-10478", primary: "Kabir Malhotra", secondary: "Wok & Bowl · 2 items", status: "Delivered", amount: "₹410", date: "Today, 11:43 AM" },
];

export const sectionConfigs: Record<AdminSection, AdminSectionConfig> = {
  orders: {
    title: "Orders",
    description: "Monitor every order across kitchens and track fulfilment progress.",
    searchPlaceholder: "Search order ID or customer",
    filters: ["All statuses", "Placed", "Preparing", "Out for delivery", "Delivered", "Cancelled"],
    columns: ["Order", "Customer", "Kitchen / items", "Status", "Amount", "Placed"],
    records: [
      ...recentOrders,
      { id: "FOS-10477", primary: "Ananya Rao", secondary: "Green Bowl · 3 items", status: "Placed", amount: "₹560", date: "Today, 11:30 AM" },
      { id: "FOS-10476", primary: "Dev Patel", secondary: "Spice Route · 2 items", status: "Delivered", amount: "₹380", date: "Today, 11:14 AM" },
    ],
  },
  kitchens: {
    title: "Kitchen management",
    description: "Review partner kitchens, monitor activity, and manage platform listings.",
    searchPlaceholder: "Search kitchen or owner",
    filters: ["All statuses", "Active", "Pending review", "Paused"],
    columns: ["Kitchen", "Owner / location", "Status", "Orders", "Joined"],
    records: [
      { id: "KIT-0081", primary: "TS Kitchen", secondary: "Saurabh Kumar · Noida, Sector 52", status: "Active", amount: "284 orders", date: "12 Nov 2026" },
      { id: "KIT-0080", primary: "Spice Route", secondary: "Neha Kapoor · Noida, Sector 50", status: "Active", amount: "196 orders", date: "08 Nov 2026" },
      { id: "KIT-0079", primary: "The Curry Leaf", secondary: "Amit Joshi · Noida, Sector 18", status: "Pending review", amount: "—", date: "27 Dec 2026" },
      { id: "KIT-0078", primary: "Wok & Bowl", secondary: "Ritika Sood · Noida, Sector 34", status: "Paused", amount: "82 orders", date: "21 Oct 2026" },
      { id: "KIT-0077", primary: "Green Bowl", secondary: "Rahul Jain · Noida, Sector 76", status: "Active", amount: "144 orders", date: "14 Oct 2026" },
    ],
  },
  customers: {
    title: "Customers",
    description: "View customer accounts, order activity, and account standing.",
    searchPlaceholder: "Search name, email or customer ID",
    filters: ["All statuses", "Active", "Blocked"],
    columns: ["Customer", "Contact", "Status", "Orders", "Joined"],
    records: [
      { id: "CUS-02184", primary: "Aarav Sharma", secondary: "aarav.sharma@example.com", status: "Active", amount: "18 orders", date: "04 Dec 2026" },
      { id: "CUS-02183", primary: "Priya Verma", secondary: "priya.v@example.com", status: "Active", amount: "12 orders", date: "02 Dec 2026" },
      { id: "CUS-02182", primary: "Rohan Gupta", secondary: "rohan.g@example.com", status: "Active", amount: "9 orders", date: "29 Nov 2026" },
      { id: "CUS-02181", primary: "Meera Singh", secondary: "meera.s@example.com", status: "Blocked", amount: "3 orders", date: "25 Nov 2026" },
    ],
  },
  delivery: {
    title: "Delivery operations",
    description: "Track delivery partners, availability, and assigned order workload.",
    searchPlaceholder: "Search delivery partner",
    filters: ["All statuses", "Available", "On delivery", "Offline"],
    columns: ["Partner", "Contact / zone", "Status", "Assignments", "Last active"],
    records: [
      { id: "DLY-0042", primary: "Vikram Yadav", secondary: "+91 98XXXXXX42 · Sector 52", status: "On delivery", amount: "4 today", date: "2 min ago" },
      { id: "DLY-0041", primary: "Nisha Kumar", secondary: "+91 98XXXXXX18 · Sector 50", status: "Available", amount: "6 today", date: "Just now" },
      { id: "DLY-0040", primary: "Arjun Mehta", secondary: "+91 98XXXXXX65 · Sector 18", status: "Offline", amount: "3 today", date: "Yesterday" },
    ],
  },
  payments: {
    title: "Payments & refunds",
    description: "Review payment activity, COD collections, refunds, and settlement status.",
    searchPlaceholder: "Search payment or order ID",
    filters: ["All statuses", "Captured", "Pending", "Refunded", "Failed"],
    columns: ["Payment", "Order / method", "Status", "Amount", "Updated"],
    records: [
      { id: "PAY-08241", primary: "PAY-08241", secondary: "FOS-10482 · Razorpay", status: "Captured", amount: "₹489", date: "Today, 12:43 PM" },
      { id: "PAY-08240", primary: "PAY-08240", secondary: "FOS-10481 · Cash on delivery", status: "Pending", amount: "₹320", date: "Today, 12:38 PM" },
      { id: "PAY-08239", primary: "PAY-08239", secondary: "FOS-10479 · Razorpay", status: "Refunded", amount: "₹199", date: "Today, 12:02 PM" },
      { id: "PAY-08238", primary: "PAY-08238", secondary: "FOS-10478 · Razorpay", status: "Captured", amount: "₹410", date: "Today, 11:44 AM" },
    ],
  },
  support: {
    title: "Support inbox",
    description: "Keep track of customer and kitchen issues that need attention.",
    searchPlaceholder: "Search ticket, customer or subject",
    filters: ["All statuses", "Open", "In progress", "Resolved"],
    columns: ["Ticket", "Requester / issue", "Status", "Priority", "Updated"],
    records: [
      { id: "TKT-00182", primary: "Late delivery", secondary: "Aarav Sharma · Order FOS-10482", status: "Open", amount: "High", date: "8 min ago" },
      { id: "TKT-00181", primary: "Menu item unavailable", secondary: "TS Kitchen · Partner support", status: "In progress", amount: "Normal", date: "24 min ago" },
      { id: "TKT-00180", primary: "Refund confirmation", secondary: "Meera Singh · Order FOS-10479", status: "Resolved", amount: "Normal", date: "1 hour ago" },
    ],
  },
  reports: {
    title: "Reports & analytics",
    description: "Understand order trends, revenue performance, and platform growth.",
    searchPlaceholder: "Search report",
    filters: ["Last 7 days", "Last 30 days", "This quarter"],
    columns: ["Report", "Description", "Availability", "Updated"],
    records: [
      { id: "RPT-001", primary: "Orders overview", secondary: "Order volume, status mix and fulfilment", status: "Ready", amount: "CSV", date: "Today" },
      { id: "RPT-002", primary: "Revenue summary", secondary: "Gross value, refunds and payment methods", status: "Ready", amount: "CSV", date: "Today" },
      { id: "RPT-003", primary: "Kitchen performance", secondary: "Partner-wise orders and average ratings", status: "Ready", amount: "CSV", date: "Yesterday" },
    ],
  },
  settings: {
    title: "Platform settings",
    description: "Review platform-wide preferences and operational defaults.",
    searchPlaceholder: "Search setting",
    filters: ["All settings", "General", "Operations", "Notifications"],
    columns: ["Setting", "Description", "Current value", "Scope"],
    records: [
      { id: "SET-001", primary: "Platform name", secondary: "Customer-facing brand name", status: "FoodOrderSystem", date: "General" },
      { id: "SET-002", primary: "Default currency", secondary: "Currency used for platform display", status: "INR (₹)", date: "General" },
      { id: "SET-003", primary: "Order support email", secondary: "Support contact shown to users", status: "support@example.com", date: "Notifications" },
      { id: "SET-004", primary: "New kitchen approvals", secondary: "Require admin review before listing", status: "Enabled", date: "Operations" },
    ],
  },
};
