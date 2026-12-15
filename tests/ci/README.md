# بوابة GitHub Actions (جاهزة، محتاجة صلاحية توكن)

الملف `tests.yml.template` هو الـ workflow اللي بيمنع دمج أي PR لـ main قبل ما الاختبارات تعدي.

هو مش في مكانه (`.github/workflows/tests.yml`) لأن توكن جيت هاب اللي في الساندبوكس مش معاه صلاحية
`workflow`، وجيت هاب بيرفض رفع أي ملف تحت `.github/workflows` من غير الصلاحية دي.

لتفعيله، واحد من اتنين:

1. تضيف صلاحية `workflow` للتوكن، وبعدها:
   `mkdir -p .github/workflows && cp tests/ci/tests.yml.template .github/workflows/tests.yml`
2. أو ترفع الملف بنفسك من حساب جيت هاب بنفس المسار.

بعد ما الملف يوصل `main`:

- كل PR لـ main هيشغّل الاختبارات على الـ preview تلقائيًا.
- فعّل الحماية: Settings → Branches → main → Require status checks → اختار `smoke`.
- لو عايز تغيّر عنوان الـ preview: Settings → Variables → `PREVIEW_URL`.

لحد ما ده يحصل، البوابة الشغالة دلوقتي هي `tests/gate.sh`: بتشغّل نفس الاختبارات، ولو فشلت
بترفض الدمج والدفع لـ main.
