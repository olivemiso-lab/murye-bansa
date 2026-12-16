// 무례 반사(예전 이름: 웃으며 한마디) 오프라인 캐시. 아이콘·manifest·그림(img)을 고치면 VERSION을 올리세요.
// 같은 주소(github.io)를 쓰는 다른 앱과 겹치지 않게 캐시 이름에 앱 이름을 붙여요.
// 캐시·저장 이름의 witty-hanmadi는 앱 이름을 바꾼 뒤에도 그대로 둬요(바꾸면 쓰던 기록이 안 보여요).
const VERSION = 'v5';
const CACHE = 'witty-hanmadi-' + VERSION;
const RUNTIME = 'witty-hanmadi-rt';
const SHELL = './index.html';
// 엽서 그림(img 폴더). 인터넷이 없어도 보이게 처음에 같이 받아 둬요.
const PICS = ['advice','ask','bounce','compare','couple','dismiss','done','family','flat','hero','humor','jar','kadult','kaway','kballoon','kbrag','kcool','kfeel','khelp','kid','konline','kout','kpat','kpush','kstop','ktease','ktouch','letgo','look','mine','night','others','ready','remind','tea','work'];
const CORE = [SHELL, './manifest.json', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'].concat(PICS.map(n => './img/' + n + '.webp'));
// 컴퓨터에서 고치면서 볼 때(localhost)는 늘 새 파일을 먼저 받아요.
const DEV = self.location.hostname === 'localhost';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('witty-hanmadi-') && k !== CACHE && k !== RUNTIME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// 앱 화면: 저장해 둔 것을 바로 보여 주고(인터넷이 느려도 바로 열림), 뒤에서 새 버전을 받아 둬요.
// 새 버전은 다음에 열 때 보여요.
async function appShell(e) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(SHELL);
  const fresh = fetch(SHELL, { cache: 'no-cache' }).then(res => {
    if (res.ok && !res.redirected) return cache.put(SHELL, res.clone()).then(() => res);
    return res;
  });
  if (hit && !DEV) { e.waitUntil(fresh.catch(() => {})); return hit; }
  try { const res = await fresh; if (res.ok || !hit) return res; } catch (err) { if (!hit) throw err; }
  return hit;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (req.mode === 'navigate') {
    const scope = new URL(self.registration.scope);
    const isApp = url.origin === scope.origin && (url.pathname === scope.pathname || url.pathname === scope.pathname + 'index.html');
    // 주소 뒤에 ?fbclid=… 같은 꼬리표가 붙어도 같은 앱 화면으로 봐요.
    if (isApp) { e.respondWith(appShell(e)); return; }
    e.respondWith(fetch(req).catch(() => caches.match(req).then(hit => hit || Response.error())));
    return;
  }

  // 앱 안의 파일: 저장해 둔 것 먼저
  if (url.origin === location.origin) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
    return;
  }

  // 글꼴 같은 바깥 파일: 저장해 둔 것을 쓰고, 뒤에서 새로 받아 두기
  e.respondWith(
    caches.open(RUNTIME).then(c => c.match(req).then(hit => {
      const net = fetch(req).then(res => { if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }))
  );
});
