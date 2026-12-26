-- Lets guests (no account) track their orders and get notifications, using the
-- private random cookie that already links guests to their messages.
ALTER TABLE "PushDevice" ALTER COLUMN "userId" DROP NOT NULL;
ALTER TABLE "PushDevice" ADD COLUMN "guestTokenHash" TEXT;
CREATE INDEX "PushDevice_guestTokenHash_idx" ON "PushDevice"("guestTokenHash");
ALTER TABLE "Order" ADD COLUMN "guestTokenHash" TEXT;
CREATE INDEX "Order_guestTokenHash_idx" ON "Order"("guestTokenHash");

-- The colour and size the customer chose.
ALTER TABLE "OrderItem" ADD COLUMN "color" TEXT;
ALTER TABLE "OrderItem" ADD COLUMN "size" TEXT;
