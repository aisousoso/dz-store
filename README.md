# DZ Store (Algeria) - متجر إلكتروني مستقل + تكامل مورد Sawa9ly (API رسمية فقط)

> **مهم (امتثال لطلبك):** لا يحتوي هذا المستودع على بيانات تجريبية مُقدَّمة كبيانات حقيقية. أي حساب/بيانات seed هي **للتطوير المحلي فقط** ويجب تغييرها/حذفها قبل الإنتاج. لم يتم افتراض وجود API لـ Sawa9ly؛ التكامل معطّل افتراضياً ويعمل فقط عبر إعدادات API رسمية يتم التحقق منها مع Sawa9ly.

## ما الذي تم تنفيذه (MVP قابل للتطوير)

### المتجر (Frontend - Next.js)
- واجهة عربية RTL متجاوبة (الصفحة الرئيسية، المنتجات، تفاصيل منتج، سلة، إتمام طلب، تتبع طلب).
- تحقق أساسي من بيانات الزبون (رقم هاتف جزائري، حقول مطلوبة).
- إنشاء طلب مع idempotencyKey لمنع تكرار الإرسال.

### الخلفية (Backend - NestJS + PostgreSQL/Prisma)
- JWT Auth (تسجيل/دخول/حسابي).
- أدوار: ADMIN, STAFF, CUSTOMER.
- منتجات: CRUD إداري + عرض عام للمنتجات المنشورة فقط.
- حفظ معرف منتج المورد supplierProductId (مع قيد فريد للمصدر+المعرف).
- مزامنة أسعار/مخزون (عبر مواءمة Sawa9ly API الرسمية فقط عند تفعيلها).
- هامش ربح لكل منتج (FIXED أو PERCENT) ويُحسب سعر البيع.
- طلبات: إنشاء طلب عام، مراجعة إدارية، تغيير حالة، سجل حالات.
- **قاعدة أمان:** لا يمكن إرسال الطلب للمورد إلا إذا كانت حالة الطلب APPROVED وبعد إجراء إداري صريح.
- منع التكرار: idempotencyKey للطلبات + حماية من إعادة الإرسال (supplierDispatchStatus / supplierOrderId / attempts).
- سجل عمليات (Audit Log) + سجل مزامنة/أخطاء (Sync Logs).
- رسائل داخلية مرتبطة بالطلبات (أساس لنظام الإشعارات).
- تقارير أساسية (مبيعات/طلبات/ربح تقديري).

### Sawa9ly (مورد خارجي)
- تم **التحقق تقنياً** من أن https://sawa9ly.com متاح (200)، لكن **لا يوجد API عام موثق/مؤكد** ضمن هذا المشروع.
- لذلك: التكامل موجود كـ Adapter مضبوط على OFFICIAL_API_ONLY ويُفشل بأمان إذا لم تُضبط بيانات API الرسمية.
- **ممنوع** scraping أو أي محاكاة غير مصرّح بها.

### n8n (أتمتة)
- ملفات Workflow جاهزة للاستيراد (مزامنة دورية، فحص حالات الطلبات، تنبيه طلبات بانتظار المراجعة) مع ملاحظة أنها تتطلب API رسمي مفعل.

## هيكل المشروع
- ackend/ NestJS + Prisma
- rontend/ Next.js (App Router)
- 
8n/ workflows
- docs/ توثيق API والتشغيل
- docker-compose.yml تشغيل محلي

## التشغيل المحلي (مختصر)
1. انسخ ملفات البيئة:
   - ackend/.env.example -> ackend/.env
   - rontend/.env.example -> rontend/.env.local
2. شغّل PostgreSQL (أو docker compose up -d db).
3. Backend:
   `ash
   cd backend
   npm install
   npx prisma generate
   npx prisma migrate dev --name init
   npm run start:dev
   `
4. Frontend:
   `ash
   cd frontend
   npm install
   npm run dev
   `

## تفعيل تكامل Sawa9ly (فقط بعد التحقق الرسمي)
في ackend/.env:
- SAWA9LY_ENABLED=true
- SAWA9LY_API_BASE_URL=... (من الوثائق الرسمية)
- SAWA9LY_API_KEY=...

بدون ذلك: عمليات الاستيراد/الإرسال ستُرفض برسالة واضحة ولن تُنفذ أي محاكاة.

## التسليم المرحلي
راجع docs/DELIVERY-PLAN.md وdocs/API.md.
