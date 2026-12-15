# بوابة الدمج على main

الـ workflow شغال ومتركّب على `main` في `.github/workflows/tests.yml` (رفعه صاحب الموقع بنفسه).
النسخة اللي في `tests/ci/tests.yml.template` هي نفس الملف بالظبط، محفوظة هنا كمرجع.

بيشتغل في حالتين: على كل PR لـ main، ولما تطلبه بنفسك من تبويب Actions.

## تفعيل الحماية (مرة واحدة)

Settings → Branches → Add branch protection rule:

- Branch name pattern: `main`
- فعّل "Require status checks to pass before merging"
- دوّر على `smoke` واختاره (بيظهر بعد أول تشغيل للـ workflow)
- Save

بعد كده أي PR لـ main مش هيتدمج قبل ما الاختبارات تعدي.

لو عايز تغيّر عنوان الـ preview اللي الاختبارات بتشتغل عليه: Settings → Variables → `PREVIEW_URL`.
من غير المتغير ده، الاختبارات بتشتغل على الـ preview الافتراضي المكتوب في الملف.
