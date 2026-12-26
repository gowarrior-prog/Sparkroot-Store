"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BarChart3,
  Bell,
  Eye,
  EyeOff,
  FolderTree,
  Globe,
  ImagePlus,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Moon,
  Package,
  Plus,
  RotateCcw,
  ShoppingBag,
  Smartphone,
  Store,
  Sun,
  Users,
  X,
} from "lucide-react";
import { AlertsBell } from "@/components/AlertsBell";
import { Logo } from "@/components/Logo";
import { ProductArt } from "@/components/ProductArt";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { ActiveUsersCard } from "@/components/admin/ActiveUsersCard";
import { InstallsPanel } from "@/components/admin/InstallsPanel";
import { PushPanel } from "@/components/admin/PushPanel";
import { formatPKR } from "@/lib/format";
import { formatOptions, lineKey } from "@/lib/productOptions";
import { calculateOrderStats } from "@/lib/calculations";
import { convertFileToWebp, PRODUCT_BLUR_DATA_URL } from "@/lib/imageWebp";
import { sanitizeClientText } from "@/lib/security/dompurify";
import { useMounted } from "@/hooks/useMounted";
import { useZodForm } from "@/hooks/useZodForm";
import {
  categorySchema,
  changePasswordSchema,
  productSchema,
  type CategoryInput,
  type ChangePasswordInput,
  type ProductInput,
} from "@/lib/schemas";
import { useAdminStore } from "@/store/adminStore";
import { useAuthStore } from "@/store/authStore";
import { useOrdersStore } from "@/store/ordersStore";
import { useThemeStore } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { cn } from "@/lib/utils";
import { createSupabaseBrowserClient } from "@/lib/supabase";
import type { AlertItem, Order, Product } from "@/types/store";

type AdminTab =
  | "dashboard"
  | "products"
  | "categories"
  | "orders"
  | "customers"
  | "returns"
  | "messages"
  | "notifications"
  | "installs"
  | "analytics"
  | "password";

const ORDER_FLOW: Order["status"][] = [
  "Pending",
  "Confirmed",
  "Dispatched",
  "Delivered",
];

function formatCompactPKR(amount: number): string {
  if (amount >= 1000000) return `${(amount / 1000000).toFixed(1)}M`;
  if (amount >= 1000) return `${Math.round(amount / 1000)}k`;
  return String(amount);
}

