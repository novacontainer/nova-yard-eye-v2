/* ใช้ร่วมกันระหว่างหน้าและตัวส่งเบื้องหลัง · ฐานในเครื่องชื่อ ye_bgtest แยกจากแอปจริง */
var API = 'https://script.google.com/macros/s/AKfycbwEroBi0p3vnCZdr8kDeWd25GtsPRE0r4UeW4TsL97LxmN8sr6LQDe9fQjpgG9sKw5fHQ/exec';
var N = 24, PAD_KB = 80, GAP_MS = 4000;
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function body(kb) { return JSON.stringify({ fn: 'ping', args: ['x'.repeat(kb * 1024)] }); }
function db() {
  return new Promise(function (res, rej) {
    var r = indexedDB.open('ye_bgtest', 1);
    r.onupgradeneeded = function () { var d = r.result; d.createObjectStore('runs', { keyPath: 'id' }); d.createObjectStore('items', { keyPath: 'k' }); d.createObjectStore('log', { autoIncrement: true }); };
    r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
  });
}
async function tx(store, mode, f) {
  var d = await db();
  try { return await new Promise(function (res, rej) { var t = d.transaction(store, mode), q = f(t.objectStore(store)); t.oncomplete = function () { res(q && q.result); }; t.onerror = t.onabort = function () { rej(t.error); }; }); }
  finally { d.close(); }
}
function dbPut(s, v) { return tx(s, 'readwrite', function (o) { return o.put(v); }); }
function dbGet(s, k) { return tx(s, 'readonly', function (o) { return o.get(k); }); }
function dbAll(s) { return tx(s, 'readonly', function (o) { return o.getAll(); }); }
function log(id, e, m) { return dbPut('log', { id: id, e: e, m: m || '', at: Date.now() }); }
async function itemsOf(id) { return (await dbAll('items')).filter(function (x) { return x.id === id; }).sort(function (a, b) { return a.i - b.i; }); }
