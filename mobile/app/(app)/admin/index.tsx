import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage } from "@/services/api";
interface Metrics { totalUsers: number; totalCustomers: number; totalKitchens: number; totalOrders: number; todayOrders: number; todayPaidRevenue: number; pendingRefunds: number; }
const sections = [
  ["Users", "/admin/users"], ["Customers", "/admin/customers"], ["Orders", "/admin/orders"],
  ["Kitchens", "/admin/kitchens"], ["Delivery partners", "/admin/delivery-persons"],
  ["Payments", "/admin/payments"], ["Refunds", "/admin/refunds"], ["Reports", "/admin/reports"],
  ["Support tickets", "/admin/support"], ["Audit logs", "/admin/audit-logs"], ["Security events", "/admin/security-events"],
  ["Platform settings", "/admin/settings"],
] as const;
export default function AdminWorkspaceScreen() {
  const query = useQuery({ queryKey: ["mobile", "admin-dashboard"], queryFn: () => getApi<Metrics>("/admin/dashboard") });
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Admin workspace</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}><Text style={styles.eyebrow}>TS KITCHEN · ADMIN</Text><Text style={styles.heroTitle}>Platform overview</Text><Text style={styles.heroSub}>Monitor users, orders, kitchens and payments.</Text></View>
        {query.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {query.error ? <Text style={styles.error}>{getApiErrorMessage(query.error)}</Text> : null}
        {query.data ? <View style={styles.grid}>
          <Metric label="Total users" value={query.data.totalUsers} />
          <Metric label="Customers" value={query.data.totalCustomers} />
          <Metric label="Kitchens" value={query.data.totalKitchens} />
          <Metric label="All orders" value={query.data.totalOrders} />
          <Metric label="Today's orders" value={query.data.todayOrders} />
          <Metric label="Today's paid revenue" value={`₹${Number(query.data.todayPaidRevenue || 0).toFixed(2)}`} />
          <Metric label="Pending refunds" value={query.data.pendingRefunds} />
        </View> : null}
        <View style={styles.commonActions}>
          <Pressable onPress={() => router.push("/messages")} style={styles.commonAction}><Text style={styles.commonText}>Messages</Text></Pressable>
          <Pressable onPress={() => router.push("/notifications")} style={styles.commonAction}><Text style={styles.commonText}>Notifications</Text></Pressable>
          <Pressable onPress={() => router.push("/account")} style={styles.commonAction}><Text style={styles.commonText}>Account</Text></Pressable>
        </View>
        <Text style={styles.section}>Management</Text>
        {sections.map(([label, href]) => <Pressable key={href} onPress={() => router.push(href as never)} style={styles.link}><Text style={styles.linkText}>{label}</Text><Text style={styles.arrow}>›</Text></Pressable>)}
      </ScrollView>
    </SafeAreaView>
  );
}
function Metric({ label, value }: { label: string; value: string | number }) {
  return <View style={styles.metric}><Text style={styles.metricValue}>{value}</Text><Text style={styles.metricLabel}>{label}</Text></View>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { flexDirection: "row", alignItems: "center", gap: 12, padding: 18, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderColor: "#E2E8F0" },
  back: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#FFF7ED", alignItems: "center", justifyContent: "center" },
  backText: { color: "#C2410C", fontSize: 30, lineHeight: 33 },
  title: { color: "#0F172A", fontSize: 20, fontWeight: "900" },
  content: { padding: 18, paddingBottom: 42, gap: 10 },
  hero: { backgroundColor: "#111827", borderRadius: 18, padding: 20, marginBottom: 12 },
  eyebrow: { color: "#FDBA74", fontWeight: "900", fontSize: 10, letterSpacing: 1.5 },
  heroTitle: { color: "#FFFFFF", fontSize: 24, fontWeight: "900", marginTop: 8 },
  heroSub: { color: "#CBD5E1", fontSize: 12, marginTop: 7 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 9, marginBottom: 18 },
  metric: { width: "48%", flexGrow: 1, backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#E2E8F0" },
  metricValue: { color: "#0F172A", fontSize: 21, fontWeight: "900" },
  metricLabel: { color: "#64748B", fontSize: 10, marginTop: 5 },
  commonActions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 10 },
  commonAction: { backgroundColor: "#FFF7ED", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9 },
  commonText: { color: "#C2410C", fontSize: 10, fontWeight: "900" },
  section: { color: "#0F172A", fontSize: 17, fontWeight: "900", marginBottom: 5 },
  link: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 13, padding: 16, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  linkText: { color: "#0F172A", fontSize: 13, fontWeight: "800" },
  arrow: { color: "#EA580C", fontSize: 22 },
  error: { color: "#B91C1C", fontSize: 12 },
});