"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { PageHeader } from "@/components/PageHeader";
import { ProductArt } from "@/components/ProductArt";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { formatPKR } from "@/lib/format";
import { calculateOrderStats } from "@/lib/calculations";
import { useMounted } from "@/hooks/useMounted";
import { useZodForm } from "@/hooks/useZodForm";
import { profileSchema, changePasswordSchema, type ProfileInput, type ChangePasswordInput } from "@/lib/schemas";
import { useAuthStore } from "@/store/authStore";
import { useOrdersStore } from "@/store/ordersStore";
import { useWishlistStore } from "@/store/wishlistStore";
import { useAdminStore } from "@/store/adminStore";
import { useToastStore } from "@/store/toastStore";
import { cn } from "@/lib/utils";
import type { User } from "@/types/store";
import type { SavedAddress } from "@/app/api/auth/addresses/route";

interface AccountClientProps {
  initialUser?: User;
  initialAddresses?: SavedAddress[];
}

type AccountTab = "overview" | "orders" | "addresses" | "wishlist" | "details";

const TABS: Array<{ key: AccountTab; label: string }> = [
  { key: "overview", label: "Overview" },
  { key: "orders", label: "Orders" },
  { key: "addresses", label: "Addresses" },
  { key: "wishlist", label: "Wishlist" },
  { key: "details", label: "My details" },
];

