/* หน้าทดลอง #905 รอบ 2 ขั้น 0 — ส่งข้อมูลปลอมไปคำสั่ง ping เท่านั้น · ขอบเขตเฉพาะ /bgtest/ · ไม่แตะคิวของแอปจริง */
importScripts('common.js');
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener('sync', function (e) {
  if (e.tag.indexOf('bg_') !== 0) return;
  e.waitUntil(runSync(e.tag.slice(3), !!e.lastChance));
});

async function runSync(id, last) {
  var run = await dbGet('runs', id); if (!run) return;
  await log(id, 'sync-start', last ? 'รอบสุดท้าย' : '');
  var todo = (await itemsOf(id)).filter(function (x) { return !x.at; }), bad = '';
  async function lane() {
    while (todo.length && !bad) {
      var it = todo.shift();
      try {
        var t0 = Date.now(), r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body(PAD_KB) }), j = await r.json();
        if (!j || !j.ok) throw new Error('คำตอบไม่ถูกต้อง');
        it.at = Date.now(); it.ms = it.at - t0; it.via = 'sync'; await dbPut('items', it);
        await sleep(GAP_MS);   // ping ตอบเร็วกว่าส่งรูปจริง → หน่วงให้ใช้เวลาใกล้ของจริง
      } catch (x) { bad = String(x && x.message || x).slice(0, 80); }
    }
  }
  await Promise.all([lane(), lane()]);
  var left = (await itemsOf(id)).filter(function (x) { return !x.at; }).length;
  await log(id, left ? 'sync-fail' : 'sync-done', left ? 'เหลือ ' + left + ' · ' + bad : '');
  if (left) throw new Error('left ' + left);   // ให้ Chrome นัดลองใหม่เอง
}

['backgroundfetchsuccess', 'backgroundfetchfail', 'backgroundfetchabort'].forEach(function (n) {
  self.addEventListener(n, function (e) {
    e.waitUntil((async function () {
      var id = e.registration.id.replace(/^bf_/, ''), now = Date.now(), ok = 0;
      var its = await itemsOf(id), rs = await e.registration.matchAll();
      for (var i = 0; i < rs.length; i++) {
        try {
          var r = await rs[i].responseReady, j = await r.json(), k = +new URL(rs[i].request.url).searchParams.get('i');
          if (j && j.ok) { var it = its.filter(function (x) { return x.i === k; })[0]; if (it && !it.at) { it.at = now; it.via = 'bgfetch'; await dbPut('items', it); ok++; } }
        } catch (x) { }
      }
      await log(id, n.replace('backgroundfetch', 'bf-'), ok + '/' + rs.length + (e.registration.failureReason ? ' · ' + e.registration.failureReason : ''));
    })());
  });
});
