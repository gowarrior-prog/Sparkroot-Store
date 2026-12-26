-- Devices on which the SparkRoot app was installed.
CREATE TABLE "AppInstall" (
    "id" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "userId" TEXT,
    "guestTokenHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastOpenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AppInstall_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AppInstall_lastOpenAt_idx" ON "AppInstall"("lastOpenAt");
CREATE INDEX "AppInstall_userId_idx" ON "AppInstall"("userId");
ALTER TABLE "AppInstall" ADD CONSTRAINT "AppInstall_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Only the server may read it: block Supabase's public API completely.
ALTER TABLE "AppInstall" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "AppInstall" FROM anon, authenticated;
