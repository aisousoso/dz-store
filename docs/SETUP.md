# تشغيل ونشر (محلي / إنتاج)

## المتطلبات
- Node.js 20+ (المشروع جُرّب على Node 26)
- PostgreSQL 15+
- (اختياري) Docker

## 1) إعداد البيئة
انسخ الملفات:
- ackend/.env.example -> ackend/.env
- rontend/.env.example -> rontend/.env.local

عدّل على الأقل:
- DATABASE_URL
- JWT_SECRET (قيمة قوية في الإنتاج)

## 2) قاعدة البيانات
`ash
cd backend
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed   # ينشئ حساب ADMIN للتطوير المحلي فقط
`

## 3) تشغيل Backend
`ash
cd backend
npm run start:dev
# http://localhost:4000/api/health
`

## 4) تشغيل Frontend
`ash
cd frontend
npm install
npm run dev
# http://localhost:3000
`

## 5) Docker (محلي)
`ash
docker compose up -d --build
`
ثم شغّل migration داخل حاوية backend (مرة واحدة):
`ash
docker compose exec backend npx prisma migrate deploy
docker compose exec backend npm run prisma:seed
`

## 6) ملاحظات إنتاج
- استخدم HTTPS وCORS مضبوط.
- غيّر كلمات المرور/الأسرار.
- فعّل النسخ الاحتياطي لقاعدة البيانات.
- لا تفعّل Sawa9ly إلا بعد وثائق API الرسمية وعقد endpoints.
- أضف مراقبة (logs/alerts) وQueue لإعادة المحاولة بأمان (بدون تكرار إرسال الطلب).