export function AdminClient() {
  const router = useRouter();
  const mounted = useMounted();
  // Notifications open /admin?tab=orders or /admin?tab=messages
  const tabParam = useSearchParams().get("tab");
  const [tab, setTab] = useState<AdminTab>(
    tabParam === "orders" || tabParam === "messages" || tabParam === "installs"
      ? tabParam
      : "dashboard"
  );
  const [search, setSearch] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [msgTargetId, setMsgTargetId] = useState<string | null>(null);
  const [msgSubject, setMsgSubject] = useState("Update from SparkRoot");
  const [msgBody, setMsgBody] = useState("");
  const [sendingDirectMsg, setSendingDirectMsg] = useState(false);
  const [liveCustomerPages, setLiveCustomerPages] = useState<
    Record<string, string>
  >({});
  const [returnSearch, setReturnSearch] = useState("");
  const [messageSearch, setMessageSearch] = useState("");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [sendingReplyId, setSendingReplyId] = useState<string | null>(null);
  const [catFilter, setCatFilter] = useState("all");
  const [orderFilter, setOrderFilter] = useState<string>("all");
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productFormOpen, setProductFormOpen] = useState(false);
  const [prodImages, setProdImages] = useState<
    Array<{ dataUrl: string; sizeKB?: number }>
  >([]);
  const [prodColors, setProdColors] = useState<
    Array<{ name: string; hex: string }>
  >([
    { name: "Graphite", hex: "#3A3A40" },
    { name: "Silver", hex: "#C9CCD2" },
  ]);
  const [prodSizes, setProdSizes] = useState<string[]>(["S", "M", "L"]);
  const [customColorName, setCustomColorName] = useState("");
  const [customColorHex, setCustomColorHex] = useState("#0B0B0C");
  const [customSizeInput, setCustomSizeInput] = useState("");
  const [convertingWebp, setConvertingWebp] = useState(false);

  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const showToast = useToastStore((s) => s.showToast);

  const orders = useOrdersStore((s) => s.orders);
  const syncOrderStatus = useOrdersStore((s) => s.syncOrderStatus);

  const changeOrderStatus = async (id: string, status: Order["status"]) => {
    try {
      await syncOrderStatus(id, status);
      showToast(`Order #${id} → ${status}`);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "Failed to update order",
        "danger"
      );
    }
  };

  const openAlert = (alert: AlertItem) => {
    setSearch("");
    setTab(alert.kind === "message" ? "messages" : "orders");
  };

  const {
    products,
    categories,
    customers,
    messages,
    returns,
    settings,
    fetchProducts,
    fetchCategories,
    fetchStorefrontMeta,
    fetchAdminInbox,
    createProduct,
    editProduct,
    removeProduct,
    createCategory,
    removeCategory,
    markMessageReplied,
    updateReturnStatus,
    updateSettings,
  } = useAdminStore();

  useEffect(() => {
    if (tab !== "customers") return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    let cancelled = false;
    let activeChannel: ReturnType<typeof supabase.channel> | null = null;

    const timer = setTimeout(() => {
      if (cancelled) return;
      const channel = supabase.channel("online-users");
      activeChannel = channel;

      const syncPresence = () => {
        if (cancelled) return;
        const state = channel.presenceState<{
          pathname?: string;
          userId?: string | null;
        }>();
        const nextMap: Record<string, string> = {};
        for (const metas of Object.values(state)) {
          const latest = metas[metas.length - 1];
          if (typeof latest?.userId === "string" && latest.userId.length > 0) {
            nextMap[latest.userId] =
              typeof latest.pathname === "string" && latest.pathname.length > 0
                ? latest.pathname
                : "/";
          }
        }
        setLiveCustomerPages(nextMap);
      };

      channel
        .on("presence", { event: "sync" }, syncPresence)
        .on("presence", { event: "join" }, syncPresence)
        .on("presence", { event: "leave" }, syncPresence)
        .subscribe((status) => {
          if (!cancelled && status === "SUBSCRIBED") {
            syncPresence();
          }
        });
    }, 100);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (activeChannel) {
        void activeChannel.unsubscribe();
      }
    };
  }, [tab]);

  useEffect(() => {
    void fetchProducts();
    void fetchCategories();
    void fetchStorefrontMeta();
    void fetchAdminInbox();
  }, [fetchAdminInbox, fetchCategories, fetchProducts, fetchStorefrontMeta]);

  const [confirmAction, setConfirmAction] = useState<
    | { type: "signout" }
    | { type: "delete-product"; id: string; name: string }
    | { type: "delete-category"; id: string; name: string }
    | { type: "toggle-site-blank"; nextBlank: boolean }
    | null
  >(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    setConfirmBusy(true);
    try {
      if (confirmAction.type === "signout") {
        logout();
        void fetch("/api/auth/logout", { method: "POST" });
        setConfirmAction(null);
        router.push("/login");
      } else if (confirmAction.type === "delete-product") {
        await removeProduct(confirmAction.id);
        showToast(`Deleted ${confirmAction.name}`);
        setConfirmAction(null);
      } else if (confirmAction.type === "delete-category") {
        await removeCategory(confirmAction.id);
        showToast(`Deleted ${confirmAction.name}`);
        setConfirmAction(null);
      } else if (confirmAction.type === "toggle-site-blank") {
        const res = await fetch("/api/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ siteBlank: confirmAction.nextBlank }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          settings?: { siteBlank?: boolean };
          error?: string;
        };
        if (!res.ok) {
          throw new Error(json.error || "Failed to update site visibility");
        }
        const nextVal = Boolean(json.settings?.siteBlank ?? confirmAction.nextBlank);
        updateSettings({ siteBlank: nextVal });
        showToast(
          nextVal
            ? "Website is now blank (404 active for public)"
            : "Website is now live again"
        );
        setConfirmAction(null);
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Action failed",
        "danger"
      );
    } finally {
      setConfirmBusy(false);
    }
  };

  // Forms
  const prodForm = useZodForm<ProductInput>({
    schema: productSchema as never,
    initialValues: {
      name: "",
      category: "Watches",
      price: 3500,
      compareAtPrice: 0,
      tag: "New",
      stock: 15,
      description: "",
      svgKey: "aero-watch",
    },
  });

  const catForm = useZodForm<CategoryInput>({
    schema: categorySchema,
    initialValues: {
      name: "",
      slug: "",
      description: "",
      tint: "#9AA3B2",
    },
  });

  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);

  const passwordForm = useZodForm<ChangePasswordInput>({
    schema: changePasswordSchema,
    initialValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const openAddProduct = () => {
    setEditingProduct(null);
    setProdImages([]);
    setProdColors([
      { name: "Graphite", hex: "#3A3A40" },
      { name: "Silver", hex: "#C9CCD2" },
    ]);
    setProdSizes(["S", "M", "L"]);
    prodForm.reset({
      name: "",
      category: categories[0]?.name ?? "Watches",
      price: 3500,
      compareAtPrice: 0,
      tag: "New",
      stock: 15,
      description: "",
      svgKey: "aero-watch",
    });
    setProductFormOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProduct(p);
    setProdImages((p.images ?? []).map((dataUrl) => ({ dataUrl })));
    setProdColors(
      Array.isArray(p.colors)
        ? p.colors
        : [
            { name: "Graphite", hex: "#3A3A40" },
            { name: "Silver", hex: "#C9CCD2" },
          ]
    );
    setProdSizes(Array.isArray(p.sizes) ? p.sizes : ["S", "M", "L"]);
    prodForm.reset({
      name: p.name,
      category: p.category,
      price: p.price,
      compareAtPrice: p.compareAtPrice ?? 0,
      tag: p.tag ?? "",
      stock: p.stock,
      description: p.description,
      svgKey: p.svgKey,
    });
    setProductFormOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setConvertingWebp(true);
    try {
      const uploaded = await Promise.all(
        files.map(async (f) => {
          const conv = await convertFileToWebp(f, {
            maxWidth: 1000,
            quality: 0.82,
          });
          // Try uploading WebP blob to Supabase Storage bucket "Spark-prod"
          try {
            const fd = new FormData();
            fd.append(
              "file",
              new File([conv.blob], `${Date.now()}.webp`, {
                type: "image/webp",
              })
            );
            const res = await fetch("/api/upload", {
              method: "POST",
              body: fd,
            });
            if (res.ok) {
              const json = (await res.json()) as { url?: string };
              if (json.url) {
                return { dataUrl: json.url, sizeKB: conv.sizeKB };
              }
            }
          } catch {
            // Fall back to compressed WebP dataUrl if Supabase Storage isn't reachable
          }
          return { dataUrl: conv.dataUrl, sizeKB: conv.sizeKB };
        })
      );
      setProdImages((prev) => [...prev, ...uploaded]);
      showToast(`Converted ${uploaded.length} image(s) to WebP`);
    } catch {
      showToast("Could not convert image to WebP", "danger");
    } finally {
      setConvertingWebp(false);
      e.target.value = "";
    }
  };

  const handleSaveProduct = prodForm.handleSubmit(async (data) => {
    const imageUrls = prodImages.map((img) => img.dataUrl);

    // Auto-include any pending custom colour or custom size typed by user
    const finalColors = [...prodColors];
    const pendingColor = customColorName.trim();
    if (
      pendingColor &&
      !finalColors.some(
        (c) => c.name.toLowerCase() === pendingColor.toLowerCase()
      )
    ) {
      finalColors.push({ name: pendingColor, hex: customColorHex });
      setCustomColorName("");
    }

    const finalSizes = [...prodSizes];
    const pendingSize = customSizeInput.trim();
    if (pendingSize && !finalSizes.includes(pendingSize)) {
      finalSizes.push(pendingSize);
      setCustomSizeInput("");
    }

    try {
      if (editingProduct) {
        await editProduct(editingProduct.id, {
          name: data.name,
          category: data.category,
          price: Number(data.price),
          compareAtPrice: data.compareAtPrice
            ? Number(data.compareAtPrice)
            : undefined,
          tag: data.tag || undefined,
          stock: Number(data.stock),
          description: data.description,
          svgKey: data.svgKey,
          images: imageUrls,
          colors: finalColors,
          sizes: finalSizes,
        });
        showToast(`Updated ${data.name}`);
      } else {
        await createProduct({
          name: data.name,
          category: data.category,
          price: Number(data.price),
          compareAtPrice: data.compareAtPrice
            ? Number(data.compareAtPrice)
            : undefined,
          tag: data.tag || undefined,
          stock: Number(data.stock),
          description: data.description,
          svgKey: data.svgKey,
          images: imageUrls,
          colors: finalColors,
          sizes: finalSizes,
        });
        showToast(`Added ${data.name}`);
      }
      setProductFormOpen(false);
      setEditingProduct(null);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save product",
        "danger"
      );
    }
  });

  const handleAddCategory = catForm.handleSubmit(async (data) => {
    try {
      await createCategory({
        name: data.name,
        slug: data.slug,
        description: data.description,
        tint: data.tint,
      });
      showToast(`Added category ${data.name}`);
      catForm.reset();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to add category",
        "danger"
      );
    }
  });

  const handleSendReply = async (messageId: string) => {
    const replyText = (replyDrafts[messageId] ?? "").trim();
    if (!replyText) {
      showToast("Please write a reply first", "danger");
      return;
    }
    setSendingReplyId(messageId);
    try {
      const res = await fetch(`/api/messages/${messageId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ replyText }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        showToast(json.error || "Failed to send reply", "danger");
        return;
      }
      markMessageReplied(messageId, replyText);
      setReplyDrafts((prev) => ({ ...prev, [messageId]: "" }));
      showToast("Reply sent to customer");
    } catch {
      showToast("Failed to send reply", "danger");
    } finally {
      setSendingReplyId(null);
    }
  };

  const handleChangePassword = passwordForm.handleSubmit(async (data) => {
    setPwSaving(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        showToast(json.error || "Failed to change password", "danger");
        return;
      }
      passwordForm.reset();
      showToast("Admin password updated successfully");
    } catch {
      showToast("Unable to update password right now", "danger");
    } finally {
      setPwSaving(false);
    }
  });

  const orderStats = useMemo(() => calculateOrderStats(orders), [orders]);
  const pendingOrdersCount = orderStats.pendingCount;
  const openReturnsCount = returns.filter((r) => r.status === "Requested").length;
  const unreadMessagesCount = messages.filter((m) => m.status === "Unread").length;

  const navTabs: Array<{
    key: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }> = [
    { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { key: "products", label: "Products", icon: Package, count: products.length },
    { key: "categories", label: "Categories", icon: FolderTree },
    {
      key: "orders",
      label: "Orders",
      icon: ShoppingBag,
      count: pendingOrdersCount || undefined,
    },
    { key: "customers", label: "Customers", icon: Users },
    {
      key: "returns",
      label: "Returns",
      icon: RotateCcw,
      count: openReturnsCount || undefined,
    },
    {
      key: "messages",
      label: "Messages",
      icon: Mail,
      count: unreadMessagesCount || undefined,
    },
    { key: "notifications", label: "Notifications", icon: Bell },
    { key: "installs", label: "App installs", icon: Smartphone },
    { key: "analytics", label: "Analytics", icon: BarChart3 },
    { key: "password", label: "Change password", icon: Lock },
  ];

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const catOk = catFilter === "all" || p.categorySlug === catFilter;
      const qOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [catFilter, products, search]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const stOk = orderFilter === "all" || o.status === orderFilter;
      const qOk =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q);
      return stOk && qOk;
    });
  }, [orderFilter, orders, search]);

  const totalRevenue = orderStats.totalRevenue;

  const analyticsData = useMemo(() => {
    const now = new Date();
    const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const monthLabels = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];

    const weekBuckets = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now);
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - (6 - i));
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      return { key, day: dayLabels[d.getDay()], val: 0 };
    });
    const weekMap = new Map(weekBuckets.map((b) => [b.key, b]));

    const monthBuckets = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      return { key, month: monthLabels[d.getMonth()], amount: 0 };
    });
    const monthMap = new Map(monthBuckets.map((b) => [b.key, b]));

    const statusCounts: Record<Order["status"], number> = {
      Pending: 0,
      Confirmed: 0,
      Dispatched: 0,
      Delivered: 0,
      Cancelled: 0,
    };

    let activeOrdersCount = 0;
    for (const o of orders) {
      statusCounts[o.status] = (statusCounts[o.status] ?? 0) + 1;
      const created = new Date(o.createdAt);
      if (Number.isNaN(created.getTime())) continue;

      const dayKey = `${created.getFullYear()}-${created.getMonth()}-${created.getDate()}`;
      const wb = weekMap.get(dayKey);
      if (wb) wb.val += 1;

      if (o.status !== "Cancelled") {
        activeOrdersCount += 1;
        const mKey = `${created.getFullYear()}-${created.getMonth()}`;
        const mb = monthMap.get(mKey);
        if (mb) mb.amount += o.total;
      }
    }

    const maxWeek = Math.max(1, ...weekBuckets.map((b) => b.val));
    const maxMonth = Math.max(1, ...monthBuckets.map((b) => b.amount));

    return {
      weeklyOrders: weekBuckets.map((b) => ({
        day: b.day,
        val: b.val,
        h: b.val > 0 ? `${Math.max(10, Math.round((b.val / maxWeek) * 100))}%` : "4px",
      })),
      monthlyRevenue: monthBuckets.map((b) => ({
        month: b.month,
        amount: b.amount,
        val: formatCompactPKR(b.amount),
        h:
          b.amount > 0
            ? `${Math.max(10, Math.round((b.amount / maxMonth) * 100))}%`
            : "4px",
      })),
      avgOrderValue:
        activeOrdersCount > 0 ? Math.round(totalRevenue / activeOrdersCount) : 0,
      statusCounts,
    };
  }, [orders, totalRevenue]);

  // Protected Route Gate
  if (mounted && (!user || user.role !== "admin")) {
    return (
      <div className="min-h-screen bg-bg text-fg flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-[28px] border border-line bg-card p-8 text-center space-y-5 animate-fade-up">
          <div className="w-14 h-14 rounded-full bg-tile grid place-items-center mx-auto">
            <Lock className="h-6 w-6 text-fg" />
          </div>
          <h1 className="font-heading text-2xl font-bold text-fg">
            Admin access required
          </h1>
          <p className="text-sm text-muted leading-relaxed">
            Sign in with your authorized admin account to access the dashboard.
          </p>
          <div className="flex flex-col gap-2.5 pt-1">
            <Link
              href="/login"
              prefetch={false}
              className="inline-flex items-center justify-center h-12 rounded-full bg-accent text-accent-fg text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              Go to Sign in
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const inputClass = (hasError?: boolean) =>
    cn(
      "w-full h-12 rounded-[14px] border-[1.5px] bg-card px-3.5 text-[15px] text-fg placeholder:text-muted focus:outline-none focus:border-fg",
      hasError ? "border-danger" : "border-line"
    );

  return (
    <div className="min-h-screen bg-bg text-fg flex flex-col lg:flex-row">
      {/* Mobile Top Header + Horizontal Tabs */}
      <header className="lg:hidden sticky top-0 z-30 bg-card/95 backdrop-blur-md border-b border-line">
        <div className="flex items-center justify-between gap-3 px-4 h-16">
          <Link href="/">
            <Logo size="sm" subtitle="ADMIN" />
          </Link>
          <div className="flex items-center gap-1.5">
            <AlertsBell onSelect={openAlert} />
            <Link
              href="/"
              aria-label="View store"
              className="h-9 w-9 rounded-full grid place-items-center text-muted hover:text-fg hover:bg-tile transition-colors"
            >
              <Store className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="h-9 w-9 rounded-full grid place-items-center text-muted hover:text-fg hover:bg-tile transition-colors cursor-pointer"
            >
              {mounted && theme === "sparkroot-dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setConfirmAction({ type: "signout" })}
              aria-label="Sign out"
              className="h-9 w-9 rounded-full grid place-items-center text-danger hover:bg-tile transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
        <nav
          aria-label="Admin sections"
          className="flex items-center gap-1.5 px-4 pb-3 overflow-x-auto no-scrollbar"
        >
          {navTabs.map((t) => {
            const active = tab === t.key;
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => {
                  setTab(t.key);
                  setSearch("");
                }}
                className={cn(
                  "shrink-0 inline-flex items-center gap-2 h-9 px-3.5 rounded-full text-xs font-semibold transition-colors cursor-pointer",
                  active
                    ? "bg-fg text-bg"
                    : "bg-tile text-fg hover:bg-line/70"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
                {t.count !== undefined && t.count > 0 && (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-yellow text-[#0B0B0C] text-[10px] font-bold grid place-items-center">
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:flex w-[264px] shrink-0 bg-card border-r border-line flex-col sticky top-0 h-screen">
        <div className="px-5 pt-6 pb-4 border-b border-line/60">
          <Link href="/" className="inline-block">
            <Logo size="sm" subtitle="ADMIN" />
          </Link>
        </div>

        <nav
          aria-label="Admin sections"
          className="flex-1 overflow-y-auto px-3 py-4 space-y-1"
        >
          {navTabs.map((t) => {
            const active = tab === t.key;
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => {
                  setTab(t.key);
                  setSearch("");
                }}
                className={cn(
                  "w-full flex items-center justify-between gap-2.5 h-11 px-3.5 rounded-[14px] text-[14px] font-semibold transition-colors cursor-pointer",
                  active
                    ? "bg-fg text-bg"
                    : "bg-transparent text-fg hover:bg-tile"
                )}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{t.label}</span>
                </span>
                {t.count !== undefined && t.count > 0 && (
                  <span className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-yellow text-[#0B0B0C] text-xs font-bold grid place-items-center shrink-0">
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="px-3 py-4 border-t border-line space-y-1">
          <Link
            href="/"
            className="flex items-center gap-2.5 h-10 px-3.5 rounded-[14px] text-sm font-medium text-muted hover:text-fg hover:bg-tile transition-colors"
          >
            <Store className="h-4 w-4 shrink-0" />
            <span>View store</span>
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center gap-2.5 h-10 px-3.5 rounded-[14px] text-sm font-medium text-muted hover:text-fg hover:bg-tile text-left cursor-pointer"
          >
            {mounted && theme === "sparkroot-dark" ? (
              <>
                <Sun className="h-4 w-4 shrink-0" />
                <span>Light mode</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 shrink-0" />
                <span>Dark mode</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => setConfirmAction({ type: "signout" })}
            className="w-full flex items-center gap-2.5 h-10 px-3.5 rounded-[14px] text-sm font-medium text-danger hover:bg-tile text-left cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-5 sm:p-8 lg:p-10 pb-20 space-y-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-3xl sm:text-4xl font-bold capitalize text-fg">
              {tab}
            </h1>
            <p className="text-sm text-muted mt-0.5">
              Manage SparkRoot store operations
            </p>
          </div>
          <AlertsBell onSelect={openAlert} className="hidden lg:block" />
        </div>

        {/* 1. DASHBOARD */}
        {tab === "dashboard" && (
          <div className="space-y-6 animate-fade-up">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="p-5 rounded-[24px] bg-card border border-line space-y-1">
                <span className="text-xs font-semibold tracking-[0.12em] uppercase text-muted">
                  Total revenue
                </span>
                <p className="font-heading text-3xl font-bold text-fg tabular-nums">
                  {formatPKR(totalRevenue)}
                </p>
                <span className="text-xs font-semibold text-fg">
                  COD active
                </span>
              </div>
              <div className="p-5 rounded-[24px] bg-card border border-line space-y-1">
                <span className="text-xs font-semibold tracking-[0.12em] uppercase text-muted">
                  Orders
                </span>
                <p className="font-heading text-3xl font-bold text-fg">
                  {orders.length}
                </p>
                <span className="text-xs font-semibold text-muted">
                  {pendingOrdersCount} pending
                </span>
              </div>
              <div className="p-5 rounded-[24px] bg-card border border-line space-y-1">
                <span className="text-xs font-semibold tracking-[0.12em] uppercase text-muted">
                  Products
                </span>
                <p className="font-heading text-3xl font-bold text-fg">
                  {products.length}
                </p>
                <span className="text-xs font-semibold text-muted">
                  {categories.length} categories
                </span>
              </div>
              <div className="p-5 rounded-[24px] bg-card border border-line space-y-1">
                <span className="text-xs font-semibold tracking-[0.12em] uppercase text-muted">
                  Customers
                </span>
                <p className="font-heading text-3xl font-bold text-fg">
                  {customers.length}
                </p>
                <span className="text-xs font-semibold text-muted">
                  {unreadMessagesCount} unread messages
                </span>
              </div>
            </div>

            <ActiveUsersCard />

            {/* Website Blank / 404 Mode Control */}
            <div className="p-6 rounded-[24px] bg-card border border-line flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div
                  className={cn(
                    "h-11 w-11 rounded-2xl grid place-items-center shrink-0",
                    settings.siteBlank
                      ? "bg-danger/10 text-danger"
                      : "bg-tile text-fg"
                  )}
                >
                  {settings.siteBlank ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Globe className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-heading text-base font-bold text-fg">
                      Website Visibility
                    </h2>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                        settings.siteBlank
                          ? "bg-danger/10 text-danger"
                          : "bg-tile text-fg"
                      )}
                    >
                      {settings.siteBlank ? "Blank (404 Active)" : "Live"}
                    </span>
                  </div>
                  <p className="text-xs text-muted mt-0.5">
                    {settings.siteBlank
                      ? "All public pages and APIs are returning 404. Only /admin and /login remain accessible."
                      : "Storefront is live for all visitors. Enable Blank mode to show 404 across the entire public site."}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  setConfirmAction({
                    type: "toggle-site-blank",
                    nextBlank: !Boolean(settings.siteBlank),
                  })
                }
                className={cn(
                  "h-11 px-5 rounded-full text-sm font-semibold transition-all cursor-pointer active:scale-[0.98]",
                  settings.siteBlank
                    ? "bg-accent text-accent-fg hover:opacity-90"
                    : "border-[1.5px] border-danger text-danger hover:bg-danger/10"
                )}
              >
                {settings.siteBlank ? "Restore Live Site" : "Make Site Blank (404)"}
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 p-6 rounded-[24px] bg-card border border-line space-y-4">
                <h2 className="font-heading text-base font-semibold">
                  Orders this week
                </h2>
                <div className="flex items-end gap-3 h-48">
                  {analyticsData.weeklyOrders.map((b) => (
                    <div
                      key={b.day}
                      title={`${b.day}: ${b.val} orders`}
                      className="flex-1 h-full flex flex-col justify-end items-center gap-2"
                    >
                      <span className="text-xs text-muted tabular-nums">
                        {b.val}
                      </span>
                      <div
                        className="w-full max-w-[44px] rounded-t-[10px] rounded-b-[4px] bg-accent transition-all duration-300"
                        style={{ height: b.h }}
                      />
                    </div>
                  ))}
                </div>
                <div className="flex gap-3">
                  {analyticsData.weeklyOrders.map((b) => (
                    <span
                      key={b.day}
                      className="flex-1 text-center text-xs text-muted"
                    >
                      {b.day}
                    </span>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 p-6 rounded-[24px] bg-card border border-line space-y-2">
                <h2 className="font-heading text-base font-semibold mb-2">
                  Needs attention
                </h2>
                <button
                  type="button"
                  onClick={() => setTab("orders")}
                  className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-tile text-sm text-left cursor-pointer"
                >
                  <span>{pendingOrdersCount} orders awaiting dispatch</span>
                  <span className="font-semibold text-muted">Review</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab("returns")}
                  className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-tile text-sm text-left cursor-pointer"
                >
                  <span>{openReturnsCount} return requests</span>
                  <span className="font-semibold text-muted">Open</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab("messages")}
                  className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-tile text-sm text-left cursor-pointer"
                >
                  <span>{unreadMessagesCount} unread messages</span>
                  <span className="font-semibold text-muted">Reply</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 2. PRODUCTS */}
        {tab === "products" && (
          <div className="space-y-5 animate-fade-up">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products"
                className="h-12 w-full sm:w-80 rounded-[14px] border-[1.5px] border-line bg-card px-4 text-sm text-fg focus:outline-none focus:border-fg"
              />
              <button
                type="button"
                onClick={openAddProduct}
                className="h-11 px-5 rounded-full bg-accent text-accent-fg text-sm font-semibold hover:opacity-90 cursor-pointer"
              >
                Add product
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setCatFilter("all")}
                className={cn(
                  "h-10 px-4 rounded-full border-[1.5px] text-sm font-semibold cursor-pointer",
                  catFilter === "all"
                    ? "bg-fg text-bg border-fg"
                    : "border-line text-fg hover:bg-tile"
                )}
              >
                All
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCatFilter(c.slug)}
                  className={cn(
                    "h-10 px-4 rounded-full border-[1.5px] text-sm font-semibold cursor-pointer",
                    catFilter === c.slug
                      ? "bg-fg text-bg border-fg"
                      : "border-line text-fg hover:bg-tile"
                  )}
                >
                  {c.name}
                </button>
              ))}
            </div>

            {productFormOpen && (
              <form
                onSubmit={handleSaveProduct}
                noValidate
                className="p-6 rounded-[24px] bg-tile space-y-4 animate-fade-up"
              >
                <h2 className="font-heading text-lg font-bold">
                  {editingProduct ? `Edit ${editingProduct.name}` : "New product"}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[13px] font-semibold">Name</label>
                    <input
                      name="name"
                      value={prodForm.values.name}
                      onChange={prodForm.onChange}
                      onBlur={prodForm.onBlur}
                      placeholder="e.g. Leather Wallet"
                      className={inputClass(Boolean(prodForm.errors.name))}
                    />
                    {prodForm.errors.name && (
                      <span className="text-xs text-danger">
                        {prodForm.errors.name}
                      </span>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[13px] font-semibold">Category</label>
                    <select
                      name="category"
                      value={prodForm.values.category}
                      onChange={prodForm.onChange}
                      className={inputClass(Boolean(prodForm.errors.category))}
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[13px] font-semibold">
                      Price (Rs.)
                    </label>
                    <input
                      name="price"
                      type="number"
                      value={prodForm.values.price}
                      onChange={prodForm.onChange}
                      onBlur={prodForm.onBlur}
                      className={inputClass(Boolean(prodForm.errors.price))}
                    />
                    {prodForm.errors.price && (
                      <span className="text-xs text-danger">
                        {prodForm.errors.price}
                      </span>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[13px] font-semibold">Stock</label>
                    <input
                      name="stock"
                      type="number"
                      value={prodForm.values.stock}
                      onChange={prodForm.onChange}
                      onBlur={prodForm.onBlur}
                      className={inputClass(Boolean(prodForm.errors.stock))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[13px] font-semibold">Tag</label>
                    <input
                      name="tag"
                      value={prodForm.values.tag ?? ""}
                      onChange={prodForm.onChange}
                      placeholder="New / Sale"
                      className={inputClass()}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[13px] font-semibold">Description</label>
                  <textarea
                    name="description"
                    value={prodForm.values.description}
                    onChange={prodForm.onChange}
                    onBlur={prodForm.onBlur}
                    placeholder="Product details..."
                    className="w-full min-h-[90px] rounded-[14px] border-[1.5px] border-line bg-card p-3.5 text-[15px] text-fg focus:outline-none focus:border-fg"
                  />
                  {prodForm.errors.description && (
                    <span className="text-xs text-danger">
                      {prodForm.errors.description}
                    </span>
                  )}
                </div>

                {/* Images (Auto-converted to WebP) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[13px] font-semibold">
                      Images (auto-compressed to WebP)
                    </label>
                    <label className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-line bg-card text-xs font-semibold text-fg hover:bg-bg transition-colors cursor-pointer">
                      <ImagePlus className="h-3.5 w-3.5" />
                      <span>
                        {convertingWebp ? "Converting..." : "Upload images"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {prodImages.length > 0 && (
                    <div className="flex flex-wrap gap-3">
                      {prodImages.map((img, idx) => (
                        <div
                          key={`${img.dataUrl.slice(0, 20)}-${idx}`}
                          className="relative w-20 h-20 rounded-2xl overflow-hidden border border-line bg-card"
                        >
                          <Image
                            src={img.dataUrl}
                            alt={`Preview ${idx + 1}`}
                            fill
                            sizes="80px"
                            unoptimized={img.dataUrl.startsWith("data:")}
                            className="object-cover"
                          />
                          {img.sizeKB && (
                            <span className="absolute bottom-1 left-1 rounded-full bg-bg/90 px-1.5 py-0.5 text-[9px] font-semibold text-fg">
                              {img.sizeKB}KB
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setProdImages((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            aria-label="Remove image"
                            className="absolute top-1 right-1 h-5 w-5 rounded-full bg-fg text-bg grid place-items-center cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Colors */}
                <div className="space-y-2.5">
                  <label className="text-[13px] font-semibold block">
                    Colours
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    {[
                      { name: "Graphite", hex: "#3A3A40" },
                      { name: "Silver", hex: "#C9CCD2" },
                      { name: "Sand", hex: "#D9C3A0" },
                      { name: "Black", hex: "#0B0B0C" },
                      { name: "White", hex: "#F5F5F2" },
                      { name: "Navy", hex: "#23395B" },
                      { name: "Sage", hex: "#8FA895" },
                      ...prodColors.filter(
                        (pc) =>
                          ![
                            "graphite",
                            "silver",
                            "sand",
                            "black",
                            "white",
                            "navy",
                            "sage",
                          ].includes(pc.name.toLowerCase())
                      ),
                    ].map((preset) => {
                      const active = prodColors.some(
                        (c) => c.name.toLowerCase() === preset.name.toLowerCase()
                      );
                      return (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() =>
                            setProdColors((prev) =>
                              active
                                ? prev.filter(
                                    (c) =>
                                      c.name.toLowerCase() !==
                                      preset.name.toLowerCase()
                                  )
                                : [...prev, preset]
                            )
                          }
                          className={cn(
                            "inline-flex items-center gap-1.5 h-8 px-3 rounded-full border text-xs font-medium transition-colors cursor-pointer",
                            active
                              ? "border-fg bg-fg text-bg"
                              : "border-line bg-card text-fg"
                          )}
                        >
                          <span
                            className="h-3 w-3 rounded-full border border-black/20"
                            style={{ backgroundColor: preset.hex }}
                          />
                          <span>{preset.name}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <input
                      type="color"
                      value={customColorHex}
                      onChange={(e) => setCustomColorHex(e.target.value)}
                      aria-label="Custom colour picker"
                      className="h-9 w-9 rounded-lg border border-line bg-card p-0.5 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={customColorName}
                      onChange={(e) => setCustomColorName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          const name =
                            customColorName.trim() ||
                            customColorHex.toUpperCase();
                          setProdColors((prev) =>
                            prev.some(
                              (c) =>
                                c.name.toLowerCase() === name.toLowerCase() &&
                                c.hex.toLowerCase() ===
                                  customColorHex.toLowerCase()
                            )
                              ? prev
                              : [...prev, { name, hex: customColorHex }]
                          );
                          setCustomColorName("");
                        }
                      }}
                      placeholder="Custom colour name (optional)"
                      className="h-9 w-52 rounded-full border border-line bg-card px-3 text-xs text-fg"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const name =
                          customColorName.trim() ||
                          customColorHex.toUpperCase();
                        setProdColors((prev) =>
                          prev.some(
                            (c) =>
                              c.name.toLowerCase() === name.toLowerCase() &&
                              c.hex.toLowerCase() ===
                                customColorHex.toLowerCase()
                          )
                            ? prev
                            : [...prev, { name, hex: customColorHex }]
                        );
                        setCustomColorName("");
                      }}
                      className="inline-flex items-center gap-1 h-9 px-3.5 rounded-full border border-line bg-card text-xs font-semibold hover:bg-bg cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add colour</span>
                    </button>
                  </div>
                </div>

                {/* Sizes */}
                <div className="space-y-2.5">
                  <label className="text-[13px] font-semibold block">
                    Sizes / Options
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    {Array.from(
                      new Set([
                        "XS",
                        "S",
                        "M",
                        "L",
                        "XL",
                        "Free Size",
                        "38 mm",
                        "40 mm",
                        "42 mm",
                        ...prodSizes,
                      ])
                    ).map((sz) => {
                      const active = prodSizes.includes(sz);
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() =>
                            setProdSizes((prev) =>
                              active
                                ? prev.filter((x) => x !== sz)
                                : [...prev, sz]
                            )
                          }
                          className={cn(
                            "h-8 px-3 rounded-full border text-xs font-semibold transition-colors cursor-pointer",
                            active
                              ? "border-fg bg-fg text-bg"
                              : "border-line bg-card text-fg"
                          )}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={customSizeInput}
                      onChange={(e) => setCustomSizeInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          const val = customSizeInput.trim();
                          if (!val || prodSizes.includes(val)) return;
                          setProdSizes((prev) => [...prev, val]);
                          setCustomSizeInput("");
                        }
                      }}
                      placeholder="Custom size (e.g. 250ml)"
                      className="h-9 w-44 rounded-full border border-line bg-card px-3 text-xs text-fg"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const val = customSizeInput.trim();
                        if (!val || prodSizes.includes(val)) return;
                        setProdSizes((prev) => [...prev, val]);
                        setCustomSizeInput("");
                      }}
                      className="inline-flex items-center gap-1 h-9 px-3.5 rounded-full border border-line bg-card text-xs font-semibold hover:bg-bg cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add size</span>
                    </button>
                  </div>
                </div>

                <div className="flex gap-2.5">
                  <button
                    type="submit"
                    className="h-11 px-5 rounded-full bg-accent text-accent-fg text-sm font-semibold cursor-pointer"
                  >
                    {editingProduct ? "Save changes" : "Create product"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setProductFormOpen(false)}
                    className="h-11 px-5 rounded-full border-[1.5px] border-line text-sm font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-3">
              {filteredProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center gap-4 p-4 sm:px-5 rounded-[20px] bg-card border border-line"
                >
                  <span className="relative w-12 h-12 rounded-[14px] bg-tile grid place-items-center shrink-0 overflow-hidden">
                    {p.images && p.images.length > 0 ? (
                      <Image
                        src={p.images[0]}
                        alt={p.name}
                        fill
                        sizes="48px"
                        placeholder="blur"
                        blurDataURL={PRODUCT_BLUR_DATA_URL}
                        unoptimized={p.images[0].startsWith("data:")}
                        className="object-cover"
                      />
                    ) : (
                      <ProductArt svgKey={p.svgKey} className="w-7 h-7 text-fg" />
                    )}
                  </span>
                  <div className="flex-[2_1_180px] min-w-0">
                    <p className="font-semibold text-base text-fg truncate">
                      {p.name}
                    </p>
                    <p className="text-sm text-muted">{p.category}</p>
                  </div>
                  <span className="flex-1 text-[15px] font-semibold tabular-nums">
                    {formatPKR(p.price)}
                  </span>
                  <span className="flex-1 text-sm text-muted">
                    {p.stock} in stock
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEditProduct(p)}
                      className="h-10 px-4 rounded-full border-[1.5px] border-line text-sm font-semibold hover:bg-tile cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmAction({
                          type: "delete-product",
                          id: p.id,
                          name: p.name,
                        })
                      }
                      className="h-10 px-4 rounded-full border-[1.5px] border-danger text-sm font-semibold text-danger hover:bg-tile cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. CATEGORIES */}
        {tab === "categories" && (
          <div className="space-y-5 animate-fade-up">
            <form
              onSubmit={handleAddCategory}
              noValidate
              className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end p-5 rounded-[24px] bg-tile"
            >
              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold">Name</label>
                <input
                  name="name"
                  value={catForm.values.name}
                  onChange={catForm.onChange}
                  placeholder="e.g. Footwear"
                  className={inputClass(Boolean(catForm.errors.name))}
                />
                {catForm.errors.name && (
                  <span className="text-xs text-danger">
                    {catForm.errors.name}
                  </span>
                )}
              </div>
              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold">Slug</label>
                <input
                  name="slug"
                  value={catForm.values.slug}
                  onChange={catForm.onChange}
                  placeholder="footwear"
                  className={inputClass(Boolean(catForm.errors.slug))}
                />
                {catForm.errors.slug && (
                  <span className="text-xs text-danger">
                    {catForm.errors.slug}
                  </span>
                )}
              </div>
              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold">Description</label>
                <input
                  name="description"
                  value={catForm.values.description}
                  onChange={catForm.onChange}
                  placeholder="Short description"
                  className={inputClass(Boolean(catForm.errors.description))}
                />
              </div>
              <button
                type="submit"
                className="h-12 px-5 rounded-full bg-accent text-accent-fg text-sm font-semibold cursor-pointer"
              >
                Add category
              </button>
            </form>

            <div className="space-y-3">
              {categories.map((c) => {
                const count = products.filter(
                  (p) => p.categorySlug === c.slug
                ).length;
                return (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-4 p-4 sm:px-5 rounded-[20px] bg-card border border-line"
                  >
                    <div className="flex-1 min-w-[200px]">
                      <p className="font-semibold text-base text-fg">{c.name}</p>
                      <p className="text-sm text-muted">{c.description}</p>
                    </div>
                    <span className="text-sm text-muted">{count} products</span>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmAction({
                          type: "delete-category",
                          id: c.id,
                          name: c.name,
                        })
                      }
                      className="h-10 px-4 rounded-full border-[1.5px] border-danger text-sm font-semibold text-danger hover:bg-tile cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 4. ORDERS */}
        {tab === "orders" && (
          <div className="space-y-5 animate-fade-up">
            <div className="flex flex-wrap gap-3 items-center">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order ID or customer"
                className="h-12 w-full sm:w-80 rounded-[14px] border-[1.5px] border-line bg-card px-4 text-sm text-fg focus:outline-none focus:border-fg"
              />
              <div className="flex flex-wrap gap-2">
                {["all", ...ORDER_FLOW, "Cancelled"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setOrderFilter(st)}
                    className={cn(
                      "h-10 px-4 rounded-full border-[1.5px] text-sm font-semibold capitalize cursor-pointer",
                      orderFilter === st
                        ? "bg-fg text-bg border-fg"
                        : "border-line text-fg hover:bg-tile"
                    )}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {filteredOrders.map((o) => {
                const open = expandedOrderId === o.id;
                const nextIdx = ORDER_FLOW.indexOf(o.status) + 1;
                const nextStatus =
                  nextIdx > 0 && nextIdx < ORDER_FLOW.length
                    ? ORDER_FLOW[nextIdx]
                    : null;

                return (
                  <div
                    key={o.id}
                    className="rounded-[22px] bg-card border border-line overflow-hidden"
                  >
                    <div className="flex flex-wrap items-center gap-4 p-4 sm:px-5">
                      <div className="flex-[2_1_200px] min-w-0">
                        <p className="font-semibold text-base text-fg">
                          #{o.id}
                        </p>
                        <p className="text-sm text-muted">
                          {o.customerName} · {o.city}
                        </p>
                      </div>
                      <span className="flex-1 text-[15px] font-semibold tabular-nums">
                        {formatPKR(o.total)}
                      </span>
                      <span className="px-3 py-1 rounded-full bg-tile text-xs font-semibold">
                        {o.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => setExpandedOrderId(open ? null : o.id)}
                        className="h-10 px-4 rounded-full border-[1.5px] border-line text-sm font-semibold hover:bg-tile cursor-pointer"
                      >
                        {open ? "Close" : "Manage"}
                      </button>
                    </div>

                    {open && (
                      <div className="p-5 border-t border-line bg-tile space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="text-xs font-semibold uppercase text-muted mb-1">
                              Customer
                            </p>
                            <p className="font-semibold">
                              {sanitizeClientText(o.customerName)}
                            </p>
                            <p className="text-muted">
                              {sanitizeClientText(o.phone)}
                            </p>
                            <p className="text-muted">
                              {sanitizeClientText(o.address)},{" "}
                              {sanitizeClientText(o.city)}
                            </p>
                            {o.notes && (
                              <p className="text-xs text-muted mt-1">
                                Note: {sanitizeClientText(o.notes)}
                              </p>
                            )}
                          </div>
                          <div>
                            <p className="text-xs font-semibold uppercase text-muted mb-1">
                              Items
                            </p>
                            {o.items.map((it) => (
                              <p
                                key={lineKey(it)}
                                className="flex justify-between"
                              >
                                <span>
                                  {it.name} × {it.quantity}
                                  {formatOptions(it) && (
                                    <span className="font-semibold">
                                      {" "}
                                      ({formatOptions(it)})
                                    </span>
                                  )}
                                </span>
                                <span className="font-semibold">
                                  {formatPKR(it.price * it.quantity)}
                                </span>
                              </p>
                            ))}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2.5">
                          {nextStatus && (
                            <button
                              type="button"
                              onClick={() =>
                                void changeOrderStatus(o.id, nextStatus)
                              }
                              className="h-10 px-5 rounded-full bg-accent text-accent-fg text-sm font-semibold cursor-pointer"
                            >
                              Mark {nextStatus}
                            </button>
                          )}
                          {o.status !== "Cancelled" &&
                            o.status !== "Delivered" && (
                              <button
                                type="button"
                                onClick={() =>
                                  void changeOrderStatus(o.id, "Cancelled")
                                }
                                className="h-10 px-5 rounded-full border-[1.5px] border-danger text-danger text-sm font-semibold cursor-pointer"
                              >
                                Cancel order
                              </button>
                            )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 5. CUSTOMERS */}
        {tab === "customers" && (
          <div className="space-y-4 animate-fade-up">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="search"
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                placeholder="Search customers by name, email, or phone"
                className="h-12 w-full sm:w-96 rounded-[14px] border-[1.5px] border-line bg-card px-4 text-sm text-fg focus:outline-none focus:border-fg"
              />
              <span className="inline-flex items-center gap-2 h-10 px-4 rounded-full border border-line bg-card text-xs font-semibold text-fg">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>
                  Live now:{" "}
                  {customers.filter((u) => Boolean(liveCustomerPages[u.id])).length}
                </span>
              </span>
            </div>
            {[...customers]
              .filter((u) => {
                const q = customerSearch.trim().toLowerCase();
                if (!q) return true;
                return (
                  u.name.toLowerCase().includes(q) ||
                  u.email.toLowerCase().includes(q) ||
                  u.phone.toLowerCase().includes(q)
                );
              })
              .sort(
                (a, b) =>
                  Number(Boolean(liveCustomerPages[b.id])) -
                  Number(Boolean(liveCustomerPages[a.id]))
              )
              .map((u) => {
                const livePath = liveCustomerPages[u.id];
                const isLive = Boolean(livePath);
                const isMsgOpen = msgTargetId === u.id;
                return (
                  <div
                    key={u.id}
                    className="p-4 sm:px-5 rounded-[20px] bg-card border border-line space-y-3"
                  >
                    <div className="flex flex-wrap items-center gap-4">
                      <span className="relative w-11 h-11 rounded-full bg-tile grid place-items-center font-bold text-fg">
                        {u.name[0]}
                        {isLive && (
                          <span
                            aria-label="Online now"
                            className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-card"
                          />
                        )}
                      </span>
                      <div className="flex-[2_1_180px] min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-base text-fg">{u.name}</p>
                          {isLive && (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              <span>Live · {livePath}</span>
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-muted">
                          {u.phone} · {u.email}
                        </p>
                      </div>
                      <span className="text-sm text-muted">
                        {u.ordersCount} orders
                      </span>
                      <span className="text-[15px] font-semibold tabular-nums">
                        {formatPKR(u.totalSpent)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (isMsgOpen) {
                            setMsgTargetId(null);
                          } else {
                            setMsgTargetId(u.id);
                            setMsgSubject("Update from SparkRoot");
                            setMsgBody("");
                          }
                        }}
                        className="h-9 px-4 rounded-full border border-line text-xs font-semibold text-fg hover:bg-tile transition-colors cursor-pointer"
                      >
                        {isMsgOpen ? "Close" : "Message"}
                      </button>
                    </div>

                    {isMsgOpen && (
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (!msgSubject.trim() || !msgBody.trim() || sendingDirectMsg) {
                            return;
                          }
                          setSendingDirectMsg(true);
                          try {
                            const res = await fetch("/api/messages/admin", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                userId: u.id,
                                subject: msgSubject.trim(),
                                message: msgBody.trim(),
                              }),
                            });
                            const json = (await res.json()) as { error?: string };
                            if (!res.ok) {
                              showToast(
                                json.error ?? "Failed to send message",
                                "danger"
                              );
                              return;
                            }
                            showToast(`Message sent to ${u.name}`);
                            setMsgTargetId(null);
                            setMsgBody("");
                            void fetchAdminInbox();
                          } catch {
                            showToast("Failed to send message", "danger");
                          } finally {
                            setSendingDirectMsg(false);
                          }
                        }}
                        className="rounded-2xl bg-tile p-4 space-y-2.5"
                      >
                        <input
                          type="text"
                          value={msgSubject}
                          onChange={(e) => setMsgSubject(e.target.value)}
                          placeholder="Subject"
                          required
                          className="w-full h-10 rounded-xl border border-line bg-card px-3 text-sm text-fg"
                        />
                        <textarea
                          value={msgBody}
                          onChange={(e) => setMsgBody(e.target.value)}
                          placeholder={`Write a message to ${u.name}...`}
                          required
                          rows={2}
                          className="w-full rounded-xl border border-line bg-card p-3 text-sm text-fg resize-y"
                        />
                        <div className="flex justify-end">
                          <button
                            type="submit"
                            disabled={sendingDirectMsg}
                            className="h-9 px-5 rounded-full bg-accent text-accent-fg text-xs font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
                          >
                            {sendingDirectMsg ? "Sending..." : "Send message"}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                );
              })}
          </div>
        )}

        {/* 6. RETURNS */}
        {tab === "returns" && (
          <div className="space-y-4 animate-fade-up">
            <input
              type="search"
              value={returnSearch}
              onChange={(e) => setReturnSearch(e.target.value)}
              placeholder="Search returns by order ID, email, or reason"
              className="h-12 w-full sm:w-96 rounded-[14px] border-[1.5px] border-line bg-card px-4 text-sm text-fg focus:outline-none focus:border-fg"
            />
            {returns
              .filter((r) => {
                const q = returnSearch.trim().toLowerCase();
                if (!q) return true;
                return (
                  r.orderId.toLowerCase().includes(q) ||
                  r.email.toLowerCase().includes(q) ||
                  r.reason.toLowerCase().includes(q) ||
                  r.details.toLowerCase().includes(q)
                );
              })
              .map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-4 p-4 sm:px-5 rounded-[20px] bg-card border border-line"
                >
                  <div className="flex-1 min-w-[220px]">
                    <p className="font-semibold text-base text-fg">
                      Order #{sanitizeClientText(r.orderId)} ·{" "}
                      {sanitizeClientText(r.reason)}
                    </p>
                    <p className="text-sm text-muted">
                      {sanitizeClientText(r.email)} —{" "}
                      {sanitizeClientText(r.details)}
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-tile text-xs font-semibold">
                    {r.status}
                  </span>
                  {r.status === "Requested" && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          updateReturnStatus(r.id, "Approved");
                          void fetch(`/api/returns/${r.id}`, {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ status: "Approved" }),
                          });
                          showToast("Return approved");
                        }}
                        className="h-10 px-4 rounded-full bg-accent text-accent-fg text-sm font-semibold cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateReturnStatus(r.id, "Rejected");
                          void fetch(`/api/returns/${r.id}`, {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ status: "Rejected" }),
                          });
                          showToast("Return rejected", "danger");
                        }}
                        className="h-10 px-4 rounded-full border-[1.5px] border-danger text-danger text-sm font-semibold cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
          </div>
        )}

        {/* 7. MESSAGES */}
        {tab === "messages" && (
          <div className="space-y-4 animate-fade-up">
            <input
              type="search"
              value={messageSearch}
              onChange={(e) => setMessageSearch(e.target.value)}
              placeholder="Search messages by name, email, subject, or text"
              className="h-12 w-full sm:w-96 rounded-[14px] border-[1.5px] border-line bg-card px-4 text-sm text-fg focus:outline-none focus:border-fg"
            />
            {messages
              .filter((m) => {
                const q = messageSearch.trim().toLowerCase();
                if (!q) return true;
                return (
                  m.name.toLowerCase().includes(q) ||
                  m.email.toLowerCase().includes(q) ||
                  m.subject.toLowerCase().includes(q) ||
                  m.message.toLowerCase().includes(q)
                );
              })
              .map((m) => (
                <div
                  key={m.id}
                  className="p-5 rounded-[20px] bg-card border border-line space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex-1 min-w-[240px] space-y-1">
                      <p className="font-semibold text-base text-fg">
                        {sanitizeClientText(m.name)}{" "}
                        <span className="font-normal text-muted">
                          · {sanitizeClientText(m.subject)}
                        </span>
                      </p>
                      <p className="text-[15px] text-muted leading-relaxed">
                        {sanitizeClientText(m.message)}
                      </p>
                      <p className="text-xs text-muted">
                        {sanitizeClientText(m.email)}
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-tile text-xs font-semibold">
                      {m.status}
                    </span>
                  </div>

                  {m.replyText && (
                    <div className="rounded-2xl bg-tile/70 px-4 py-3 text-sm text-fg">
                      <span className="text-xs font-semibold uppercase tracking-wider text-muted block mb-1">
                        Admin reply
                      </span>
                      <p>{sanitizeClientText(m.replyText)}</p>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    <input
                      type="text"
                      value={replyDrafts[m.id] ?? ""}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({
                          ...prev,
                          [m.id]: e.target.value,
                        }))
                      }
                      placeholder={
                        m.replyText
                          ? "Update reply to customer..."
                          : "Write a reply to this customer..."
                      }
                      className="flex-1 min-w-[220px] h-10 rounded-full border border-line bg-bg px-4 text-sm text-fg placeholder:text-muted focus:outline-none focus:border-fg"
                    />
                    <button
                      type="button"
                      disabled={sendingReplyId === m.id}
                      onClick={() => void handleSendReply(m.id)}
                      className="h-10 px-5 rounded-full bg-accent text-accent-fg text-sm font-semibold hover:opacity-90 cursor-pointer disabled:opacity-50"
                    >
                      {sendingReplyId === m.id ? "Sending..." : "Send reply"}
                    </button>
                  </div>
                </div>
              ))}
          </div>
        )}

        {/* 9. ANALYTICS */}
        {tab === "analytics" && (
          <div className="space-y-5 animate-fade-up">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-5 rounded-[22px] bg-card border border-line space-y-1">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                  Total Revenue
                </p>
                <p className="font-heading text-2xl font-bold tabular-nums text-fg">
                  {formatPKR(totalRevenue)}
                </p>
              </div>
              <div className="p-5 rounded-[22px] bg-card border border-line space-y-1">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                  Total Orders
                </p>
                <p className="font-heading text-2xl font-bold tabular-nums text-fg">
                  {orders.length}
                </p>
              </div>
              <div className="p-5 rounded-[22px] bg-card border border-line space-y-1">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                  Average Order Value
                </p>
                <p className="font-heading text-2xl font-bold tabular-nums text-fg">
                  {formatPKR(analyticsData.avgOrderValue)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 p-6 rounded-[24px] bg-card border border-line space-y-4">
                <h2 className="font-heading text-base font-semibold">
                  Revenue by month (PKR)
                </h2>
                <div className="flex items-end gap-4 h-52">
                  {analyticsData.monthlyRevenue.map((m) => (
                    <div
                      key={m.month}
                      title={`${m.month}: ${formatPKR(m.amount)}`}
                      className="flex-1 h-full flex flex-col justify-end items-center gap-2"
                    >
                      <span className="text-xs text-muted tabular-nums">
                        {m.val}
                      </span>
                      <div
                        className="w-full max-w-[56px] rounded-t-[12px] rounded-b-[4px] bg-yellow transition-all duration-300"
                        style={{ height: m.h }}
                      />
                    </div>
                  ))}
                </div>
                <div className="flex gap-4">
                  {analyticsData.monthlyRevenue.map((m) => (
                    <span
                      key={m.month}
                      className="flex-1 text-center text-xs text-muted"
                    >
                      {m.month}
                    </span>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 p-6 rounded-[24px] bg-card border border-line space-y-4">
                <h2 className="font-heading text-base font-semibold">
                  Orders (last 7 days)
                </h2>
                <div className="flex items-end gap-3 h-52">
                  {analyticsData.weeklyOrders.map((b) => (
                    <div
                      key={b.day}
                      title={`${b.day}: ${b.val} orders`}
                      className="flex-1 h-full flex flex-col justify-end items-center gap-2"
                    >
                      <span className="text-xs text-muted tabular-nums">
                        {b.val}
                      </span>
                      <div
                        className="w-full max-w-[40px] rounded-t-[10px] rounded-b-[4px] bg-accent transition-all duration-300"
                        style={{ height: b.h }}
                      />
                    </div>
                  ))}
                </div>
                <div className="flex gap-3">
                  {analyticsData.weeklyOrders.map((b) => (
                    <span
                      key={b.day}
                      className="flex-1 text-center text-xs text-muted"
                    >
                      {b.day}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-6 rounded-[24px] bg-card border border-line space-y-3">
              <h2 className="font-heading text-base font-semibold">
                Order status breakdown
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {(
                  [
                    "Pending",
                    "Confirmed",
                    "Dispatched",
                    "Delivered",
                    "Cancelled",
                  ] as const
                ).map((st) => (
                  <div
                    key={st}
                    className="rounded-2xl border border-line bg-tile/60 p-4 space-y-1"
                  >
                    <p className="text-xs text-muted">{st}</p>
                    <p className="font-heading text-xl font-bold tabular-nums text-fg">
                      {analyticsData.statusCounts[st]}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "notifications" && <PushPanel />}
        {tab === "installs" && <InstallsPanel />}

        {/* 10. CHANGE PASSWORD */}
        {tab === "password" && (
          <form
            onSubmit={handleChangePassword}
            noValidate
            className="p-6 rounded-[24px] bg-card border border-line space-y-5 max-w-lg animate-fade-up"
          >
            <div>
              <h2 className="font-heading text-lg font-bold">
                Change admin password
              </h2>
              <p className="text-xs text-muted mt-1">
                Update your admin password securely. Your new password is hashed
                and stored in the database.
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold">
                  Current password
                </label>
                <div className="relative">
                  <input
                    name="currentPassword"
                    type={showCurrentPw ? "text" : "password"}
                    value={passwordForm.values.currentPassword}
                    onChange={passwordForm.onChange}
                    onBlur={passwordForm.onBlur}
                    placeholder="Enter current password"
                    className={cn(
                      inputClass(Boolean(passwordForm.errors.currentPassword)),
                      "pr-12"
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPw((v) => !v)}
                    aria-label={
                      showCurrentPw ? "Hide password" : "Show password"
                    }
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-fg transition-colors cursor-pointer"
                  >
                    {showCurrentPw ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {passwordForm.errors.currentPassword && (
                  <p className="text-xs text-danger">
                    {passwordForm.errors.currentPassword}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold">
                  New password
                </label>
                <div className="relative">
                  <input
                    name="newPassword"
                    type={showNewPw ? "text" : "password"}
                    value={passwordForm.values.newPassword}
                    onChange={passwordForm.onChange}
                    onBlur={passwordForm.onBlur}
                    placeholder="At least 8 characters"
                    className={cn(
                      inputClass(Boolean(passwordForm.errors.newPassword)),
                      "pr-12"
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPw((v) => !v)}
                    aria-label={showNewPw ? "Hide password" : "Show password"}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-fg transition-colors cursor-pointer"
                  >
                    {showNewPw ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {passwordForm.errors.newPassword && (
                  <p className="text-xs text-danger">
                    {passwordForm.errors.newPassword}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold">
                  Confirm new password
                </label>
                <div className="relative">
                  <input
                    name="confirmPassword"
                    type={showConfirmPw ? "text" : "password"}
                    value={passwordForm.values.confirmPassword}
                    onChange={passwordForm.onChange}
                    onBlur={passwordForm.onBlur}
                    placeholder="Repeat new password"
                    className={cn(
                      inputClass(Boolean(passwordForm.errors.confirmPassword)),
                      "pr-12"
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPw((v) => !v)}
                    aria-label={
                      showConfirmPw ? "Hide password" : "Show password"
                    }
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-fg transition-colors cursor-pointer"
                  >
                    {showConfirmPw ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {passwordForm.errors.confirmPassword && (
                  <p className="text-xs text-danger">
                    {passwordForm.errors.confirmPassword}
                  </p>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={pwSaving}
              className="h-12 px-7 rounded-full bg-accent text-accent-fg text-sm font-semibold hover:opacity-90 cursor-pointer disabled:opacity-60"
            >
              {pwSaving ? "Updating..." : "Update password"}
            </button>
          </form>
        )}
      </main>

      <ConfirmModal
        open={Boolean(confirmAction)}
        title={
          confirmAction?.type === "signout"
            ? "Sign out of Admin?"
            : confirmAction?.type === "delete-product"
              ? `Delete "${confirmAction.name}"?`
              : confirmAction?.type === "delete-category"
                ? `Delete "${confirmAction.name}"?`
                : confirmAction?.type === "toggle-site-blank"
                  ? confirmAction.nextBlank
                    ? "Make entire website blank (404)?"
                    : "Restore website live?"
                  : ""
        }
        description={
          confirmAction?.type === "signout"
            ? "Are you sure you want to sign out of the admin panel?"
            : confirmAction?.type === "toggle-site-blank"
              ? confirmAction.nextBlank
                ? "Every public page and API will immediately return 404 until you restore it from the Admin panel."
                : "Your storefront and public APIs will immediately become accessible to all visitors again."
              : "This action cannot be undone and will permanently remove it from your store."
        }
        confirmLabel={
          confirmAction?.type === "signout"
            ? "Sign out"
            : confirmAction?.type === "toggle-site-blank"
              ? confirmAction.nextBlank
                ? "Make Blank (404)"
                : "Restore Live"
              : "Delete"
        }
        icon={confirmAction?.type === "signout" ? "logout" : "alert"}
        variant={
          confirmAction?.type === "toggle-site-blank" &&
          !confirmAction.nextBlank
            ? "neutral"
            : "danger"
        }
        loading={confirmBusy}
        onConfirm={handleConfirmAction}
        onCancel={() => !confirmBusy && setConfirmAction(null)}
      />
    </div>
  );
}
