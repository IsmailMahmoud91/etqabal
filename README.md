# اتقبل — Etqabal

دليل حضانات ومدارس وجامعات القاهرة. كل معلومة عليها مصدرها وتاريخها.

**الموقع:** https://ismailmahmoud91.github.io/etqabal/

## التشغيل

```bash
npm install
npm run dev        # يبني البيانات ويشغّل الموقع على localhost:3000
npm run build      # يبني نسخة ثابتة في out/
npm run typecheck
```

## البنية

| المسار | الوظيفة |
| --- | --- |
| `app/`, `components/`, `lib/` | الموقع: Next.js + React + TypeScript، تصدير ثابت (static export) |
| `data/areas.json` | الـ 16 منطقة وحدودها التقريبية والموجة بتاعتها |
| `data/raw/osm-cairo.json` | نسخة OpenStreetMap الخام (ODbL) |
| `data/curated/*.json` | بيانات مجموعة من مصادر رسمية، كل سجل معاه مصادره وتاريخها |
| `scripts/build-data.mjs` | يدمج الخام مع المجمّع ويطلّع `data/generated/schools.json` |
| `scripts/validate-data.mjs` | قواعد البيانات: لو سجل من غير مصدر أو مصاريف من غير سنة ورابط، الـ build يقع |
| `supabase/migrations/` | سكيمة قاعدة البيانات (لسه مش متوصلة بالموقع) |
| `scripts/make-seed.mjs` | `npm run seed` يطلّع `supabase/seed.sql` بنفس بيانات الموقع |
| `.github/workflows/deploy.yml` | CI/CD: تحقق من البيانات، typecheck، build، ونشر على GitHub Pages مع كل push على `main` |

## قواعد البيانات

1. مفيش معلومة من غير مصدر وتاريخ.
2. اللي مالوش مصدر بيفضل فاضي وبيظهر "محتاجة تحديث". مفيش تخمين.
3. الحالة `reviewed` بتتحط بس بعد مراجعة بشرية. كل اللي متجمّع آليًا حالته `auto`.

## إضافة مدرسة أو تصحيحها

ضيف سجل في `data/curated/` بنفس شكل السجلات الموجودة. لو المدرسة موجودة من OpenStreetMap استخدم `osmId` عشان البيانات تتدمج على نفس السجل.

## توصيل Supabase (لما ييجي وقته)

1. اعمل مشروع Supabase مجاني.
2. شغّل `supabase/migrations/0001_init.sql` ثم ناتج `npm run seed` من SQL Editor.
3. التقييمات والأسئلة وبلاغات التصحيح جداولها وسياسات الأمان بتاعتها جاهزة في السكيمة.

## التكلفة

صفر: GitHub Pages للاستضافة، GitHub Actions للـ CI/CD، والبيانات جوه الريبو.
