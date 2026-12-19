# API (مختصر) - DZ Store

Base URL: http://localhost:4000/api

## Auth
- POST /auth/register {name,email,phone?,password}
- POST /auth/login {email,password}
- GET /auth/me (Bearer)

## Public Store
- GET /products?q=&category=&page=&limit=
- GET /products/:slug
- POST /orders (إنشاء طلب - عام)
  - body: { customerName, customerPhone, customerPhone2?, wilaya, commune, address, notes?, idempotencyKey?, items:[{productId,quantity}] }
  - قواعد: تحقق هاتف جزائري، منع تكرار عبر idempotencyKey، حجز مخزون، الحالة初始 PENDING_REVIEW.
- GET /orders/track?orderNumber=&phone=

## Admin (Bearer + role ADMIN/STAFF)
- GET /admin/products / POST /admin/products / GET /admin/products/:id / PATCH /admin/products/:id / DELETE /admin/products/:id
- GET /admin/orders / GET /admin/orders/:id
- PATCH /admin/orders/:id/status {status, note?}
  - الحالات: PENDING_REVIEW | APPROVED | REJECTED | SENT_TO_SUPPLIER | SUPPLIER_CONFIRMED | SHIPPED | DELIVERED | CANCELLED | FAILED
- GET /admin/supplier/status
- POST /admin/sync/import-products (يتطلب Sawa9ly API رسمي مفعل)
- POST /admin/sync/prices-stock
- POST /admin/sync/order-statuses
- POST /admin/sync/dispatch-order {orderId}
  - **مسموح فقط عندما order.status = APPROVED**. يمنع الإرسال المكرر.
- GET /admin/sync/logs / GET /admin/sync/logs/:id
- GET /admin/reports/summary
- GET /admin/messages?orderId=
- POST /admin/messages {orderId?, channel?, direction?, body, ...}
- GET /audit?entityType=&entityId=
- GET /admin/settings / PUT /admin/settings/:key

## ملاحظات أمان
- لا إرسال للمورد بدون موافقة إدارية.
- كل عمليات الإرسال/المزامنة تُسجل في SyncLog وAuditLog.
- تكامل Sawa9ly معطّل افتراضياً حتى ضبط API رسمي موثق.
