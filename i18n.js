/* Three languages for the Production Register.

   English is the source: the keys are the exact English strings that appear on
   the page, and anything without a translation stays English, so a missing
   entry never breaks a screen. The Arabic and Turkish wordings follow the ones
   already used on the Production Cutting dashboard, so the two sites read the
   same.

   Markup is translated in place: any text node whose trimmed text is a key is
   replaced, and so are placeholder, title, aria-label and alt. Put
   data-i18n-skip on an element to leave everything inside it alone.
*/
(function () {
  'use strict';

  var D = {
    ar: {
      /* sign in and sign up */
      'Sign in': 'تسجيل الدخول',
      'Create an account': 'إنشاء حساب',
      'Sign out': 'تسجيل الخروج',
      'Your code': 'الكود',
      'Password': 'كلمة المرور',
      'Confirm password': 'تأكيد كلمة المرور',
      'Your name': 'الاسم',
      'Keep me signed in': 'خلّيني مسجل دخول',
      'New here? Create an account': 'أول مرة؟ اعمل حساب',
      'Already have an account? Sign in': 'عندك حساب؟ سجّل دخول',
      'Enter your code and password to open your entries.': 'اكتب الكود وكلمة المرور عشان تفتح قيودك.',
      'Pick a code and a password. No email needed.': 'اختار كود وكلمة مرور. مش محتاج إيميل.',
      'Production Register': 'سجل الإنتاج',
      'Sorting Department': 'قسم الفرز',
      'Design': 'التصميم',
      'Corners': 'الأركان',
      'Dark': 'غامق',
      'Light': 'فاتح',
      'Dark grey': 'رمادي غامق',
      'Glass': 'زجاجي',
      '3D depth': 'عمق ثلاثي',
      'Flat': 'مسطح',
      'Neon HUD': 'نيون',
      'Soft': 'ناعم',
      'Square': 'مربع',
      'Round': 'دائري',
      "The cutting dashboard's colours and shapes. Saved to your account, so it follows you to any device.": 'ألوان وأشكال داشبورد القص. محفوظة على حسابك، فبتفضل معاك على أي جهاز.',
      'Saved to your account.': 'اتحفظ على حسابك.',
      'That laying number is already recorded for this model. Pick another.': 'رقم الفرش ده متسجل قبل كده على الموديل ده. اختار رقم تاني.',
      'Owner': 'المالك',
      'Role': 'الدور',
      'Role saved': 'تم حفظ الدور',
      'Only the owner changes roles.': 'المالك بس هو اللي يغيّر الأدوار.',
      'The owner changes their own password.': 'صاحب الحساب الأساسي يغيّر كلمة مروره بنفسه.',
      'The owner role is not given out.': 'دور المالك مش بيتوزّع.',
      'You cannot change your own role.': 'مش تقدر تغيّر دورك.',
      'Your profile': 'ملفك',
      'Add a photo': 'أضف صورة',
      'Change photo': 'غيّر الصورة',
      'Remove photo': 'امسح الصورة',
      'Photo saved': 'تم حفظ الصورة',
      'Photo removed': 'تم مسح الصورة',
      'Pick a picture first.': 'اختار صورة الأول.',
      'Square crop, taken from the middle of the picture.': 'القص مربع من نص الصورة.',
      'Change password': 'تغيير كلمة المرور',
      'Current password': 'كلمة المرور الحالية',
      'New password': 'كلمة المرور الجديدة',
      'Repeat the new password': 'أعد كلمة المرور الجديدة',
      'Save password': 'احفظ كلمة المرور',
      'Password saved': 'تم حفظ كلمة المرور',
      'Enter your current password.': 'اكتب كلمة المرور الحالية.',
      'The admin set a new password for you. Set your own below.': 'الأدمن عمل لك كلمة مرور جديدة. اختار واحدة من عندك تحت.',
      'Reset password': 'تصفير كلمة المرور',
      'Password reset': 'تم تصفير كلمة المرور',
      'A new password for': 'كلمة مرور جديدة لـ',
      'Leave it empty to generate one': 'سيبه فاضي ونحن نولّد واحدة',
      'Sign in with this, then set your own:': 'ادخل بها وبعدين اختار واحدة من عندك:',
      'Copy': 'انسخ',
      'Copied': 'تم النسخ',
      'Done': 'تم',
      'Close': 'إغلاق',
      'You': 'أنت',
      'Only the admin can do that.': 'ده للأدمن بس.',
      'That is not your current password.': 'دي مش كلمة المرور الحالية.',
      'That account is gone.': 'الحساب ده مش موجود.',
      'Data entry': 'إدخال البيانات',
      'Access granted': 'تم الدخول',
      '3 to 7 digits': 'من 3 لـ 7 أرقام',
      'Language': 'اللغة',

      /* shell */
      'Data': 'البيانات',
      'My entries': 'قيودي',
      'New entry': 'قيد جديد',
      'Admin': 'الإدارة',
      'All entries': 'كل القيود',
      'People': 'المستخدمون',
      'Account': 'الحساب',
      'Today': 'اليوم',
      'Search': 'بحث',
      'Nothing here yet': 'لسه مفيش حاجة هنا',
      'Your entries will appear here as you add them.': 'قيودك هتظهر هنا أول ما تضيفها.',
      'You are signed in.': 'إنت مسجل دخول.',
      'Your account': 'حسابك',
      'Customer': 'العميل',
      'Layings': 'الفرش',
      'Add laying': 'أضف فرشة',
      'Laying': 'فرشة',
      'Home': 'الرئيسية',
      'Orders': 'الأوردرات',
      'Add order': 'إضافة أوردر',
      'General supervisor': 'مدير عام',
      'Search by PO number or model name': 'ابحث برقم الـPO أو اسم الموديل',
      'All': 'الكل',
      'New': 'جديد',
      'Fully cut': 'تم القص بالكامل',
      'Partial': 'قص جزئي',
      'Export to Excel': 'تصدير Excel',
      'Order Qty + 5%': 'الكمية المطلوبة + 5%',
      'Cutting Qty': 'الكمية المقصوصة',
      'Models': 'الموديلات',
      'Entered sorting': 'دخل الفرز',
      'Left sorting': 'خرج من الفرز',
      'Gone out': 'خرج',
      'Remaining in sorting': 'باقي في الفرز',
      'Cut Qty': 'الكمية المقصوصة',
      'Orders': 'الأوردرات',
      'Print receipt': 'طباعة إيصال الإنتاج',
      'Production receipt': 'إيصال الإنتاج',
      'Print': 'طباعة',
      'Close': 'إغلاق',
      'From': 'من',
      'To': 'إلى',
      'No orders match.': 'مفيش أوردرات مطابقة.',
      'Latest orders': 'آخر الأوردرات',
      'Save order': 'حفظ الأوردر',
      'Status': 'الحالة',
      'Filters': 'الفلاتر',
      'Showing': 'ظاهر',
      'of': 'من',
      'Sign in to see the orders.': 'سجّل دخول عشان تشوف الأوردرات.',
      'Other': 'أخرى',
      'Short': 'شورت',
      'Sweatshirt': 'سويت شيرت',
      'Hoodie': 'هودي',
      'T-shirt': 'تي شيرت',
      'Pants': 'بنطلون',
      'Adults': 'مقاسات الشباب والكبار',
      'Kids': 'المقاسات الصغيرة والأطفال',
      'Tap a size to add it': 'اضغط على المقاس عشان تضيفه',
      'Add a custom size': 'إضافة مقاس مخصص',
      'Custom size': 'مقاس مخصص',
      'Size name': 'اسم المقاس',
      'Chosen sizes': 'المقاسات المختارة',
      'More details': 'تفاصيل إضافية',
      'Required': 'مطلوب',
      'Fill the required fields first.': 'كمّل الحقول المطلوبة الأول.',
      'Model': 'الموديل',
      'Colour': 'اللون',
      'PO Number': 'رقم الـPO',
      'Laying No': 'رقم الفرشة',
      'BATCH': 'الدفعة',
      'Order Qty + 5%': 'كمية الأوردر + 5%',
      'Cut Qty': 'كمية القص',
      'Sorting In Date': 'تاريخ دخول الفرز',
      'Sorting Out Date': 'تاريخ خروج الفرز',
      'Type': 'النوع',
      'Ribana': 'ريبانا',
      'Suprem': 'سوبريم',
      'Quantity': 'الكمية',
      'Add size': 'أضف مقاس',
      'Save entry': 'حفظ القيد',
      'Saved': 'اتحفظ',
      'Size': 'المقاس',
      'Pick a model': 'اختار موديل',
      'Pick a colour': 'اختار لون',
      'Pick a type': 'اختار نوع',
      'Sizes and quantity': 'المقاسات والكمية',
      'Entry': 'قيد',
      'Remove': 'شيل',
      'Model and PO': 'الموديل والـPO',
      'Dates and type': 'التواريخ والنوع',
      'Fabric': 'القماش',

      /* words the entry tables use */
      'Loading': 'جاري التحميل',
      'Person': 'الشخص',
      'Code': 'الكود',
      'Name': 'الاسم',
      'Role': 'الصلاحية',
      'Entries': 'القيود',
      'Qty': 'الكمية',
      'Last entry': 'آخر قيد',
      'Destination': 'الوجهة',
      'Model': 'الموديل',
      'Colour': 'اللون',
      'Date': 'التاريخ',
      'Sizes': 'المقاسات',
      'Laying': 'الفرشة',
      'Pieces': 'القطع',
      'Save': 'حفظ',
      'Delete': 'حذف',
      'Total': 'الإجمالي',

      /* errors */
      'Enter your code.': 'اكتب الكود.',
      'Enter your password.': 'اكتب كلمة المرور.',
      'Codes are 3 to 7 digits.': 'الكود من 3 لـ 7 أرقام.',
      'That code is already taken.': 'الكود ده متسجل قبل كده.',
      'Wrong code or password.': 'الكود أو كلمة المرور غلط.',
      'Passwords do not match.': 'كلمتين المرور مش زي بعض.',
      'Password must be at least 6 characters.': 'كلمة المرور 6 حروف على الأقل.',
      'Enter your name.': 'اكتب اسمك.',
      'Your session ended. Sign in again.': 'الجلسة خلصت. سجّل دخول تاني.',
      'Could not reach the server. Try again.': 'مش قادر أوصل للسيرفر. جرّب تاني.',
      'Something went wrong. Try again.': 'حصل خطأ. جرّب تاني.',
      'This code is already taken.': 'الكود ده متسجل قبل كده.'
    },

    tr: {
      /* sign in and sign up */
      'Sign in': 'Giriş yap',
      'Create an account': 'Hesap oluştur',
      'Sign out': 'Çıkış yap',
      'Your code': 'Kodunuz',
      'Password': 'Şifre',
      'Confirm password': 'Şifreyi doğrula',
      'Your name': 'Adınız',
      'Keep me signed in': 'Oturumumu açık tut',
      'New here? Create an account': 'Yeni misiniz? Hesap oluşturun',
      'Already have an account? Sign in': 'Hesabınız var mı? Giriş yapın',
      'Enter your code and password to open your entries.': 'Kayıtlarınızı açmak için kodunuzu ve şifrenizi girin.',
      'Pick a code and a password. No email needed.': 'Bir kod ve şifre seçin. E-posta gerekmez.',
      'Production Register': 'Üretim Kaydı',
      'Sorting Department': 'Ayıklama Bölümü',
      'Design': 'Tasarım',
      'Corners': 'Köşeler',
      'Dark': 'Koyu',
      'Light': 'Açık',
      'Dark grey': 'Koyu gri',
      'Glass': 'Cam',
      '3D depth': '3B derinlik',
      'Flat': 'Düz',
      'Neon HUD': 'Neon',
      'Soft': 'Yumuşak',
      'Square': 'Kare',
      'Round': 'Yuvarlak',
      "The cutting dashboard's colours and shapes. Saved to your account, so it follows you to any device.": 'Kesim panelinin renkleri ve şekilleri. Hesabına kaydedilir, her cihazda seninle gelir.',
      'Saved to your account.': 'Hesabına kaydedildi.',
      'That laying number is already recorded for this model. Pick another.': 'Bu serim numarası bu model için zaten kayıtlı. Başka bir numara seçin.',
      'Owner': 'Sahip',
      'Role': 'Rol',
      'Role saved': 'Rol kaydedildi',
      'Only the owner changes roles.': 'Rolleri yalnızca sahip değiştirir.',
      'The owner changes their own password.': 'Sahip şifresini kendisi değiştirir.',
      'The owner role is not given out.': 'Sahip rolü dağıtılmaz.',
      'You cannot change your own role.': 'Kendi rolünüzü değiştiremezsiniz.',
      'Your profile': 'Profiliniz',
      'Add a photo': 'Fotoğraf ekle',
      'Change photo': 'Fotoğrafı değiştir',
      'Remove photo': 'Fotoğrafı kaldır',
      'Photo saved': 'Fotoğraf kaydedildi',
      'Photo removed': 'Fotoğraf kaldırıldı',
      'Pick a picture first.': 'Önce bir fotoğraf seçin.',
      'Square crop, taken from the middle of the picture.': 'Fotoğrafın ortasından kare kırpılır.',
      'Change password': 'Şifre değiştir',
      'Current password': 'Mevcut şifre',
      'New password': 'Yeni şifre',
      'Repeat the new password': 'Yeni şifreyi tekrarla',
      'Save password': 'Şifreyi kaydet',
      'Password saved': 'Şifre kaydedildi',
      'Enter your current password.': 'Mevcut şifrenizi girin.',
      'The admin set a new password for you. Set your own below.': 'Yönetici size yeni bir şifre verdi. Aşağıdan kendinizinkini belirleyin.',
      'Reset password': 'Şifreyi sıfırla',
      'Password reset': 'Şifre sıfırlandı',
      'A new password for': 'Yeni şifre:',
      'Leave it empty to generate one': 'Boş bırakırsanız biz üretelim',
      'Sign in with this, then set your own:': 'Bununla giriş yapın, sonra kendinizinkini belirleyin:',
      'Copy': 'Kopyala',
      'Copied': 'Kopyalandı',
      'Done': 'Tamam',
      'Close': 'Kapat',
      'You': 'Siz',
      'Only the admin can do that.': 'Bunu yalnızca yönetici yapabilir.',
      'That is not your current password.': 'Bu mevcut şifreniz değil.',
      'That account is gone.': 'Bu hesap artık yok.',
      'Data entry': 'Veri girişi',
      'Access granted': 'Giriş onaylandı',
      '3 to 7 digits': '3 ile 7 rakam',
      'Language': 'Dil',

      /* shell */
      'Data': 'Veriler',
      'My entries': 'Kayıtlarım',
      'New entry': 'Yeni kayıt',
      'Admin': 'Yönetim',
      'All entries': 'Tüm kayıtlar',
      'People': 'Kullanıcılar',
      'Account': 'Hesap',
      'Today': 'Bugün',
      'Search': 'Ara',
      'Nothing here yet': 'Burada henüz bir şey yok',
      'Your entries will appear here as you add them.': 'Kayıtlarınız ekledikçe burada görünecek.',
      'You are signed in.': 'Giriş yaptınız.',
      'Your account': 'Hesabınız',
      'Customer': 'Müşteri',
      'Layings': 'Serimler',
      'Add laying': 'Serim ekle',
      'Laying': 'Serim',
      'Home': 'Ana sayfa',
      'Orders': 'Siparişler',
      'Add order': 'Sipariş ekle',
      'General supervisor': 'Genel yönetici',
      'Search by PO number or model name': 'PO numarası veya model adıyla ara',
      'All': 'Tümü',
      'New': 'Yeni',
      'Fully cut': 'Tamamen kesildi',
      'Partial': 'Kısmi',
      'Export to Excel': 'Excel\'e aktar',
      'Production Register': 'Üretim Kaydı',
      'Order Qty + 5%': 'Sipariş adedi + %5',
      'Cutting Qty': 'Kesilen adet',
      'Models': 'Modeller',
      'Entered sorting': 'Ayıklamaya giriş',
      'Left sorting': 'Ayıklamadan çıkış',
      'Gone out': 'Çıkan',
      'Remaining in sorting': 'Ayıklamada kalan',
      'Cut Qty': 'Kesilen adet',
      'Orders': 'Siparişler',
      'Print receipt': 'Üretim fişini yazdır',
      'Production receipt': 'Üretim fişi',
      'Print': 'Yazdır',
      'Close': 'Kapat',
      'From': 'Başlangıç',
      'To': 'Bitiş',
      'No orders match.': 'Eşleşen sipariş yok.',
      'Latest orders': 'Son siparişler',
      'Save order': 'Siparişi kaydet',
      'Status': 'Durum',
      'Filters': 'Filtreler',
      'Showing': 'Gösterilen',
      'of': '/',
      'Sign in to see the orders.': 'Siparişleri görmek için giriş yapın.',
      'Other': 'Diğer',
      'Short': 'Şort',
      'Sweatshirt': 'Sweatshirt',
      'Hoodie': 'Kapüşonlu',
      'T-shirt': 'Tişört',
      'Pants': 'Pantolon',
      'Adults': 'Yetişkin bedenleri',
      'Kids': 'Çocuk bedenleri',
      'Tap a size to add it': 'Eklemek için bir bedene dokunun',
      'Add a custom size': 'Özel beden ekle',
      'Custom size': 'Özel beden',
      'Size name': 'Beden adı',
      'Chosen sizes': 'Seçilen bedenler',
      'More details': 'Ek ayrıntılar',
      'Required': 'Zorunlu',
      'Fill the required fields first.': 'Önce zorunlu alanları doldurun.',
      'Model': 'Model',
      'Colour': 'Renk',
      'PO Number': 'PO numarası',
      'Laying No': 'Serim no',
      'BATCH': 'Parti',
      'Order Qty + 5%': 'Sipariş adedi + %5',
      'Cut Qty': 'Kesilen adet',
      'Sorting In Date': 'Ayıklama giriş tarihi',
      'Sorting Out Date': 'Ayıklama çıkış tarihi',
      'Type': 'Tür',
      'Ribana': 'Ribana',
      'Suprem': 'Suprem',
      'Quantity': 'Miktar',
      'Add size': 'Beden ekle',
      'Save entry': 'Kaydı kaydet',
      'Saved': 'Kaydedildi',
      'Size': 'Beden',
      'Pick a model': 'Model seçin',
      'Pick a colour': 'Renk seçin',
      'Pick a type': 'Tür seçin',
      'Sizes and quantity': 'Bedenler ve miktar',
      'Entry': 'Kayıt',
      'Remove': 'Kaldır',
      'Model and PO': 'Model ve PO',
      'Dates and type': 'Tarihler ve tür',
      'Fabric': 'Kumaş',

      /* words the entry tables use */
      'Loading': 'Yükleniyor',
      'Person': 'Kişi',
      'Code': 'Kod',
      'Name': 'Ad',
      'Role': 'Rol',
      'Entries': 'Kayıtlar',
      'Qty': 'Adet',
      'Last entry': 'Son kayıt',
      'Destination': 'Varış noktası',
      'Model': 'Model',
      'Colour': 'Renk',
      'Date': 'Tarih',
      'Sizes': 'Bedenler',
      'Laying': 'Serim',
      'Pieces': 'Parça',
      'Save': 'Kaydet',
      'Delete': 'Sil',
      'Total': 'Toplam',

      /* errors */
      'Enter your code.': 'Kodunuzu girin.',
      'Enter your password.': 'Şifrenizi girin.',
      'Codes are 3 to 7 digits.': 'Kod 3 ile 7 rakam arasında olmalı.',
      'That code is already taken.': 'Bu kod zaten kullanılıyor.',
      'Wrong code or password.': 'Kod veya şifre hatalı.',
      'Passwords do not match.': 'Şifreler eşleşmiyor.',
      'Password must be at least 6 characters.': 'Şifre en az 6 karakter olmalı.',
      'Enter your name.': 'Adınızı girin.',
      'Your session ended. Sign in again.': 'Oturumunuz kapandı. Tekrar giriş yapın.',
      'Could not reach the server. Try again.': 'Sunucuya ulaşılamadı. Tekrar deneyin.',
      'Something went wrong. Try again.': 'Bir şeyler ters gitti. Tekrar deneyin.',
      'This code is already taken.': 'Bu kod zaten kullanılıyor.'
    }
  };

  var LANG_KEY = 'pr-lang';
  var lang = 'ar';

  function t(s) {
    var d = D[lang];
    if (!d || s == null) return s;
    var k = String(s);
    return Object.prototype.hasOwnProperty.call(d, k) ? d[k] : s;
  }

  function translateText(n) {
    var raw = n.nodeValue;
    if (!raw) return;
    var host = n.parentElement;
    if (host && host.closest && host.closest('[data-i18n-skip]')) return;
    if (n.__en === undefined) n.__en = raw;
    var en = n.__en, enCore = en.trim();
    if (!enCore || !/[A-Za-z]/.test(enCore)) return;
    var rep = t(enCore);
    n.nodeValue = rep === enCore ? en : en.replace(enCore, rep);
  }

  var ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];

  function translateAttrs(el) {
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i];
      var v = el.getAttribute && el.getAttribute(a);
      if (!v) continue;
      var key = '__en_' + a;
      if (el[key] === undefined) el[key] = v;
      var base = el[key];
      if (!base || !/[A-Za-z]/.test(base)) continue;
      var rep = t(base.trim());
      el.setAttribute(a, rep === base.trim() ? base : rep);
    }
  }

  function walk(root, fn) {
    if (!root) return;
    if (root.nodeType === 3) return fn(root);
    if (root.nodeType !== 1 && root.nodeType !== 9) return;
    if (root.tagName && /^(SCRIPT|STYLE|TEXTAREA)$/.test(root.tagName)) return;
    if (root.nodeType === 1) translateAttrs(root);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null);
    var node = w.currentNode;
    while (node) {
      if (node.nodeType === 3) fn(node);
      else if (node.nodeType === 1) {
        if (node.tagName && /^(SCRIPT|STYLE|TEXTAREA)$/.test(node.tagName)) {
          node = w.nextSibling();
          continue;
        }
        translateAttrs(node);
      }
      node = w.nextNode();
    }
  }

  function apply(root) {
    walk(root || document.body, translateText);
    if (root && root.nodeType === 1 && root !== document.body) {
      /* an element inserted on its own: its own attributes are not on the walk */
      translateAttrs(root);
    }
  }

  function setLang(l) {
    lang = l === 'ar' || l === 'tr' ? l : 'en';
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
    var html = document.documentElement;
    html.lang = lang;
    html.dir = lang === 'ar' ? 'rtl' : 'ltr';
    apply(document.body);
    document.dispatchEvent(new CustomEvent('langchange', { detail: lang }));
  }

  function restore() {
    var saved = 'ar';
    try { saved = localStorage.getItem(LANG_KEY) || 'ar'; } catch (e) {}
    setLang(saved);
  }

  window.I18N = { t: t, apply: apply, setLang: setLang, restore: restore, get lang() { return lang; } };
})();
