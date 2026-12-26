/* أليكس شوب: ترجمة الواجهة (عربي/English). قاموس واحد، من غير مكتبات.
   أسماء المحلات والمنتجات والوحدات والأقسام والأسعار بتفضل زي ما هي متخزنة، ومش بتتترجم. */
(function(){
'use strict';
var KEY='alexshop_lang';
var lang='ar';
try{lang=localStorage.getItem(KEY)==='en'?'en':'ar'}catch(e){}
function apply(){var h=document.documentElement;h.lang=lang;h.dir=lang==='en'?'ltr':'rtl'}
apply();

// [عربي, English]. القاموس الوحيد. الجمل القصيرة (كلمة واحدة تحت 9 حروف) بتتطابق كاملة بس.
var D=[
['أليكس شوب','Alex Shop'],
['توصيل من محلات العجمي لباب بيتك','Agamy delivery to your door'],
['توصيل بقالة ومحلات العجمي لباب بيتك','Groceries and Agamy shops delivered to your door'],
['حسابي','My account'],['حسابي','My account'],['الاسم','Name'],['تغيير كلمة السر','Change password'],['كلمة السر الحالية','Current password'],['كلمة السر الجديدة (8 حروف على الأقل)','New password (at least 8 characters)'],['سجّل خروج من باقي الأجهزة','Sign out of other devices'],['اتحفظ الاسم ✓','Name saved ✓'],['اكتب الاسم','Enter your name'],['املا الخانتين','Fill both fields'],['كلمة السر الجديدة لازم 8 حروف على الأقل','New password must be at least 8 characters'],['اتغيّرت كلمة السر ✓ وخرجنا باقي الأجهزة','Password changed ✓ other devices signed out'],['كلمة السر الحالية غلط','Current password is wrong'],['محاولات كتير، جرّب بعد شوية','Too many attempts, try again later'],['جلستك خلصت — سجل دخولك تاني','Your session expired, sign in again'],['حصلت مشكلة، جرّب تاني','Something went wrong, try again'],['مقدرناش نحفظ الاسم، جرّب تاني','Could not save the name, try again'],['هنخرّجك من كل الأجهزة التانية. تكمّل؟','This signs you out of all other devices. Continue?'],['اتسجّل الخروج من باقي الأجهزة ✓','Signed out of other devices ✓'],['السعر:','Price:'],['كل الأسعار','All prices'],['تحت 50 ج','Under 50 EGP'],['50 – 100 ج','50 – 100 EGP'],['100 – 200 ج','100 – 200 EGP'],['فوق 200 ج','Over 200 EGP'],['مفيش منتجات في النطاق ده. جرّب سعر تاني.','No products in this range. Try another price.'],['منتجات شبه ده','Similar products'],['رجوع للمحل','Back to store'],['ضيف للسلة','Add to cart'],['اسأل أليكس','Ask Alex'],['مساعد أليكس','Alex assistant'],['أهلاً! قولي محتاج إيه وأنا أقترحلك من المنتجات اللي عندنا. مثلاً: «عايز فطار» أو «حاجة للضيوف».','Hi! Tell me what you need and I will suggest products we have. For example: "breakfast" or "something for guests".'],['فطار','Breakfast'],['للضيوف','For guests'],['الأرخص','Cheapest'],['اكتب طلبك...','Type your request...'],['ابعت','Send'],['استنى شوية وجرّب تاني.','Wait a bit and try again.'],['المساعد مش متاح دلوقتي. تقدر تدوّر من البحث.','The assistant is not available now. You can use search.'],['المساعد مش متاح دلوقتي. جرّب تاني بعد شوية.','The assistant is not available now. Try again later.'],['اتضاف للسلة ✓','Added to cart ✓'],['دي اقتراحاتي ليك:','Here are my suggestions:'],['ده اللي لقيته عندنا:','Here is what I found:'],['ملقيتش حاجة مناسبة دلوقتي. جرّب تكتب اسم المنتج بشكل تاني.','I could not find a match. Try typing the product name differently.'],['مساعد أليكس','Alex assistant'],['فطار','Breakfast'],['للضيوف','For guests'],['الأرخص','Cheapest'],['تابع طلبك','Track order'],['نفد','Sold out'],['المنتج ده نفد حالياً','This product is out of stock right now'],['سياسة الخصوصية','Privacy policy'],['شروط الاستخدام','Terms of use'],['مركز المساعدة','Help center'],['اطلب حذف حسابي وبياناتي','Request deletion of my account and data'],['اطلب حذف حسابي وبياناتي','Request deletion of my account and data'],['هنبعت للدعم طلب حذف حسابك وبياناتك. موافق؟','We will send support a request to delete your account and data. OK?'],
['توصيل بقالة من محلات العجمي','groceries delivery from Agamy shops'],['السلة','Cart'],['الملف','Profile'],['الدعم','Support'],['اطلب','Order'],['المفضلة','Favorites'],['الإعدادات','Settings'],['المحلات','Shops'],
['أليكس شوب — توصيل بقالة ومحلات العجمي','Alex Shop: groceries and Agamy shops delivered'],
['أليكس شوب بيوصّل طلبات البقالة والسوبر ماركت من محلات العجمي في الإسكندرية لحد باب البيت. التوصيل في حدود 30 لـ 45 دقيقة، والدفع كاش عند الاستلام أو فودافون كاش أو إنستاباي.','Alex Shop delivers grocery and supermarket orders from Agamy shops in Alexandria to your door. Delivery takes about 30 to 45 minutes, and you pay cash on delivery, by Vodafone Cash or InstaPay.'],
['الأقسام اللي بتلاقيها على أليكس شوب','Categories you will find on Alex Shop'],

['المنتجات المتاحة وأسعارها بتظهر جوه الموقع نفسه، وبتتحدّث من المحلات.','Available products and prices are shown inside the site and updated by the shops.'],
['افتح المتجر واطلب','Open the store and order'],
['أليكس شوب:','Alex Shop:'],['اطلب توصيل لحد باب البيت','Order delivery to your door'],
['شوف','See'],['من','from'],['على أليكس شوب بـ','on Alex Shop for'],
['شفتهم قريب','Recently viewed'],['تثبيت التطبيق','Install the app'],
['اتشال من المفضلة','Removed from favorites'],['اتضاف للمفضلة:','Added to favorites:'],['اتضاف للمفضلة','Added to favorites'],
['من أقسام بتحبها','From categories you like'],['في مفضلتك','In your favorites'],['طلبته قبل كده','You ordered it before'],
['العروض','Offers'],['الأكثر مبيعاً','Best sellers'],['وصل حديثاً','New arrivals'],['مقترحة ليك','Suggested for you'],
['انتهى عرض، الأسعار اتحدّثت','An offer ended, prices updated'],['خلص العرض','Offer ended'],['ينتهي بعد','Ends in'],['أيام','days'],
['ضيف','Add'],['خصم','Discount'],['عروض لفترة محدودة','Limited-time offers'],
['اتباع','Sold'],['قطعة آخر 30 يوم','pieces in the last 30 days'],
['اتضاف','Added'],['اتضاف:','Added:'],['منتج للسلة','items to cart'],['مبقوش متاحين','are no longer available'],['المنتجات دي مبقتش متاحة','These products are no longer available'],
['جديد','New'],['مقبول','Accepted'],['اتجهز','Prepared'],['خرج للتوصيل','Out for delivery'],['اتسلّم','Delivered'],['ملغي','Cancelled'],
['اتسجّل وبنراجعه','Received, we are reviewing it'],['اتقبل وبنجهزه','Accepted, we are preparing it'],['اتجهز ومستني الكابتن','Ready, waiting for the driver'],['خرج للتوصيل، في الطريق ليك','Out for delivery, on its way to you'],['اتسلّم، بالهنا والشفا','Delivered, enjoy!'],
['طلبك','Your order'],['الطلب اتلغى','The order was cancelled'],
['عندك','You have'],['طلب فيه اقتراح استبدال محتاج ردك — دوس هنا','An order has a substitution suggestion that needs your answer. Tap here'],
['لحظة...','One moment...'],['تمام — هنبدأ نجهز طلبك','Done, we will start preparing your order'],['تم الرد','Answer sent'],['حصلت مشكلة — جرّب تاني','Something went wrong. Try again'],
['طلب','Order'],['اقتراح استبدال','Substitution suggestion'],['المتجر مش لاقي صنف من طلبك واقترح بديل. وافق عليه أو ارفضه.','The store could not find an item from your order and suggested a replacement. Approve or decline it.'],
['الأصلي','Original'],['البديل المقترح','Suggested replacement'],['موافق على البديل','Accept replacement'],['مش موافق','Decline'],['وافقت على البديل','You accepted the replacement'],['رفضت البديل','You declined the replacement'],['بدون بديل','No replacement'],
['جاري تجهيز طلبك','Preparing your order'],['المتجر بيجهّز طلبك دلوقتي. باقي تقديري:','The store is preparing your order now. Estimated time left:'],['جاهز للاستلام أو التسليم','Ready for pickup or delivery'],['المتجر جهّزه وهيوصلك في أقرب وقت.','The store has prepared it and it will reach you soon.'],['المتجر خلّص التجهيز','The store finished preparing'],
['منتج','item'],['عرض السلة','View cart'],
['مفضلة','Favorite'],['دوّر على منتج...','Search for a product...'],['مفيش نتيجة لـ','No results for'],['جرّب كلمة تانية','try another word'],['اقترح علينا نوفّره','Suggest we stock it'],
['وفيه','And'],['نتيجة تانية — كمّل كتابة عشان تضيّق البحث','more results. Keep typing to narrow the search'],
['السلام عليكم','Hello'],['عندي استفسار عن أليكس شوب','I have a question about Alex Shop'],['دعم واتساب','WhatsApp support'],['بنرد عليك','We reply fast'],['توصيل سريع','Fast delivery'],['30 لـ 45 دقيقة','30 to 45 minutes'],['كاش عند الاستلام','Cash on delivery'],['أو فودافون كاش أو إنستاباي','or Vodafone Cash or InstaPay'],
['عميل جديد؟','New customer?'],['اطلب أول طلب، وبعد ما يوصلك هتلاقي كود خصم','Place your first order, and once it arrives you get a discount code of'],['جاهز لطلبك الجاي (لطلبات 350 ج أو أكتر).','ready for your next order (orders of 350 EGP or more).'],
['مفتوح لحد','Open until'],['مقفول دلوقتي · بيفتح','Closed now · opens'],['مقفول دلوقتي','Closed now'],['وبيفتح','and opens'],
['عميل بلاتيني','Platinum customer'],['عميل ذهبي','Gold customer'],['عميل فضي','Silver customer'],['عميل جديد','New customer'],
['كل اللي تحتاجه من محلات منطقتك','Everything you need from shops in your area'],['يوصلك لباب البيت','delivered to your door'],['تشكيلة مختارة من أجود المحلات — بقالة وحاجات البيت كلها.','A selection from the best shops: groceries and all your home needs.'],['اطلب في دقيقة، والتوصيل علينا.','Order in a minute, we handle delivery.'],
['محلات','shops'],['محل','shop'],['كاش أو فودافون كاش أو إنستاباي','Cash, Vodafone Cash or InstaPay'],['تجربة تسوّق تليق بيك','A shopping experience worthy of you'],
['حد أدنى','Min order'],['توصيل','Delivery'],['الطلب من موقع كارفور','Order on the Carrefour site'],['الطلب من كارفور بيتم على موقع كارفور الرسمي','Ordering from Carrefour happens on the official Carrefour site'],['أليكس شوب مش بيوصّل طلبات كارفور. اضغط الزرار وهتكمّل طلبك على carrefouregypt.com.','Alex Shop does not deliver Carrefour orders. Tap the button to complete your order on carrefouregypt.com.'],['الأسعار اللي تحت هي أسعار كارفور المعلنة، وبتتحدّث مع كتالوج أليكس شوب.','The prices below are Carrefour published prices, synced with the Alex Shop catalog.'],['اطلب من موقع كارفور الرسمي','Order from the official Carrefour site'],['هتكمّل على carrefouregypt.com','You finish on carrefouregypt.com'],['موقع كارفور','Carrefour site'],['منتجات كارفور بتتطلب من موقع كارفور الرسمي — شيلها من السلة عشان تكمّل.','Carrefour items are ordered on the official Carrefour site. Remove them from the cart to continue.'],['منتجات كارفور بتتطلب من موقعه الرسمي. شيلها من السلة وكمّل.','Carrefour items are ordered on its official site. Remove them and continue.'],['مجاني','Free'],['الأكثر طلباً','Most ordered'],['مفيش محلات لسه','No shops yet'],
['اقترح منتج','Suggest a product'],['مش لاقي حاجة؟ قولنا عليها وهنحاول نوفرها','Cannot find something? Tell us and we will try to stock it'],
['رجوع للمحلات','Back to shops'],['شارك المحل على واتساب','Share the shop on WhatsApp'],['ترتيب:','Sort:'],['الافتراضي','Default'],['الأرخص','Cheapest'],['الأغلى','Most expensive'],['العروض أولاً','Offers first'],['الكل','All'],
['كمّل تسوّق','Keep shopping'],['كود الخصم','Discount code'],['طبّق','Apply'],['المجموع','Subtotal'],['رسوم التوصيل','Delivery fee'],['الإجمالي','Total'],['الإجمالي:','Total:'],['راجع التنبيهات فوق','Review the notices above'],['كمّل الطلب','Continue'],
['السلة فاضية','Your cart is empty'],['لسه مضفتش حاجة. اختار محل وابدأ اطلب.','You have not added anything yet. Pick a shop and start ordering.'],['اتفرج على المحلات','Browse shops'],
['رجوع للسلة','Back to cart'],['سجل دخولك الأول','Sign in first'],['عشان تأكد طلبك لازم يكون ليك حساب.','You need an account to confirm your order.'],['بتسجل برقم موبايلك وكلمة سر في ثواني، وطلباتك تفضل محفوظة في حسابك.','Sign up with your phone number and a password in seconds, and your orders stay saved in your account.'],['تسجيل الدخول / حساب جديد','Sign in / New account'],
['بيانات التوصيل','Delivery details'],['الاسم','Name'],['اسمك الكامل','Your full name'],['اكتب اسمك','Enter your name'],['رقم الموبايل (من حسابك)','Mobile number (from your account)'],['اكتب رقم موبايل صحيح (11 رقم يبدأ بـ 01)','Enter a valid mobile number (11 digits starting with 01)'],
['العنوان بالتفصيل','Full address'],['المنطقة، الشارع، رقم العمارة والشقة','Area, street, building and apartment number'],['اكتب العنوان','Enter the address'],['نوع العنوان','Address type'],['البيت','Home'],['الشغل','Work'],['تاني','Other'],['احفظ العنوان ده على جهازي','Save this address on my device'],
['الإيميل (اختياري)','Email (optional)'],['اكتب إيميل صحيح أو سيبه فاضي','Enter a valid email or leave it empty'],['موقعك على الخريطة (اختياري)','Your location on the map (optional)'],['حدّث مكاني','Update my location'],['استخدم مكاني','Use my location'],['اتحدد مكانك — هيتبعت مع طلبك للأدمن والكابتن','Location set. It will be sent with your order to the admin and the driver'],
['طريقة الدفع','Payment method'],['فودافون كاش','Vodafone Cash'],['ميعاد التوصيل','Delivery time'],['في أقرب وقت','As soon as possible'],['اختار ميعاد','Pick a time'],['النهارده','Today'],['بكره','Tomorrow'],['الميعاد ده عدّى — اختار ميعاد تاني','That time has passed. Pick another'],
['أكّد الطلب','Confirm order'],['طلبك اتسجّل يا','Your order is placed,'],['رقم الطلب:','Order number:'],['رقم الطلب','Order number'],['اتحسب ليك خصم','A discount was applied'],['ميعاد التوصيل:','Delivery time:'],['التوصيل خلال 45-60 دقيقة إن شاء الله','Delivery within 45-60 minutes, God willing'],
['معرفناش نسجّل الميعاد اللي اخترته — هنتواصل معاك لتحديده.','We could not save the time you chose. We will contact you to set it.'],['هنتواصل معاك على رقمك لتأكيد الطلب.','We will contact you on your number to confirm the order.'],['تابع حالة طلبك','Track your order status'],['ارجع للرئيسية','Back to home'],
['ضيفنا العزيز','Dear guest'],['مسجل دخولك','You are signed in'],['حسابك محفوظ برقمك','Your account is saved with your number'],['تقدر تدخل عليه من أي جهاز','You can sign in from any device'],['تسجيل الخروج','Sign out'],
['إيميلك','Your email'],['اختياري. هنبعتلك عروض بس لو وافقت تحت، وتقدر تمسحه أو توقف العروض في أي وقت.','Optional. We only send offers if you agree below, and you can remove it or stop offers any time.'],['إيميلك مؤكد وهتوصلك العروض','Your email is confirmed and you will get offers'],['مستني تأكيدك: افتح الإيميل اللي بعتناه ودوس على الزرار','Waiting for your confirmation: open the email we sent and tap the button'],['حفظ الإيميل','Save email'],
['اعمل حساب جديد','Create a new account'],['سجل دخولك','Sign in'],['اسمك','Your name'],['رقم الموبايل','Mobile number'],['كلمة السر','Password'],['حروف أو أرقام على الأقل','letters or digits at least'],['هنستخدمه في العروض بس لو وافقت تحت. تقدر تسيبه فاضي.','We only use it for offers if you agree below. You can leave it empty.'],['كود دعوة (اختياري)','Invite code (optional)'],['إنشاء الحساب','Create account'],['دخول','Sign in'],['عندك حساب؟ سجل دخولك','Have an account? Sign in'],['جديد عندنا؟ اعمل حساب','New here? Create an account'],
['طلبات','Orders'],['إجمالي مشترياتك','Total purchases'],['عميل منذ','Customer since'],['آخر طلباتك','Your latest orders'],['منتجات','Products'],['اطلب تاني','Order again'],['قيّم','Rate'],['دوس على أي طلب عشان تتابع حالته.','Tap any order to follow its status.'],['طلباتك وبياناتك محفوظة على جهازك ده بس — مفيش حد يقدر يشوفها برقمك.','Your orders and data are saved on this device only. Nobody can see them with your number.'],
['لسه مفيش طلبات من الجهاز ده','No orders from this device yet'],['ابدأ أول طلب','Start your first order'],['أول ما تطلب، طلباتك هتتحفظ هنا على جهازك بس — مش على السيرفر.','Once you order, your orders are saved here on your device only, not on the server.'],
['المنتجات اللي حفظتها. محفوظة على جهازك ده بس.','Products you saved. Saved on this device only.'],['مفيش حاجة في المفضلة','Nothing in favorites'],['دوس على القلب','Tap the heart'],['في أي منتج عشان تلاقيه هنا بسرعة.','on any product to find it here quickly.'],
['الدعم الفني','Support'],['محتاج مساعدة؟','Need help?'],['إحنا معاك','We are with you'],['راسلنا من هنا، أو كلمنا واتساب أو اتصل بينا — فريق أليكس شوب بيرد بسرعة.','Message us here, or chat on WhatsApp or call us. The Alex Shop team replies fast.'],['راسلنا من هنا','Message us here'],['الاسم (اختياري)','Name (optional)'],['رسالتك','Your message'],['اكتب استفسارك أو مشكلتك','Write your question or problem'],['ابعت الرسالة','Send message'],['واتساب الدعم','Support WhatsApp'],['أسرع رد — ابعت رسالتك وهنرد عليك','Fastest reply. Send your message and we will answer'],['اتصال مباشر','Direct call'],
['مش لاقي حاجة؟ قولنا عليها','Cannot find something? Tell us'],['مشكلة في طلب؟','Problem with an order?'],['تابع حالة طلبك الأول من صفحة المتابعة','Check your order status first on the tracking page'],['رجوع','Back'],
['قولنا إيه المنتج اللي نفسك نوفّره، وهنحاول نضيفه.','Tell us which product you would like us to stock, and we will try to add it.'],['اسم المنتج','Product name'],['مثال: جبنة رومي، زيت زيتون','Example: Roumy cheese, olive oil'],['المحل (اختياري)','Shop (optional)'],['لو عارف المحل','If you know the shop'],['رقم موبايلك (اختياري، لو عايزنا نرد عليك)','Your mobile number (optional, if you want us to reply)'],['ابعت الاقتراح','Send suggestion'],
['مظهر الموقع','Site appearance'],['داكن أو فاتح — على ذوقك','Dark or light, your choice'],['داكن','Dark'],['فاتح','Light'],['منطقتي','My area'],['بتتملى تلقائي في عنوان التوصيل لما تطلب','Filled automatically in the delivery address when you order'],['مثال: العجمي — الهانوفيل','Example: Agamy, Hanoville'],['حفظ','Save'],['اللغة','Language'],
['برقم الطلب وموبايلك','with your order number and mobile'],['صُنع بحب في العجمي','Made with love in Agamy'],
['بنشيك...','Checking...'],['الكود ده مش صح أو مش شغال دلوقتي','This code is invalid or not working right now'],['حصلت مشكلة في الاتصال. اتأكد من الإنترنت وجرب تاني.','Connection problem. Check your internet and try again.'],
['عندك كود خصم','You have a discount code'],['ج لطلبك الجاي (لطلبات','EGP for your next order (orders of'],['استخدم الكود','Use the code'],
['اكتب اسم المنتج الأول','Enter the product name first'],['رقم الموبايل مش صحيح (أو سيبه فاضي)','The mobile number is not valid (or leave it empty)'],['جاري الإرسال...','Sending...'],['وصل اقتراحك — شكراً ليك','We got your suggestion. Thank you'],['ابعت اقتراح تاني','Send another suggestion'],['حصلت مشكلة في الإرسال — جرّب تاني','Sending failed. Try again'],['اكتب رسالتك الأول','Write your message first'],['وصلت رسالتك — هنرد عليك قريب','Message received. We will reply soon'],['حصلت مشكلة في الإرسال — جرّب تاني أو كلمنا واتساب','Sending failed. Try again or chat with us on WhatsApp'],
['سجّل — مستني أول طلب يتسلّم','Signed up, waiting for the first delivered order'],['طلبه اتسلّم وخدت خصمك','His order was delivered and you got your discount'],['مش مؤهل','Not eligible'],['جرّب أليكس شوب، توصيل من محلات العجمي لباب بيتك','Try Alex Shop, delivery from Agamy shops to your door'],['سجّل بكود دعوتي','Sign up with my invite code'],['وسجّل من هنا:','and sign up here:'],
['ادعي صحابك واكسب خصم','Invite friends and earn a discount'],['لما حد يسجّل بكودك وأول طلب ليه يتسلّم، بتاخد خصم','When someone signs up with your code and their first order is delivered, you get a discount of'],['على طلبك الجاي.','on your next order.'],['ابعت الدعوة على واتساب','Send the invite on WhatsApp'],['لسه محدش سجّل بكودك.','No one has signed up with your code yet.'],
['عندك خصم','You have a discount'],['لحد','up to'],['ج) على الطلب ده، مكافأة دعوتك','EGP) on this order, your invite reward'],['استخدمه','Use it'],
['كلمة السر لازم تكون 8 حروف أو أرقام على الأقل','The password must be at least 8 letters or digits'],['اكتب إيميلك الأول لو عايز توصلك العروض','Enter your email first if you want offers'],['الرقم أو كلمة السر مش صح','Wrong number or password'],['الرقم ده مسجل قبل كده — جرّب تسجل دخولك','This number is already registered. Try signing in'],['اكتب رقم موبايل صحيح','Enter a valid mobile number'],['كلمة السر ضعيفة — استخدم 8 حروف أو أرقام على الأقل ومش رقم موبايلك أو حاجة سهلة','Weak password. Use at least 8 letters or digits, not your phone number or something easy'],['محاولات كتير — جرّب بعد شوية','Too many attempts. Try again in a bit'],
['اكتب إيميل صحيح','Enter a valid email'],['اتحفظ. هنبعتلك إيميل فيه زرار تأكيد، دوس عليه عشان توصلك العروض','Saved. We will email you a confirmation button, tap it to receive offers'],['اتحفظ','Saved'],['اتمسح الإيميل','Email removed'],
['متصفحك مش بيدعم تحديد الموقع — طلبك هيكمل عادي من غيره','Your browser does not support location. Your order will go through without it'],['بنحدد مكانك… لو ظهر طلب إذن الموقع اضغط «سماح»','Finding your location. If a permission prompt appears, tap "Allow"'],['الموقع متقفول للمتصفح','Location is blocked for the browser'],
['عناوين محفوظة على الجهاز','Addresses saved on this device'],['مواعيد التوصيل','Delivery times'],['مسح العنوان','Delete address'],['أول طلب: نحفظ العنوان تلقائي','First order: we save the address automatically'],['مفيش مواعيد النهارده — اختار بكره','No slots today. Pick tomorrow'],['جاري إرسال الطلب...','Sending your order...'],
['كود الخصم ده لطلبات 350 ج أو أكتر من المنتجات','This code is for orders of 350 EGP or more in products'],['كود الخصم ده مش شغال دلوقتي. شيله وكمّل الطلب.','This code is not working right now. Remove it and continue the order.'],
['المحل','The shop'],['قفل دلوقتي. شيل منتجاته أو ارجع بعدين.','just closed. Remove its items or come back later.'],['جلستك خلصت — سجل دخولك تاني','Your session ended. Sign in again'],['حصلت مشكلة في إرسال الطلب. اتأكد من الإنترنت وجرب تاني.','Problem sending the order. Check your internet and try again.'],
['تمام','OK'],['تم إلغاء اشتراكك. مش هتوصلك عروض على الإيميل تاني.','You are unsubscribed. You will not get offers by email anymore.'],['حصلت مشكلة — جرّب تاني بعد شوية.','Something went wrong. Try again in a bit.'],['حصلت مشكلة في الاتصال — جرّب تاني.','Connection problem. Try again.'],['تمام، إيميلك اتأكد. هتوصلك عروض أليكس شوب، وتقدر تلغي في أي وقت.','Done, your email is confirmed. You will get Alex Shop offers and can cancel any time.'],
['ثبّت أليكس شوب على موبايلك وافتحه بضغطة','Install Alex Shop on your phone and open it in one tap'],['ثبّت التطبيق','Install app'],['إغلاق','Close'],
['شيل منتجاته من السلة عشان تكمّل.','Remove its items from the cart to continue.'],['الحد الأدنى في','Minimum order at'],['ج. زوّد في السلة.','EGP. Add more to your cart.'],
['كود الخصم ده لطلبات','This discount code is for orders of'],['ج أو أكتر (مجموع المنتجات من غير التوصيل). زوّد في السلة عشان يتطبّق.','EGP or more (products only, without delivery). Add more to your cart to apply it.'],
['إيميل العميل (اختياري)','Customer email (optional)'],
// track
['تابع حالة طلبك','Track your order'],['رقم الموبايل اللي طلبت بيه','The mobile number you ordered with'],['مثال:','Example:'],['شوف الحالة','Check status'],['رقم الطلب أو الموبايل غلط. اتأكد منهم وجرب تاني.','The order number or mobile is wrong. Check them and try again.'],
['الطلب ده اتلغى. لو عندك استفسار كلمنا.','This order was cancelled. Contact us if you have a question.'],['المتجر بيجهّز طلبك دلوقتي','The store is preparing your order now'],['طلبك اتجهز ومستني الكابتن يتحرك','Your order is ready and waiting for the driver'],['طلبك اتسجّل وبنراجعه','Your order is placed and we are reviewing it'],['طلبك اتقبل وبنجهزه','Your order is accepted and we are preparing it'],['الطلب خرج للتوصيل، في الطريق ليك','The order is out for delivery, on its way to you'],['اتسلّم! بالهنا والشفا','Delivered! Enjoy!'],
['المندوب اللي جايلك:','Your driver:'],['اتصل بالمندوب','Call the driver'],['واتساب','WhatsApp'],['الأصناف:','Items:'],['شامل توصيل','includes delivery'],['تحديث الحالة','Refresh status'],['كلم الدعم واتساب','Chat with support on WhatsApp'],['عندي استفسار عن طلبي من أليكس شوب','I have a question about my Alex Shop order'],
['تم استلام طلبك','Order received'],['جارٍ مراجعة الطلب','Reviewing the order'],['تم تأكيد الطلب','Order confirmed'],['جاري تجهيز طلبك','Preparing your order'],['الطلب في الطريق إليك','The order is on its way'],['تم تسليم طلبك بنجاح','Your order was delivered'],['الآن — بنشتغل على طلبك','Now, we are working on your order'],
['موعد التوصيل:','Delivery time:'],['بنحمّل حالة طلبك...','Loading your order status...'],['الرابط ده مش شغال أو الطلب مش موجود. جرّب برقم الطلب من النموذج، أو سجل دخولك بنفس الحساب اللي طلبت بيه.','This link is not working or the order does not exist. Try with the order number from the form, or sign in with the same account you ordered with.'],['حصلت مشكلة في الاتصال. حدّث الصفحة وجرب تاني.','Connection problem. Refresh the page and try again.'],['بنبحث...','Searching...'],
['تقييمات العملاء','Customer ratings'],['التوصيل','Delivery'],['سرعة المندوب ومعاملته','Driver speed and manner'],['الخدمة','Service'],['تعامل المحل وخدمة العملاء','Shop handling and customer service'],['التحضير','Preparation'],['تجهيز الطلب وترتيبه','Order preparation and packing'],['جودة المنتجات','Product quality'],['المنتجات زي ما توقعتها؟','Were the products as you expected?'],['سهولة الطلب','Ease of ordering'],['تجربتك وانت بتطلب من الموقع','Your experience ordering on the site'],
['قيّم تجربتك','Rate your experience'],['رأيك بيفرق معانا وبيساعدنا نطوّر الخدمة على طول','Your opinion matters and helps us improve the service'],['عندك أي ملحوظة؟ اكتبها هنا (اختياري)','Any notes? Write them here (optional)'],['ابعت التقييم','Send rating'],['شكرًا على تقييمك!','Thanks for your rating!'],['تقييمك العام:','Your overall rating:'],['عدّل التقييم','Edit rating'],['جاري تحميل التقييم...','Loading rating...'],['دوس على النجوم وقيّم حاجة واحدة على الأقل','Tap the stars and rate at least one thing'],['بيتبعت...','Sending...'],['التقييم بيفتح بعد ما الطلب يوصلك','Rating opens after your order arrives'],['حصلت مشكلة في الاتصال — جرّب تاني','Connection problem. Try again'],
['لو المتجر اقترح بديل لصنف في طلبك، سجّل دخولك من','If the store suggests a replacement for an item in your order, sign in from the'],['الصفحة الرئيسية','home page'],['عشان تشوف الاقتراح وتوافق عليه.','to see the suggestion and approve it.'],['فيه اقتراح استبدال مستني ردك — الطلب مش هيتجهز غير لما ترد','A substitution suggestion is waiting for your answer. The order will not be prepared until you reply'],
['تم — المتجر هيكمّل طلبك على الأساس ده','Done. The store will complete your order on that basis'],['تم تسجيل ردك','Your answer was saved'],
['لو جاي من صفحة التأكيد، عبّي رقم الطلب والموبايل لوحدهم','']
];
var EXACT=Object.create(null),PH=[];
D.push(['أوافق أستلم عروض وأخبار أليكس شوب على إيميلي. هنبعتلك إيميل فيه زرار تأكيد الأول، ومفيش عروض من غيره (اختياري، وتقدر تلغي في أي وقت).','I agree to receive Alex Shop offers and news by email. We will send you a confirmation email first, and no offers go out without it (optional, and you can cancel any time).']);
D.push(['دوس على القلب ♡ في أي منتج عشان تلاقيه هنا بسرعة.','Tap the heart ♡ on any product to find it here quickly.']);
D.push(['أليكس شوب · العجمي','Alex Shop · Agamy']);
// نصوص كانت فاضلة عربي في الوضع الإنجليزي (26 ديسمبر): الشيك أوت كضيف، إنستاباي، الجوايز، التتبع
D.push(
['إنستاباي','InstaPay'],
['بتطلب كضيف من غير حساب. أكواد الخصم والهدايا ونقاط الولاء للحسابات بس، ما عدا كود كارت الخدش بتاعك بيشتغل كضيف من نفس الجهاز. بعد تأكيد الطلب هنطلب منك تأكيد سريع على واتساب.','You are ordering as a guest without an account. Discount codes, gifts and loyalty points are for accounts only, except your scratch card code, which works as a guest on this device. After you confirm the order we will ask you for a quick confirmation on WhatsApp.'],
['حوّل إجمالي الطلب على إنستاباي','Transfer the order total by InstaPay'],
['وبعد التحويل اكتب الرقم المرجعي، وهو مطلوب عشان الطلب يكمل.','After transferring, enter the reference number; it is required for the order to go through.'],
['الرقم المرجعي (مطلوب)','Reference number (required)'],
['حوّل إجمالي الطلب على إنستاباي الأول، واكتب الرقم المرجعي عشان الطلب يكمل.','Transfer the order total by InstaPay first, then enter the reference number so the order can go through.'],
['من الأكثر مبيعاً عندنا','From our best sellers'],
['نسيت كلمة السر','Forgot password'],
['كروت الخدش وأكواد الخصم','Scratch cards and discount codes'],
['لسه معندكش كروت. بعد كل طلب هيوصلك كارت خدش هنا: طلب صغير كود 5 ج، متوسط 10 ج، وكبير فوق 700 ج كود 50 ج.','No cards yet. After every order you get a scratch card here: a small order gives a 5 EGP code, a medium one 10 EGP, and a big one over 700 EGP gives a 50 EGP code.'],
['جوايزي','My rewards'],
['كارت كشط بعد كل طلب + تحدي الأسبوع','A scratch card after every order + the weekly challenge']
);
// صفحة التتبع (track.html): نصوص الواجهة + الجوايز + التقييم
D.push(
['متابعة الطلب بتتم بحسابك: لازم تكون مسجل دخول بنفس الحساب اللي طلبت بيه.','Tracking works with your account: you must be signed in with the same account you ordered with.'],
['مفيش طلب بالرقم ده على حسابك. اتأكد من رقم الطلب.','There is no order with this number on your account. Check the order number.'],
['اكتب رقم الطلب.','Enter the order number.'],
['سجل دخولك الأول عشان تشوف حالة طلبك — بنعرض الطلب لصاحبه بس.','Sign in first to see your order status. We only show an order to its owner.'],
['محاولات كتير في وقت قصير. استنى شوية وجرب تاني.','Too many attempts in a short time. Wait a bit and try again.'],
['جوايزك','Your rewards'],
['سجّل دخولك','Sign in'],
['شوف الحالة','Check status'],
['رقم الطلب','Order number'],
['سجّل دخولك برقم الموبايل وكلمة السر بتاعتك، وجوايزك هتظهر هنا.','Sign in with your mobile number and password and your rewards show up here.'],
['جوايزي','My rewards'],
['كارت مستني الكشط','card waiting to be scratched'],
['مفيش كروت جديدة. كل ما طلب يتسلّم، بيوصلك كارت تكشطه.','No new cards. Every time an order is delivered you get a card to scratch.'],
['جوائز الأسبوع خلصت. الكروت اللي معاك هتتكشط من جديد يوم السبت.','This week rewards are used up. Your cards can be scratched again on Saturday.'],
['جوائز الأسبوع خلصت — الكارت هيتكشط من جديد يوم السبت.','This week rewards are used up. The card can be scratched again on Saturday.'],
['جوائز الأسبوع خلصت — استلم جايزتك يوم السبت.','This week rewards are used up. Claim your reward on Saturday.'],
['اكشط هنا','Scratch here'],
['اكشط الكارت','Scratch the card'],
['كارت من طلب','A card from order'],
['اكشط وشوف جايزتك.','scratch it and see your prize.'],
['استخدم الكود في طلبك الجاي — مرة واحدة، وله تاريخ انتهاء.','Use the code on your next order. One time only, and it has an expiry date.'],
['انسخ الكود','Copy the code'],
['الكود اتنسخ:','Code copied:'],
['انسخ الكود:','Copy the code:'],
['تحدي الأسبوع','Weekly challenge'],
['مرات الأسبوع ده (من السبت للجمعة) وخد','times this week (Saturday to Friday) and get'],
['طلب وتاخد','more orders to get'],
['وصلت للتارجت — الجايزة هتتفتح أول ما يسمح الحد الأسبوعي.','You reached the target. The reward unlocks as soon as the weekly cap allows.'],
['استلم جايزتك:','Claim your reward:'],
['خدت جايزة الأسبوع:','You got this week reward:'],
['هداياك','Your gifts'],
['جاهزة تتضاف مجانًا في السلة.','Ready to add to your cart for free.'],
['ضيفها من السلة','Add it from the cart'],
['مش متاحة دلوقتي — تقدر تحوّلها لكوبون بقيمتها','Not available right now. You can turn it into a coupon worth'],
['حوّلها لكوبون','Turn it into a coupon'],
['روح للسلة وضيفها','Go to the cart and add it'],
['هديتك جاهزة — ضيفها من السلة وهتتحسب مجانًا مع طلبك الجاي. مرة واحدة، وله تاريخ انتهاء.','Your gift is ready. Add it from the cart and it counts free with your next order. One time only, and it has an expiry date.'],
['مبروك!','Congrats!'],
['جايزتك','your prize'],
['الهدية دي مش متاحة دلوقتي، فبدّلناها لك بكوبون بقيمتها — استخدمه في طلبك الجاي.','This gift is not available right now, so we swapped it for a coupon worth the same. Use it on your next order.'],
['اتحوّلت لكوبون:','Turned into a coupon:'],
['الهدية دي اتستخدمت بالفعل.','This gift was already used.'],
['مش قادرين نحوّلها دلوقتي — جرّب تاني.','We could not convert it right now. Try again.'],
['مبروك! كود الجايزة:','Congrats! Your reward code:'],
['لسه مكمّلتش التارجت.','You have not reached the target yet.'],
['سجّل دخولك الأول عشان تشوف جوايزك.','Sign in first to see your rewards.'],
['مش قادرين نجيب جوايزك دلوقتي — جرّب تحديث الصفحة.','We could not load your rewards right now. Try refreshing the page.'],
['بنسجّل دخولك...','Signing you in...'],
['بنستلم...','Claiming...'],
['محاولات كتير — استنى شوية','Too many attempts. Wait a bit'],
['مش قادرين نكشط الكارت دلوقتي — جرّب تاني.','We could not scratch the card right now. Try again.'],
['سجّل دخولك تاني.','Sign in again.'],
['اتصل بالمندوب','Call the driver'],
['شامل توصيل','includes delivery'],
['قيّم تجربتك','Rate your experience'],
['سجّل دخولك برقم الموبايل وكلمة السر بتاعتك، والتقييم هيفتح على طول.','Sign in with your mobile number and password and the rating opens right away.'],
['سجّل دخولك وكمّل التقييم','Sign in and continue rating'],
['اكتب رقم موبايل صحيح.','Enter a valid mobile number.'],
['اكتب كلمة السر.','Enter the password.'],
['جاري تحميل التقييم...','Loading your rating...'],
['رقم الموبايل مش مطابق للطلب ده. اتأكد منه وجرب تاني.','That mobile number does not match this order. Check it and try again.'],
['مش قادرين نفتح تقييم الطلب ده دلوقتي.','We cannot open the rating for this order right now.'],
['عندك أي ملحوظة؟ اكتبها هنا (اختياري)','Any notes? Write them here (optional)'],
['ابعت التقييم','Send rating'],
['شكرًا على تقييمك!','Thanks for your rating!'],
['تقييمك العام:','Your overall rating:'],
['عدّل التقييم','Edit rating'],
['دوس على النجوم وقيّم حاجة واحدة على الأقل','Tap the stars and rate at least one thing'],
['بيتبعت...','Sending...'],
['التقييم بيفتح بعد ما الطلب يوصلك','Rating opens after your order arrives'],
['لو المتجر اقترح بديل لصنف في طلبك، سجّل دخولك من','If the store suggests a replacement for an item in your order, sign in from the'],
['الصفحة الرئيسية','home page'],
['عشان تشوف الاقتراح وتوافق عليه.','to see the suggestion and approve it.'],
['فيه اقتراح استبدال مستني ردك — الطلب مش هيتجهز غير لما ترد','A substitution suggestion is waiting for your answer. The order will not be prepared until you reply'],
['وافق عليه أو ارفضه.','Approve or decline it.'],
['البديل المقترح','Suggested replacement'],
['موافق على البديل','Accept replacement'],
['مش موافق','Decline'],
['وافقت على البديل','You accepted the replacement'],
['رفضت البديل','You declined the replacement'],
['تم — المتجر هيكمّل طلبك على الأساس ده','Done. The store will complete your order on that basis'],
['تم تسجيل ردك','Your answer was saved'],
['بنحمّل حالة طلبك...','Loading your order status...'],
['حصلت مشكلة في الاتصال — جرّب تاني','Connection problem. Try again']
);
var TP=/[\s.:!؟?…]+$/;
D.forEach(function(p){if(!p[1])return;var a=p[0],e=p[1];if(TP.test(a)){a=a.replace(TP,'');e=e.replace(/[\s.:!?…]+$/,'')}p=[a,e];var k=norm(a);EXACT[k]=e;if(/\s/.test(a)||a.length>=6)PH.push(p)});
PH.sort(function(a,b){return b[0].length-a[0].length});
function esc(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}
var PHRE=PH.length?new RegExp(PH.map(function(p){return esc(p[0])}).join('|'),'g'):null;
var PHMAP=Object.create(null);PH.forEach(function(p){PHMAP[p[0]]=p[1]});
function norm(s){return s.replace(/\s+/g,' ').trim()}
// جمل فيها اسم محل أو أرقام
var RX=[
[/^ناقص (\d+) ج للحد الأدنى$/,'$1 EGP short of the minimum'],
[/^المنتج (.+?) نفد حالياً\. شيله من السلة وكمّل\.?$/,'$1 is out of stock right now. Remove it from the cart and continue'],
[/^(.+?) \((.+?)\) نفد حالياً\. شيله من السلة عشان تكمّل\.?$/,'$1 ($2) is out of stock. Remove it from the cart to continue'],
[/^(.+?) مقفول دلوقتي وبيفتح (.+?)\. شيل منتجاته من السلة عشان تكمّل\.?$/,'$1 is closed now and opens at $2. Remove its items from the cart to continue'],
[/^الحد الأدنى في (.+?) (\S+) ج\. فاضل (\S+) ج\.?$/,'Minimum order at $1 is $2 EGP. Add $3 EGP more'],
[/^الحد الأدنى في (.+?) (\S+) ج\. زوّد في السلة\.?$/,'Minimum order at $1 is $2 EGP. Add more to your cart.'],
[/^طلبك من (\d+) محلات\. رسوم التوصيل (\S+) ج للطلب كله \(أعلى رسوم بين المحلات\)\.?$/,'Your order is from $1 shops. Delivery fee is $2 EGP for the whole order (the highest fee among the shops)'],
[/^المحل (.+?) قفل دلوقتي\. شيل منتجاته أو ارجع بعدين\.?$/,'$1 just closed. Remove its items or come back later'],
[/· من$/,' · from'],
[/^طلبك اتسجّل يا (.+?)!/,'Your order is placed, $1!'],
[/^مثال: (.+)$/,'Example: $1'],[/^(\d+) منتج$/,'$1 items'],[/^(\d+) محلات$/,'$1 shops'],[/^(\d+) محل$/,'$1 shop'],
[/^(\d+) طلب(?:ات)?$/,'$1 orders'],
[/^وفيه (\d+) نتيجة تانية.*$/,'And $1 more results. Keep typing to narrow the search'],
[/^مفيش نتيجة لـ «(.+)» — جرّب كلمة تانية$/,'No results for "$1". Try another word'],
[/^اتضاف: (.+)$/,'Added: $1'],
[/^اتضاف للمفضلة: (.+)$/,'Added to favorites: $1'],
[/^اتباع (\d+) قطعة آخر 30 يوم$/,'Sold $1 pieces in the last 30 days'],
[/^خصم (\S+)%$/,'$1% off'],
[/^حد أدنى (\S+) ج$/,'Min order $1 EGP'],[/^توصيل (\S+) ج$/,'Delivery $1 EGP'],
[/^مفتوح لحد (.+)$/,'Open until $1'],[/^مقفول دلوقتي · بيفتح (.+)$/,'Closed now · opens $1']
];
function tr(s){
  if(lang!=='en'||!s||!/[\u0600-\u06FF]/.test(s))return s;
  var lead=s.match(/^[\s\u200f\u200e]*/)[0],trail=s.match(/[\s\u200f\u200e]*$/)[0];
  var core=s.slice(lead.length,s.length-trail.length);
  if(!core)return s;
  // اتساب إيموجي وعلامات من الأطراف
  var m=core.match(/^([^\u0600-\u06FFA-Za-z0-9«]*)([\s\S]*?)([^\u0600-\u06FFA-Za-z0-9»)%]*)$/);
  var pre='',mid=core,suf='';
  if(m){pre=m[1];mid=m[2];suf=m[3]}
  if(!mid)return s;
  var out=EXACT[norm(mid)];
  if(out===undefined){
    var hit=false;
    for(var i=0;i<RX.length;i++){if(RX[i][0].test(mid)){out=mid.replace(RX[i][0],RX[i][1]);hit=true;break}}
    if(!hit){
      out=mid;
      if(PHRE)out=out.replace(PHRE,function(x){return PHMAP[x]});
    }
  }
  // عملة ووقت وعدّادات
  out=out.replace(/(\d(?:[\d.,]*\d)?)\s*ج(?![\u0600-\u06FF])/g,'$1 EGP')
         .replace(/(\d+(?::\d+)?)\s*دقيقة/g,'$1 min')
         .replace(/(\d+(?::\d+)?)\s*ص(?![\u0600-\u06FF])/g,'$1 AM')
         .replace(/(\d+(?::\d+)?)\s*[مظ](?![\u0600-\u06FF])/g,'$1 PM');
  out=out.replace(/(^|[\s·(])بكره(?![\u0600-\u06FF])/g,'$1Tomorrow').replace(/(^|[\s·(])النهارده(?![\u0600-\u06FF])/g,'$1Today')
         .replace(/(^|[\s·])توصيل(?=\s[\d])/g,'$1Delivery').replace(/(\d+) منتج(?![\u0600-\u06FF])/g,'$1 items').replace(/(\d+) أيام(?![\u0600-\u06FF])/g,'$1 days').replace(/(\d+) (?:ساعة|ساعات)(?![\u0600-\u06FF])/g,'$1 h').replace(/(\d+) (?:دقيقة|دقايق)(?![\u0600-\u06FF])/g,'$1 min').replace(/العجمي/g,'Agamy');
  if(suf==='؟')suf='?';
  suf=suf.replace(/،/g,',').replace(/؟/g,'?');
  out=out.replace(/،/g,',').replace(/؟/g,'?');
  return lead+pre+out+suf+trail;
}
window.__tr=tr;window.t=tr;
// عناصر بياناتها زي ما هي متخزنة: بتتترجم بالتطابق الكامل بس
var DATA='.name,.unit,.n,.m,.pimg,.slogo,.price,.nm,.ctab,h3,bdi,.rv,.rn,.avatar,small';
function isData(el){return el&&el.closest&&el.closest(DATA)}
function doText(n){
  var v=n.nodeValue;if(!v||!/[\u0600-\u06FF]/.test(v))return;
  var p=n.parentNode;if(!p||p.nodeName==='SCRIPT'||p.nodeName==='STYLE'||p.nodeName==='TEXTAREA')return;
  var r;
  if(isData(p)){var o=EXACT[norm(v)];if(o===undefined){if(/^\s*[\d.,]+\s*ج\s*$/.test(v))o=v.trim().replace(/\s*ج$/,' EGP');else if(/\d\s*دقيقة/.test(v))o=tr(v);else return}r=v.match(/^\s*/)[0]+o+v.match(/\s*$/)[0]}else r=tr(v);
  if(r!==v){n.__ar=n.__ar||v;n.nodeValue=r}
}
var ATTRS=['placeholder','aria-label','title'];
function doEl(el){
  if(el.nodeType!==1||el.nodeName==='SCRIPT'||el.nodeName==='STYLE')return;
  for(var i=0;i<ATTRS.length;i++){var a=ATTRS[i];if(el.hasAttribute(a)){var v=el.getAttribute(a);if(/[\u0600-\u06FF]/.test(v)){var r=tr(v);if(r!==v)el.setAttribute(a,r)}}}
}
function walk(root){
  if(lang!=='en')return;
  if(root.nodeType===3){doText(root);return}
  if(root.nodeType!==1)return;
  doEl(root);
  var w=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,null);
  var n;while((n=w.nextNode())){if(n.nodeType===3)doText(n);else doEl(n)}
}
var mo=null;
function start(){
  if(lang==='en'){
    walk(document.body);
    document.title=tr(document.title);
    mo=new MutationObserver(function(ms){
      for(var i=0;i<ms.length;i++){var m=ms[i];
        if(m.type==='childList'){for(var j=0;j<m.addedNodes.length;j++)walk(m.addedNodes[j])}
        else if(m.type==='characterData')doText(m.target);
        else if(m.type==='attributes')doEl(m.target)}
    });
    mo.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTRS});
  }
  var host=document.querySelector('.hbtns');
  var isIdx=!!host;
  if(!host){var w=document.querySelector('header .wrap');if(w){host=document.createElement('div');host.style.cssText='display:flex;gap:8px;align-items:center';var lb=w.querySelector('.hbtn');if(lb)host.appendChild(lb);w.appendChild(host)}}
  if(host&&!document.getElementById('langBtn')){
    var b=document.createElement('button');b.id='langBtn';b.type='button';b.className=isIdx?'':'hbtn';
    b.textContent=lang==='en'?'عربي':'EN';b.setAttribute('aria-label',lang==='en'?'Switch to Arabic':'Switch to English');
    b.onclick=function(){try{localStorage.setItem(KEY,lang==='en'?'ar':'en')}catch(e){}location.reload()};
    host.insertBefore(b,host.firstChild);
  }
}
// alert و confirm
var _al=window.alert,_cf=window.confirm;
window.alert=function(m){return _al.call(window,tr(String(m)))};
window.confirm=function(m){return _cf.call(window,tr(String(m)))};
// التواريخ والأرقام
['toLocaleString','toLocaleDateString','toLocaleTimeString'].forEach(function(f){
  var o=Date.prototype[f];
  Date.prototype[f]=function(l,op){if(lang==='en'&&typeof l==='string'&&l.indexOf('ar')===0)l='en-GB';return o.call(this,l,op)};
});
var _ns=Number.prototype.toLocaleString;
Number.prototype.toLocaleString=function(l,op){if(lang==='en'&&typeof l==='string'&&l.indexOf('ar')===0)l='en-US';return _ns.call(this,l,op)};
if(lang==='en'&&document.title)try{document.title=tr(document.title)}catch(e){}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
