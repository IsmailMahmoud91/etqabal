# اتقبل — Etqabal

دليل حضانات ومدارس وجامعات القاهرة الكبرى (القاهرة، والجيزة والقليوبية لما بياناتهم تتضاف). كل معلومة عليها مصدرها وتاريخها.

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
| `data/areas.json` | مناطق القاهرة المعمولة بالإيد (21)، بحدودها التقريبية والموجة والمحافظة (`city`) |
| `data/cities.json` | المحافظات: القاهرة، الجيزة، القليوبية |
| `data/areas-gc.json` | مناطق الجيزة والقليوبية: بيكتبها الاستيراد من أحياء المصدر (مش موجود لحد أول استيراد) |
| `data/raw/easyschools-*.json` | نسخ EasySchools الخام. `easyschools-gc.json` = الجيزة والقليوبية |
| `scripts/import-easyschools.mjs` | بيحوّل نسخ EasySchools لسجلات في `data/curated/zz-easyschools*.json` (بيتشغّل بالإيد بعد كل سحب) |
| `data/raw/osm-cairo.json` | نسخة OpenStreetMap الخام (ODbL) |
| `data/curated/*.json` | بيانات مجموعة من مصادر رسمية، كل سجل معاه مصادره وتاريخها |
| `scripts/build-data.mjs` | يدمج الخام مع المجمّع ويطلّع `data/generated/schools.json` و`areas.json` و`stats.json` |
| `scripts/publish-pass.mjs` | آخر مرحلة قبل النشر: يشيل بيانات التواصل الوهمية، يحوّل الأرقام القديمة، يحدد النوع من الاسم، ويعلّم الأماكن اللي مالهاش غير اسم (`bare`) |
| `scripts/validate-data.mjs` | قواعد البيانات: لو سجل من غير مصدر أو مصاريف من غير سنة ورابط، الـ build يقع |
| `supabase/migrations/` | سكيمة قاعدة البيانات (لسه مش متوصلة بالموقع) |
| `scripts/make-seed.mjs` | `npm run seed` يطلّع `supabase/seed.sql` بنفس بيانات الموقع |
| `.github/workflows/deploy.yml` | CI/CD: تحقق من البيانات، typecheck، build، ونشر على GitHub Pages مع كل push على `main` |

## إضافة الجيزة والقليوبية (أو تحديثهم)

```bash
# 1. حط الملف الخام في data/raw/easyschools-gc.json
node scripts/import-easyschools.mjs   # بيكتب data/areas-gc.json و data/curated/zz-easyschools-gc.json
npm run data                          # دمج + فحص
npm run typecheck && npx next build
```

الملفات اللي بتتعمل لها commit: الملف الخام، `data/areas-gc.json`، `data/curated/zz-easyschools-gc.json`، `data/easyschools-import-stats.json`. القواعد في `data/QUALITY_REPORT.md` قسم 12.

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