export function AccountClient({
  initialUser,
  initialAddresses = [],
}: AccountClientProps) {
  const router = useRouter();
  const mounted = useMounted();
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [tab, setTab] = useState<AccountTab>("overview");
  const [saved, setSaved] = useState(false);
  const [addresses, setAddresses] = useState<SavedAddress[]>(initialAddresses);
  const [addrLabel, setAddrLabel] = useState("Home");
  const [addrLine, setAddrLine] = useState("");
  const [addrPhone, setAddrPhone] = useState("");
  const [addingAddr, setAddingAddr] = useState(false);
  const [savingAddr, setSavingAddr] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState(false);
  const [pwSubmitting, setPwSubmitting] = useState(false);

  const storeUser = useAuthStore((s) => s.user);
  const user = storeUser ?? initialUser ?? null;
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated) || Boolean(initialUser);
  const authChecked = useAuthStore((s) => s.authChecked);
  const login = useAuthStore((s) => s.login);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const logout = useAuthStore((s) => s.logout);
  const orders = useOrdersStore((s) => s.orders);
  const wishlistIds = useWishlistStore((s) => s.items);
  const products = useAdminStore((s) => s.products);
  const showToast = useToastStore((s) => s.showToast);

  const profileForm = useZodForm<ProfileInput>({
    schema: profileSchema,
    initialValues: {
      name: "",
      phone: "",
      email: "",
    },
  });

  const passwordForm = useZodForm<ChangePasswordInput>({
    schema: changePasswordSchema,
    initialValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const handlePasswordSubmit = passwordForm.handleSubmit(async (data) => {
    setPwError(null);
    setPwSuccess(false);
    setPwSubmitting(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = (await res.json()) as { updated?: boolean; error?: string };
      if (!res.ok || !json.updated) {
        setPwError(json.error ?? "Unable to update password");
        return;
      }
      passwordForm.reset({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      setPwSuccess(true);
      showToast("Password updated");
    } catch {
      setPwError("Network error while updating password");
    } finally {
      setPwSubmitting(false);
    }
  });

  useEffect(() => {
    if (initialUser && !useAuthStore.getState().isAuthenticated) {
      login(initialUser);
    }
    if (typeof window !== "undefined" && window.location.hash === "#wishlist") {
      router.replace("/wishlist");
      return;
    }
  }, [initialUser, login, router]);

  useEffect(() => {
    if (!mounted || !authChecked) return;
    if (!isAuthenticated) {
      router.replace("/login");
    } else if (user?.role === "admin") {
      router.replace("/admin");
    }
  }, [authChecked, isAuthenticated, mounted, router, user?.role]);

  useEffect(() => {
    if (user) {
      profileForm.reset({
        name: user.name,
        phone: user.phone,
        email: user.email,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const wishlistProducts = useMemo(() => {
    if (!mounted) return [];
    return products.filter((p) => wishlistIds.includes(p.id));
  }, [mounted, products, wishlistIds]);

  const inProgressCount = mounted
    ? calculateOrderStats(orders).inProgressCount
    : 0;

  const latestOrder = mounted ? orders[0] : undefined;

  const handleSaveDetails = profileForm.handleSubmit((data) => {
    updateProfile({
      name: data.name,
      phone: data.phone,
      email: data.email,
    });
    setSaved(true);
    showToast("Account details saved");
  });

  const handleSignOut = () => {
    setSignOutOpen(true);
  };

  const confirmSignOut = () => {
    logout();
    void fetch("/api/auth/logout", { method: "POST" });
    setSignOutOpen(false);
    showToast("Signed out");
    router.push("/login");
  };

  const displayName = mounted && user?.name ? user.name : "Ayesha";

  return (
    <div className="min-h-screen flex flex-col bg-bg text-fg">
      <Navbar />

      <main className="flex-1 pb-20">
        <PageHeader
          breadcrumbs={[
            { label: "Home", href: "/" },
            { label: "My account" },
          ]}
          title={`Welcome back, ${displayName}`}
          subtitle="Manage your orders, addresses, saved items and account details in one place."
        />

        <section className="mx-auto max-w-[1200px] px-6 pt-5 flex flex-wrap gap-8 items-start">
          {/* Sidebar Nav */}
          <nav
            aria-label="Account"
            className="flex-1 basis-[220px] min-w-0 flex flex-wrap lg:flex-col gap-2 p-3 rounded-[26px] bg-card border border-line"
          >
            {TABS.map((t) => {
              const active = tab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => {
                    setTab(t.key);
                    setSaved(false);
                  }}
                  className={cn(
                    "flex-1 lg:flex-none h-12 px-4 rounded-full text-[15px] font-semibold text-left transition-all cursor-pointer",
                    active
                      ? "bg-fg text-bg"
                      : "bg-transparent text-fg hover:bg-tile"
                  )}
                >
                  {t.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={handleSignOut}
              className="flex-1 lg:flex-none h-12 px-4 rounded-full text-[15px] font-semibold text-left text-muted hover:text-danger hover:bg-tile transition-colors cursor-pointer"
            >
              Sign out
            </button>
          </nav>

          {/* Content Area */}
          <div className="flex-[3_1_480px] min-w-0 flex flex-col gap-6">
            {tab === "overview" && (
              <div className="flex flex-col gap-6 animate-fade-up">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-6 rounded-[24px] bg-card border border-line flex flex-col gap-1.5">
                    <span className="font-heading text-4xl font-bold text-fg">
                      {mounted ? orders.length : 0}
                    </span>
                    <span className="text-sm text-muted">Orders placed</span>
                  </div>
                  <div className="p-6 rounded-[24px] bg-card border border-line flex flex-col gap-1.5">
                    <span className="font-heading text-4xl font-bold text-fg">
                      {inProgressCount}
                    </span>
                    <span className="text-sm text-muted">In progress</span>
                  </div>
                  <div className="p-6 rounded-[24px] bg-card border border-line flex flex-col gap-1.5">
                    <span className="font-heading text-4xl font-bold text-fg">
                      {mounted ? wishlistIds.length : 0}
                    </span>
                    <span className="text-sm text-muted">Saved items</span>
                  </div>
                </div>

                {latestOrder && (
                  <div className="p-6 rounded-[26px] bg-tile flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-col gap-1">
                      <span className="text-xs font-semibold tracking-[0.14em] uppercase text-muted">
                        Latest order
                      </span>
                      <span className="text-lg font-semibold text-fg">
                        #{latestOrder.id} · {latestOrder.status}
                      </span>
                      <span className="text-sm text-muted">
                        Total {formatPKR(latestOrder.total)} ({latestOrder.paymentMethod})
                      </span>
                    </div>
                    <Link
                      href="/orders"
                      className="inline-flex items-center h-12 px-6 rounded-full bg-accent text-accent-fg text-[15px] font-semibold hover:opacity-90 transition-opacity"
                    >
                      Track order
                    </Link>
                  </div>
                )}
              </div>
            )}

            {tab === "orders" && (
              <div className="flex flex-col gap-3 animate-fade-up">
                {orders.length === 0 ? (
                  <p className="text-muted">No orders placed yet.</p>
                ) : (
                  orders.map((o) => (
                    <Link
                      key={o.id}
                      href="/orders"
                      className="flex flex-wrap items-center justify-between gap-3 p-5 sm:px-6 rounded-[22px] bg-card border border-line hover:border-fg/40 transition-colors"
                    >
                      <div className="flex flex-col gap-0.5">
                        <span className="text-base font-semibold text-fg">
                          #{o.id}
                        </span>
                        <span className="text-sm text-muted">
                          {new Date(o.createdAt).toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}{" "}
                          · {formatPKR(o.total)}
                        </span>
                      </div>
                      <span className="text-sm font-semibold text-fg">
                        {o.status}
                      </span>
                    </Link>
                  ))
                )}
              </div>
            )}

            {tab === "addresses" && (
              <div className="space-y-4 animate-fade-up">
                <div className="flex items-center justify-between">
                  <h2 className="font-heading text-xl font-bold text-fg">
                    Saved addresses
                  </h2>
                  <button
                    type="button"
                    onClick={() => setAddingAddr((prev) => !prev)}
                    className="h-10 px-4 rounded-full bg-accent text-accent-fg text-sm font-semibold cursor-pointer"
                  >
                    {addingAddr ? "Cancel" : "Add address"}
                  </button>
                </div>

                {addingAddr && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!addrLine.trim() || !addrPhone.trim() || savingAddr) {
                        return;
                      }
                      setSavingAddr(true);
                      try {
                        const res = await fetch("/api/auth/addresses", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            label: addrLabel.trim() || "Home",
                            line: addrLine.trim(),
                            phone: addrPhone.trim(),
                          }),
                        });
                        const json = (await res.json()) as {
                          addresses?: SavedAddress[];
                          error?: string;
                        };
                        if (!res.ok || !json.addresses) {
                          showToast(
                            json.error ?? "Failed to save address",
                            "danger"
                          );
                          return;
                        }
                        setAddresses(json.addresses);
                        setAddrLine("");
                        setAddrPhone("");
                        setAddingAddr(false);
                        showToast("Address saved");
                      } catch {
                        showToast("Failed to save address", "danger");
                      } finally {
                        setSavingAddr(false);
                      }
                    }}
                    className="p-5 rounded-[22px] bg-tile space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={addrLabel}
                        onChange={(e) => setAddrLabel(e.target.value)}
                        placeholder="Label (Home / Work)"
                        className="h-11 rounded-[14px] border border-line bg-card px-3.5 text-sm text-fg"
                      />
                      <input
                        type="tel"
                        value={addrPhone}
                        onChange={(e) => setAddrPhone(e.target.value)}
                        placeholder="Enter phone number"
                        required
                        className="h-11 rounded-[14px] border border-line bg-card px-3.5 text-sm text-fg"
                      />
                    </div>
                    <input
                      type="text"
                      value={addrLine}
                      onChange={(e) => setAddrLine(e.target.value)}
                      placeholder="House, street, area, city"
                      required
                      className="w-full h-11 rounded-[14px] border border-line bg-card px-3.5 text-sm text-fg"
                    />
                    <button
                      type="submit"
                      className="h-10 px-5 rounded-full bg-fg text-bg text-sm font-semibold cursor-pointer"
                    >
                      Save address
                    </button>
                  </form>
                )}

                {addresses.length === 0 ? (
                  <div className="p-8 rounded-[24px] bg-card border border-line text-center text-muted text-sm">
                    No saved addresses yet. Click &ldquo;Add address&rdquo; to
                    add one.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {addresses.map((addr) => (
                      <div
                        key={addr.id}
                        className="p-6 rounded-[24px] bg-card border border-line flex flex-col gap-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold tracking-[0.14em] uppercase text-muted">
                            {addr.label}
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const res = await fetch(
                                  `/api/auth/addresses?id=${encodeURIComponent(addr.id)}`,
                                  { method: "DELETE" }
                                );
                                const json = (await res.json()) as {
                                  addresses?: SavedAddress[];
                                  error?: string;
                                };
                                if (!res.ok || !json.addresses) {
                                  showToast(
                                    json.error ?? "Failed to remove address",
                                    "danger"
                                  );
                                  return;
                                }
                                setAddresses(json.addresses);
                                showToast("Address removed");
                              } catch {
                                showToast("Failed to remove address", "danger");
                              }
                            }}
                            className="text-xs text-danger hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                        <span className="text-base font-semibold text-fg">
                          {displayName}
                        </span>
                        <span className="text-[15px] leading-relaxed text-muted">
                          {addr.line}
                        </span>
                        <span className="text-[15px] text-muted">
                          {addr.phone}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === "wishlist" && (
              <div className="animate-fade-up">
                {wishlistProducts.length === 0 ? (
                  <div className="p-8 rounded-[24px] bg-card border border-line text-center space-y-3">
                    <p className="text-base text-muted">
                      No saved items in your wishlist yet.
                    </p>
                    <Link
                      href="/shop"
                      className="inline-flex items-center h-11 px-6 rounded-full bg-accent text-accent-fg text-sm font-semibold"
                    >
                      Explore shop
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {wishlistProducts.map((w) => (
                      <Link
                        key={w.id}
                        href={`/product/${w.id}`}
                        className="flex flex-col gap-3 p-3.5 rounded-[24px] bg-card border border-line hover:-translate-y-1 transition-transform"
                      >
                        <div className="aspect-square rounded-[16px] bg-tile grid place-items-center">
                          <ProductArt
                            svgKey={w.svgKey}
                            className="w-20 h-20 text-fg"
                          />
                        </div>
                        <span className="px-1.5 text-[15px] font-semibold text-fg truncate">
                          {w.name}
                        </span>
                        <span className="px-1.5 pb-1 text-sm text-muted">
                          {formatPKR(w.price)}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === "details" && (
              <form
                onSubmit={handleSaveDetails}
                noValidate
                className="flex flex-col gap-4 max-w-[560px] animate-fade-up"
              >
                <div className="flex flex-col gap-2">
                  <label htmlFor="acc-name" className="text-sm font-semibold">
                    Full name
                  </label>
                  <input
                    id="acc-name"
                    name="name"
                    type="text"
                    value={profileForm.values.name}
                    onChange={profileForm.onChange}
                    onBlur={profileForm.onBlur}
                    className={cn(
                      "w-full h-[52px] rounded-[14px] border-[1.5px] bg-card px-4 text-[15px] text-fg focus:outline-none focus:border-fg",
                      profileForm.errors.name ? "border-danger" : "border-line"
                    )}
                  />
                  {profileForm.errors.name && (
                    <span className="text-xs text-danger">
                      {profileForm.errors.name}
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor="acc-phone" className="text-sm font-semibold">
                    Phone
                  </label>
                  <input
                    id="acc-phone"
                    name="phone"
                    type="tel"
                    value={profileForm.values.phone}
                    onChange={profileForm.onChange}
                    onBlur={profileForm.onBlur}
                    className={cn(
                      "w-full h-[52px] rounded-[14px] border-[1.5px] bg-card px-4 text-[15px] text-fg focus:outline-none focus:border-fg",
                      profileForm.errors.phone ? "border-danger" : "border-line"
                    )}
                  />
                  {profileForm.errors.phone && (
                    <span className="text-xs text-danger">
                      {profileForm.errors.phone}
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor="acc-email" className="text-sm font-semibold">
                    Email
                  </label>
                  <input
                    id="acc-email"
                    name="email"
                    type="email"
                    value={profileForm.values.email}
                    onChange={profileForm.onChange}
                    onBlur={profileForm.onBlur}
                    className={cn(
                      "w-full h-[52px] rounded-[14px] border-[1.5px] bg-card px-4 text-[15px] text-fg focus:outline-none focus:border-fg",
                      profileForm.errors.email ? "border-danger" : "border-line"
                    )}
                  />
                  {profileForm.errors.email && (
                    <span className="text-xs text-danger">
                      {profileForm.errors.email}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-4 pt-1">
                  <button
                    type="submit"
                    className="h-[52px] px-7 rounded-full bg-accent text-accent-fg text-[15px] font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    Save changes
                  </button>
                  {saved && (
                    <span role="status" className="text-sm font-semibold text-fg">
                      Saved
                    </span>
                  )}
                </div>
              </form>
            )}

            {tab === "details" && (
              <form
                onSubmit={handlePasswordSubmit}
                noValidate
                className="max-w-[520px] mt-8 pt-8 border-t border-line flex flex-col gap-5"
              >
                <div>
                  <h3 className="text-lg font-bold tracking-tight">
                    Change password
                  </h3>
                  <p className="text-sm text-muted">
                    Update your account password securely.
                  </p>
                </div>

                {pwError && (
                  <div className="rounded-2xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
                    {pwError}
                  </div>
                )}

                <div className="flex flex-col gap-2">
                  <label htmlFor="acc-cur-pw" className="text-sm font-semibold">
                    Current password
                  </label>
                  <input
                    id="acc-cur-pw"
                    name="currentPassword"
                    type="password"
                    value={passwordForm.values.currentPassword}
                    onChange={passwordForm.onChange}
                    onBlur={passwordForm.onBlur}
                    className={cn(
                      "w-full h-[52px] rounded-[14px] border-[1.5px] bg-card px-4 text-[15px] text-fg focus:outline-none focus:border-fg",
                      passwordForm.errors.currentPassword
                        ? "border-danger"
                        : "border-line"
                    )}
                  />
                  {passwordForm.errors.currentPassword && (
                    <span className="text-xs text-danger">
                      {passwordForm.errors.currentPassword}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <label htmlFor="acc-new-pw" className="text-sm font-semibold">
                    New password
                  </label>
                  <input
                    id="acc-new-pw"
                    name="newPassword"
                    type="password"
                    value={passwordForm.values.newPassword}
                    onChange={passwordForm.onChange}
                    onBlur={passwordForm.onBlur}
                    className={cn(
                      "w-full h-[52px] rounded-[14px] border-[1.5px] bg-card px-4 text-[15px] text-fg focus:outline-none focus:border-fg",
                      passwordForm.errors.newPassword
                        ? "border-danger"
                        : "border-line"
                    )}
                  />
                  {passwordForm.errors.newPassword && (
                    <span className="text-xs text-danger">
                      {passwordForm.errors.newPassword}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="acc-confirm-pw"
                    className="text-sm font-semibold"
                  >
                    Confirm new password
                  </label>
                  <input
                    id="acc-confirm-pw"
                    name="confirmPassword"
                    type="password"
                    value={passwordForm.values.confirmPassword}
                    onChange={passwordForm.onChange}
                    onBlur={passwordForm.onBlur}
                    className={cn(
                      "w-full h-[52px] rounded-[14px] border-[1.5px] bg-card px-4 text-[15px] text-fg focus:outline-none focus:border-fg",
                      passwordForm.errors.confirmPassword
                        ? "border-danger"
                        : "border-line"
                    )}
                  />
                  {passwordForm.errors.confirmPassword && (
                    <span className="text-xs text-danger">
                      {passwordForm.errors.confirmPassword}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-4 pt-1">
                  <button
                    type="submit"
                    disabled={pwSubmitting}
                    className="h-[52px] px-7 rounded-full bg-accent text-accent-fg text-[15px] font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
                  >
                    {pwSubmitting ? "Updating..." : "Update password"}
                  </button>
                  {pwSuccess && (
                    <span role="status" className="text-sm font-semibold text-fg">
                      Password updated
                    </span>
                  )}
                </div>
              </form>
            )}
          </div>
        </section>
      </main>

      <Footer />

      <ConfirmModal
        open={signOutOpen}
        title="Sign out of your account?"
        description="Are you sure you want to sign out? You can sign back in anytime."
        confirmLabel="Sign out"
        icon="logout"
        variant="danger"
        onConfirm={confirmSignOut}
        onCancel={() => setSignOutOpen(false)}
      />
    </div>
  );
}
