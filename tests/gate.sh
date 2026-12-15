#!/bin/sh
# بوابة الدمج: الاختبارات لازم تعدي قبل ما أي حاجة توصل لـ main (والإنتاج بيتنشر من main).
# الاستخدام:  sh tests/gate.sh            (بيفحص الـ preview ويدمج لو كله أخضر)
#             sh tests/gate.sh --check    (بيفحص بس، من غير أي دفع)
set -e
BASE="${BASE:-https://alex-shop-csp-test.goyoussef968.workers.dev}"
echo "1/2 الاختبارات على $BASE"
node tests/run.mjs --base "$BASE"
if [ "$1" = "--check" ]; then echo "الفحص عدّى. مفيش دفع."; exit 0; fi
echo "2/2 الاختبارات عدّت — بندمج main-fixes في main"
git fetch origin
git checkout main
git merge --ff-only origin/main || git merge --no-edit origin/main
git merge --no-edit main-fixes
git push origin main
git checkout main-fixes
echo "خلص: main اتنشر."
