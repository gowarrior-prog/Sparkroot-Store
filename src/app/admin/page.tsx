import React, { Suspense } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/authGuard";

const AdminClient = dynamic(
  () => import("@/components/admin/AdminClient").then((m) => m.AdminClient),
  {
    loading: () => (
      <div className="min-h-screen bg-bg p-8 animate-pulse">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="h-10 w-56 rounded-2xl bg-tile" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="h-28 rounded-3xl bg-tile" />
            <div className="h-28 rounded-3xl bg-tile" />
            <div className="h-28 rounded-3xl bg-tile" />
          </div>
          <div className="h-96 rounded-3xl bg-tile" />
        </div>
      </div>
    ),
  }
);

async function AdminGuard() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role !== "ADMIN") {
    return (
      <div className="min-h-screen bg-bg text-fg flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl border border-line bg-card p-8 text-center space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
            403 Forbidden
          </p>
          <h1 className="text-2xl font-bold tracking-tight">Access Denied</h1>
          <p className="text-sm text-muted">
            You do not have administrator permissions to access this area.
          </p>
          <div className="pt-2">
            <Link
              href="/account"
              className="inline-flex h-11 items-center justify-center rounded-full bg-accent px-6 text-sm font-semibold text-accent-fg hover:opacity-90 transition-opacity"
            >
              Go to my account
            </Link>
          </div>
        </div>
      </div>
    );
  }
  return <AdminClient />;
}

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-bg" />}>
      <AdminGuard />
    </Suspense>
  );
}
