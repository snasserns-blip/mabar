// وضع "قريباً": يخفي الموقع عن العامة مؤقتاً.
// لإعادة فتح الموقع: غيّر MAINTENANCE إلى false ثم ادفع commit فيه [auto-publish].
// التحديث اليومي لا يلمس مجلد functions/ فلن يلغي هذا الإعداد.
const MAINTENANCE = true;

// صاحبة المتجر تقدر تشوف الموقع كاملاً: افتحي https://mabarstore.pages.dev/?preview=<الكلمة>
// (يُحفظ في المتصفح 30 يوم). نخزن بصمة الكلمة فقط وليس الكلمة نفسها.
const PREVIEW_HASH = 'b46d4af702f38bb3501006a1562d223e28d1edf9f5dadc9a529810359dd38f6f';
const COOKIE = 'mabar_preview';

// ملفات تبقى متاحة دائماً (تحقق Google Search Console، الأيقونات، robots).
const ALLOW = [
  /^\/googled1442107a03737e2(\.html)?$/,
  /^\/robots\.txt$/,
  /^\/favicon/,
  /^\/apple-touch-icon\.png$/,
];

async function sha256(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

export async function onRequest({ request, next }) {
  if (!MAINTENANCE) return next();
  const url = new URL(request.url);
  if (ALLOW.some((r) => r.test(url.pathname))) return next();

  const cookies = request.headers.get('Cookie') || '';
  if (cookies.includes(`${COOKIE}=${PREVIEW_HASH}`)) return next();

  const key = url.searchParams.get('preview');
  if (key && (await sha256(key)) === PREVIEW_HASH) {
    url.searchParams.delete('preview');
    return new Response(null, {
      status: 302,
      headers: {
        Location: url.pathname + url.search + url.hash,
        'Set-Cookie': `${COOKIE}=${PREVIEW_HASH}; Path=/; Max-Age=2592000; Secure; HttpOnly; SameSite=Lax`,
        'Cache-Control': 'no-store',
      },
    });
  }

  // 503 + Retry-After يقول لـ Google إن الإغلاق مؤقت فيحتفظ بالصفحات المفهرسة.
  return new Response(PAGE, {
    status: 503,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Retry-After': '86400',
      'Cache-Control': 'no-store',
    },
  });
}

const PAGE = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>معبر | قريباً</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>
  html,body{height:100%;margin:0}
  body{display:flex;align-items:center;justify-content:center;background:#f5ede1;color:#3b2a1e;
    font-family:"Tajawal","Segoe UI",Tahoma,Arial,sans-serif;text-align:center;padding:24px;box-sizing:border-box}
  img{width:120px;height:120px;border-radius:24px}
  h1{font-size:30px;margin:18px 0 6px}
  .en{letter-spacing:4px;color:#8a6a45;font-size:14px;margin-bottom:18px}
  p{font-size:17px;line-height:1.8;max-width:420px;margin:0 auto}
</style>
</head>
<body>
<main>
  <img src="/favicon.svg" alt="معبر">
  <h1>معبر</h1>
  <div class="en">MABAR · COMING SOON</div>
  <p>نجهّز لكم تجربة تسوّق أجمل.<br>نفتح أبوابنا قريباً بإذن الله.</p>
</main>
</body>
</html>`;
