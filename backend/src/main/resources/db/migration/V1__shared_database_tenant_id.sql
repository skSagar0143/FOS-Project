-- Run once against food_order_system BEFORE deploying the tenant-aware backend.
-- Back up the database first. Existing TS Kitchen records are assigned to ts-kitchen.
CREATE TABLE IF NOT EXISTS tenants (
  tenant_id VARCHAR(64) NOT NULL PRIMARY KEY,
  slug VARCHAR(100) NOT NULL UNIQUE,
  display_name VARCHAR(150) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  primary_domain VARCHAR(255) NULL UNIQUE,
  app_name VARCHAR(100) NULL,
  logo_url VARCHAR(500) NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL
);

ALTER TABLE users ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE users SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE users MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_users_tenant ON users (tenant_id);

ALTER TABLE refresh_tokens ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE refresh_tokens SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE refresh_tokens MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_refresh_tokens_tenant ON refresh_tokens (tenant_id);

ALTER TABLE kitchens ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE kitchens SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE kitchens MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_kitchens_tenant ON kitchens (tenant_id);

ALTER TABLE customer_addresses ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE customer_addresses SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE customer_addresses MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_customer_addresses_tenant ON customer_addresses (tenant_id);

ALTER TABLE admin_audit_logs ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE admin_audit_logs SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE admin_audit_logs MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_admin_audit_logs_tenant ON admin_audit_logs (tenant_id);

ALTER TABLE security_events ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE security_events SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE security_events MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_security_events_tenant ON security_events (tenant_id);

ALTER TABLE carts ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE carts SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE carts MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_carts_tenant ON carts (tenant_id);

ALTER TABLE cart_items ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE cart_items SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE cart_items MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_cart_items_tenant ON cart_items (tenant_id);

ALTER TABLE coupons ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE coupons SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE coupons MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_coupons_tenant ON coupons (tenant_id);

ALTER TABLE coupon_usages ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE coupon_usages SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE coupon_usages MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_coupon_usages_tenant ON coupon_usages (tenant_id);

ALTER TABLE delivery_assignments ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE delivery_assignments SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE delivery_assignments MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_delivery_assignments_tenant ON delivery_assignments (tenant_id);

ALTER TABLE kitchen_inventory_items ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE kitchen_inventory_items SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE kitchen_inventory_items MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_kitchen_inventory_items_tenant ON kitchen_inventory_items (tenant_id);

ALTER TABLE kitchen_closures ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE kitchen_closures SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE kitchen_closures MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_kitchen_closures_tenant ON kitchen_closures (tenant_id);

ALTER TABLE kitchen_members ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE kitchen_members SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE kitchen_members MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_kitchen_members_tenant ON kitchen_members (tenant_id);

ALTER TABLE kitchen_operating_hours ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE kitchen_operating_hours SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE kitchen_operating_hours MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_kitchen_operating_hours_tenant ON kitchen_operating_hours (tenant_id);

ALTER TABLE food_categories ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE food_categories SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE food_categories MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_food_categories_tenant ON food_categories (tenant_id);

ALTER TABLE food_items ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE food_items SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE food_items MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_food_items_tenant ON food_items (tenant_id);

ALTER TABLE chat_messages ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE chat_messages SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE chat_messages MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_chat_messages_tenant ON chat_messages (tenant_id);

ALTER TABLE conversations ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE conversations SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE conversations MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_conversations_tenant ON conversations (tenant_id);

ALTER TABLE conversation_participants ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE conversation_participants SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE conversation_participants MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_conversation_participants_tenant ON conversation_participants (tenant_id);

ALTER TABLE device_tokens ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE device_tokens SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE device_tokens MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_device_tokens_tenant ON device_tokens (tenant_id);

ALTER TABLE kitchen_email_configurations ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE kitchen_email_configurations SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE kitchen_email_configurations MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_kitchen_email_configurations_tenant ON kitchen_email_configurations (tenant_id);

ALTER TABLE notifications ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE notifications SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE notifications MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_notifications_tenant ON notifications (tenant_id);

ALTER TABLE notification_deliveries ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE notification_deliveries SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE notification_deliveries MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_notification_deliveries_tenant ON notification_deliveries (tenant_id);

ALTER TABLE notification_preferences ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE notification_preferences SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE notification_preferences MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_notification_preferences_tenant ON notification_preferences (tenant_id);

ALTER TABLE otp_records ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE otp_records SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE otp_records MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_otp_records_tenant ON otp_records (tenant_id);

ALTER TABLE customer_orders ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE customer_orders SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE customer_orders MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_customer_orders_tenant ON customer_orders (tenant_id);

ALTER TABLE order_items ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE order_items SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE order_items MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_order_items_tenant ON order_items (tenant_id);

ALTER TABLE order_status_history ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE order_status_history SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE order_status_history MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_order_status_history_tenant ON order_status_history (tenant_id);

ALTER TABLE payments ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE payments SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE payments MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_payments_tenant ON payments (tenant_id);

ALTER TABLE payment_attempts ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE payment_attempts SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE payment_attempts MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_payment_attempts_tenant ON payment_attempts (tenant_id);

ALTER TABLE payment_refunds ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE payment_refunds SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE payment_refunds MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_payment_refunds_tenant ON payment_refunds (tenant_id);

ALTER TABLE razorpay_webhook_events ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE razorpay_webhook_events SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE razorpay_webhook_events MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_razorpay_webhook_events_tenant ON razorpay_webhook_events (tenant_id);

ALTER TABLE food_item_reviews ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE food_item_reviews SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE food_item_reviews MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_food_item_reviews_tenant ON food_item_reviews (tenant_id);

ALTER TABLE kitchen_reviews ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE kitchen_reviews SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE kitchen_reviews MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_kitchen_reviews_tenant ON kitchen_reviews (tenant_id);

ALTER TABLE support_tickets ADD COLUMN tenant_id VARCHAR(64) NULL;
UPDATE support_tickets SET tenant_id = 'ts-kitchen' WHERE tenant_id IS NULL;
ALTER TABLE support_tickets MODIFY tenant_id VARCHAR(64) NOT NULL;
CREATE INDEX idx_support_tickets_tenant ON support_tickets (tenant_id);

-- Replace global uniqueness with tenant-scoped uniqueness.
ALTER TABLE users DROP INDEX uk_users_email;
ALTER TABLE users DROP INDEX uk_users_phone;
CREATE UNIQUE INDEX uk_users_tenant_email ON users (tenant_id, email);
CREATE UNIQUE INDEX uk_users_tenant_phone ON users (tenant_id, phone);

ALTER TABLE coupons DROP INDEX uk_coupon_code;
CREATE UNIQUE INDEX uk_coupon_tenant_code ON coupons (tenant_id, code);

ALTER TABLE food_categories DROP INDEX uk_food_category_name;
CREATE UNIQUE INDEX uk_food_category_tenant_name ON food_categories (tenant_id, name);
