import React, { Suspense } from "react";
import dynamic from "next/dynamic";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/authSession";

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
  const cookieStore = await cookies();
  const session = verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (!session) {
    redirect("/login");
  }
  if (session.role !== "admin") {
    redirect("/");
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
