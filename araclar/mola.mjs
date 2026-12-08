#!/usr/bin/env node
/* global process, console */
// TR: VekilEkip mola denetimi. Bağımlılık yok; Node 18 ve üstü yeter.
//
// Bu komut hiçbir süreci öldürmez. Oturumlar kendi işini durdurur; komut yalnız denetler ve durumu bir JSON
// dosyasına yazar.
//
//   node araclar/mola.mjs [mola]     Durmak güvenli mi? Güvenliyse kayıt "molada" olur, çıkış 0.
//                                    Değilse neyin durması gerektiğini satır satır yazar, çıkış 1.
//   node araclar/mola.mjs denetle    Aynı denetim, ama kayda dokunmaz. Doğrulamak isteyen oturum (ör. vekil) bunu
//                                    kullanır; "mola" ve "bitti" kaydı değiştirir, onları yalnız lider çalıştırır.
//   node araclar/mola.mjs bitti      Kayıt "çalışıyor" olur. Kopyalar molaya girerken kaydedilen commit'te mi,
//                                    bakar. Fark varsa yazar, çıkış 1. Rafta (git stash) iş varsa uyarır.
//
// Seçenekler: --kok <yol> (denetlenecek depo; varsayılan bulunulan klasörün deposu),
//             --ayar <yol> (ayar dosyası; varsayılan ana kopyadaki .vekilekip.json).
// Çıkış kodları: 0 güvenli, 1 güvenli değil, 2 kullanım ya da ayar hatası.
//
// Denetlenenler:
//   - her çalışma kopyası (git worktree list) temiz mi; dalı ve commit'i,
//   - uzak depoya gönderilmemiş commit (uyarı; yerel commit kayıp değildir, mola engellenmez).
//     Projenin bilerek uzak deposu yoksa ayarda "uzak": false yazılır; uyarı yerine tek satır bilgi çıkar,
//   - ayarda tanımlı süreçler çalışıyor mu (engel),
//   - kopyaların içinde çalışan ama tanınmayan süreçler (bilgi),
//   - yayın kilidi var mı (engel: yayın yarıda kesilmez),
//   - devir notu (varsayılan docs/DURUM.md) yakın zamanda commit edildi mi (uyarı; ayarla engel yapılabilir),
//   - rafa kaldırılmış iş (git stash) var mı (uyarı: mola onu görmez; iletisi "yarım" ile başlayan kayıt
//     bekleyen yarım iş diye, dal adıyla yazılır).
//
// Platform: macOS ve Linux'ta denendi. Windows'ta süreç denetimi PowerShell ile yapılır (çalışma klasörü
// okunamaz; süreç, komut satırında kopyanın yolu geçiyorsa o kopyaya sayılır). Windows yolu DENENMEDİ; WSL önerilir.
//
// EN: VekilEkip (ProxyTeam) break check. No dependencies; Node 18 or later is enough.
//
// This command never kills a process. Sessions stop their own work; the command only checks and writes the state
// to a JSON file.
//
//   node araclar/mola.mjs [mola]     Is it safe to stop? If so the record becomes "molada" (on break), exit 0.
//                                    If not, it lists line by line what has to stop, exit 1.
//   node araclar/mola.mjs denetle    The same check, but it does not touch the record. A session that only wants to
//                                    verify (e.g. the proxy) uses this; "mola" and "bitti" change the record and are
//                                    run by the lead only.
//   node araclar/mola.mjs bitti      The record becomes "çalışıyor" (working). Checks whether the working copies are
//                                    at the commit recorded when the break started. Prints any difference, exit 1.
//                                    Warns if there is stashed work (git stash).
//
// Options: --kok <path> (repository to check; default is the repository of the current folder),
//          --ayar <path> (config file; default is .vekilekip.json in the main working copy).
// Exit codes: 0 safe, 1 not safe, 2 usage or config error.
//
// What is checked:
//   - that every working copy (git worktree list) is clean, plus its branch and commit,
//   - commits not pushed to the remote (warning; a local commit is not lost, the break is not blocked).
//     If the project deliberately has no remote, set "uzak": false in the config; one info line replaces the warning,
//   - processes listed in the config that are still running (blocker),
//   - unrecognized processes running inside the working copies (info),
//   - a deploy lock (blocker: a deploy is never cut off halfway),
//   - a handoff note (default docs/DURUM.md) that was not committed recently (warning; the config can make it a blocker),
//   - stashed work (git stash) (warning: the break check cannot see it; an entry whose message starts with
//     "yarım" is listed as pending half-done work, with its branch name).
//
// Platform: tried on macOS and Linux. On Windows the process check uses PowerShell (the working directory cannot be
// read; a process is attributed to a working copy if that copy's path appears in its command line). The Windows path
// is NOT TESTED; WSL is recommended.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const AYAR_DOSYASI = ".vekilekip.json";

export const VARSAYILAN_AYAR = Object.freeze({
  uzak: "origin",
  kayit: "yerel/mola.json",
  kilit: "yerel/yayin.kilit",
  bilgiKapilari: [],
  surecler: [
    { ad: "tarayıcı testi", kalip: "playwright|cypress|chrome-headless-shell", kapsam: "kopya" },
    { ad: "test izleyici", kalip: "(^|[\\s/])(vitest|jest)(\\s|$|\\.)", kapsam: "kopya" },
    { ad: "geliştirme sunucusu", kalip: "(^|[\\s/])(vite|webpack-dev-server|nodemon)(\\s|$|/|\\.)|next dev|tsx watch", kapsam: "kopya" },
    { ad: "Blender", kalip: "Blender\\.app|(^|/)blender(\\s|$)", kapsam: "her-yer" },
  ],
  yoksay: [
    "(^|/)claude(\\s|$)",
    "@anthropic-ai/claude-code",
    "^-?(ba|z|fi)?sh(\\s|$)",
    "(^|/)(ba|z|fi)?sh(\\s|$)",
    "(^|/)git(\\s|$)",
    "mola\\.mjs",
    "(^|/)(login|tmux|screen|caffeinate|less|man|vim?|nvim|nano)(\\s|$)",
  ],
  bilinmeyenleriYaz: true,
  // Devir notu: bu dosya son "dakika" içinde commit edilmediyse uyarı (engel: true ise mola engellenir).
  // EN: Handoff note: warn if this file was not committed within the last "dakika" minutes (engel: true blocks the break).
  devirNotu: { dosya: "docs/DURUM.md", dakika: 30, engel: false },
  // Canlıya çıkış yetkisi (araclar/canli.mjs okur): "sahip" = proje sahibinin onayı gerekir, "vekil" = vekil karar verir.
  // mesajlaOnay: true ise proje sahibi bir oturuma "canlı onay <commit>" yazarak da onay verebilir (kanca-onay.mjs kuruluysa).
  // EN: Production deploy authority (read by araclar/canli.mjs): "sahip" = the owner's approval is required, "vekil" = the proxy decides.
  // mesajlaOnay: if true, the owner can also approve by typing "canlı onay <commit>" into a session (when kanca-onay.mjs is installed).
  canli: { yetki: "sahip", onay: "yerel/canli-onay.json", gecerlilikSaat: 24, dal: "main", mesajlaOnay: false },
});

const AYAR_ANAHTARLARI = new Set([...Object.keys(VARSAYILAN_AYAR), "_aciklama"]);

/**
 * Ayar dosyasının içeriğini varsayılanla birleştirir ve kalıpları derler.
 * Verilen alan varsayılanın yerine geçer (listeler birleşmez). Hata varsa fırlatır.
 *
 * EN: Merges the config file's content with the defaults and compiles the patterns.
 * A given field replaces the default (lists are not merged). Throws on error.
 */
export function ayariHazirla(ham = {}) {
  if (ham === null || typeof ham !== "object" || Array.isArray(ham)) throw new Error("ayar bir JSON nesnesi olmalı");
  const bilinmeyen = Object.keys(ham).filter((a) => !AYAR_ANAHTARLARI.has(a));
  if (bilinmeyen.length) throw new Error(`bilinmeyen ayar: ${bilinmeyen.join(", ")}`);
  const a = { ...VARSAYILAN_AYAR, ...ham };
  if (a.uzak !== false && (typeof a.uzak !== "string" || !a.uzak)) throw new Error("uzak: dolu bir metin ya da false (bilerek uzak depo yok) olmalı");
  for (const alan of ["kayit", "kilit"]) {
    if (typeof a[alan] !== "string" || !a[alan] || path.isAbsolute(a[alan]) || a[alan].split(/[\\/]/).includes("..")) {
      throw new Error(`${alan}: depo içinde göreli bir yol olmalı`);
    }
  }
  if (!Array.isArray(a.bilgiKapilari) || !a.bilgiKapilari.every((k) => Number.isInteger(k) && k > 0 && k < 65536)) {
    throw new Error("bilgiKapilari: kapı numaraları listesi olmalı");
  }
  if (!Array.isArray(a.surecler)) throw new Error("surecler: liste olmalı");
  const surecler = a.surecler.map((s, i) => {
    if (!s || typeof s.ad !== "string" || typeof s.kalip !== "string") throw new Error(`surecler[${i}]: ad ve kalip gerekli`);
    const kapsam = s.kapsam ?? "kopya";
    if (kapsam !== "kopya" && kapsam !== "her-yer") throw new Error(`surecler[${i}].kapsam: "kopya" ya da "her-yer"`);
    return { ad: s.ad, kalip: derle(s.kalip, `surecler[${i}].kalip`), kapsam };
  });
  if (!Array.isArray(a.yoksay)) throw new Error("yoksay: liste olmalı");
  const yoksay = a.yoksay.map((k, i) => derle(k, `yoksay[${i}]`));
  const goreli = (y) => typeof y === "string" && y && !path.isAbsolute(y) && !y.split(/[\\/]/).includes("..");
  const dn = { ...VARSAYILAN_AYAR.devirNotu, ...(a.devirNotu ?? {}) };
  if (!goreli(dn.dosya) || !(Number(dn.dakika) > 0)) throw new Error("devirNotu: dosya depo içinde göreli yol, dakika pozitif sayı olmalı");
  const cn = { ...VARSAYILAN_AYAR.canli, ...(a.canli ?? {}) };
  if (cn.yetki !== "sahip" && cn.yetki !== "vekil") throw new Error('canli.yetki: "sahip" ya da "vekil"');
  if (!goreli(cn.onay) || !(Number(cn.gecerlilikSaat) > 0) || typeof cn.dal !== "string" || !cn.dal) {
    throw new Error("canli: onay depo içinde göreli yol, gecerlilikSaat pozitif sayı, dal dolu metin olmalı");
  }
  return {
    uzak: a.uzak, kayit: a.kayit, kilit: a.kilit, bilgiKapilari: a.bilgiKapilari, surecler, yoksay,
    bilinmeyenleriYaz: a.bilinmeyenleriYaz !== false,
    devirNotu: { dosya: dn.dosya, dakika: Number(dn.dakika), engel: dn.engel === true },
    canli: { yetki: cn.yetki, onay: cn.onay, gecerlilikSaat: Number(cn.gecerlilikSaat), dal: cn.dal, mesajlaOnay: cn.mesajlaOnay === true },
  };
}

function derle(kalip, yer) {
  try {
    return new RegExp(kalip);
  } catch (e) {
    throw new Error(`${yer}: geçersiz düzenli ifade (${e.message})`);
  }
}

/** Komut satırı argümanlarını çözer. / EN: Parses the command line arguments. */
export function argumanlariCoz(argv) {
  const secenek = { komut: "mola", kok: null, ayar: null };
  const kalan = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--kok" || a === "--ayar") {
      const deger = argv[++i];
      if (!deger) throw new Error(`${a} bir yol ister`);
      secenek[a.slice(2)] = deger;
    } else if (a === "-h" || a === "--yardim") secenek.komut = "yardim";
    else if (a.startsWith("-")) throw new Error(`bilinmeyen seçenek: ${a}`);
    else kalan.push(a);
  }
  if (secenek.komut === "yardim") return secenek;
  if (kalan[0] === "mola") kalan.shift();
  if (kalan.length === 0) secenek.komut = "mola";
  else if (kalan.length === 1 && (kalan[0] === "bitti" || kalan[0] === "denetle")) secenek.komut = kalan[0];
  else throw new Error(`bilinmeyen komut: ${kalan.join(" ")}`);
  return secenek;
}

/** `git worktree list --porcelain` çıktısını kopyalara ayırır. / EN: Splits `git worktree list --porcelain` output into working copies. */
export function kopyalariAyristir(metin) {
  const kopyalar = [];
  for (const blok of metin.split(/\n\s*\n/)) {
    const k = {};
    for (const satir of blok.split("\n")) {
      const [anahtar, ...kalan] = satir.split(" ");
      const deger = kalan.join(" ");
      if (anahtar === "worktree") k.yol = deger;
      else if (anahtar === "HEAD") k.commit = deger;
      else if (anahtar === "branch") k.dal = deger.replace(/^refs\/heads\//, "");
      else if (anahtar === "detached") k.dal = null;
      else if (anahtar === "bare") k.ciplak = true;
      else if (anahtar === "prunable") k.kayip = true;
    }
    if (k.yol) kopyalar.push({ dal: null, kayip: false, ...k });
  }
  return kopyalar;
}

/**
 * Bir yolun hangi kopyanın içinde olduğunu verir (en uzun eşleşme; ad öneki karışmaz).
 * EN: Returns the working copy that contains a path (longest match, so a shared name prefix cannot cause a false hit).
 */
export function kopyasi(yol, kopyalar) {
  if (!yol) return null;
  let bulunan = null;
  for (const k of kopyalar) {
    if ((yol === k.yol || yol.startsWith(k.yol + "/")) && (!bulunan || k.yol.length > bulunan.yol.length)) bulunan = k;
  }
  return bulunan;
}

/**
 * Komut satırından sürecin tanımını bulur: { ad, kapsam }, yoksayılacaksa "yoksay", tanınmıyorsa null.
 * EN: Looks up a process by its command line: { ad, kapsam }, "yoksay" if it should be ignored, null if unknown.
 */
export function surecTanimi(komut, ayar) {
  if (ayar.yoksay.some((k) => k.test(komut))) return "yoksay";
  return ayar.surecler.find((s) => s.kalip.test(komut)) ?? null;
}

/**
 * Süreçleri sınıflandırır.
 * surecler: [{ pid, pgid, komut, cwd }]; bilgiGruplari: bilgi kapılarını dinleyen süreçlerin grup kimlikleri;
 * haric: denetimin kendisi ve ataları.
 * "her-yer" kapsamlı süreç hangi klasörde olursa olsun engeldir; öbürleri yalnız bir kopyanın içindeyse sayılır.
 * Kopyanın içinde çalışan, tanınmayan süreç bilgi olarak yazılır.
 *
 * EN: Classifies processes.
 * surecler: [{ pid, pgid, komut, cwd }]; bilgiGruplari: group ids of the processes listening on the info ports;
 * haric: the check itself and its ancestors.
 * A process with scope "her-yer" (anywhere) is a blocker whatever folder it runs in; the others count only when they
 * are inside a working copy. An unrecognized process running inside a working copy is reported as info.
 */
export function surecleriSiniflandir(surecler, kopyalar, ayar, bilgiGruplari = new Set(), haric = new Set()) {
  const engeller = [];
  const bilgiler = [];
  const bilinmeyenler = [];
  for (const s of surecler) {
    if (haric.has(s.pid)) continue;
    const duzKomut = s.komut.replace(/\\/g, "/"); // Windows yolları da "/" kalıplarıyla eşleşsin / EN: so Windows paths match the "/" patterns too
    const tanim = surecTanimi(duzKomut, ayar);
    if (tanim === "yoksay") continue;
    const k = kopyasi(s.cwd, kopyalar) ?? kopyalar.find((x) => duzKomut.includes(x.yol + "/")) ?? null;
    if (!tanim) {
      if (k && ayar.bilinmeyenleriYaz) bilinmeyenler.push({ pid: s.pid, komut: kisalt(s.komut), kopya: k.yol });
      continue;
    }
    if (!k && tanim.kapsam !== "her-yer") continue;
    const kayit = { pid: s.pid, tur: tanim.ad, kopya: k?.yol ?? s.cwd ?? "?" };
    if (bilgiGruplari.has(s.pgid) && tanim.kapsam !== "her-yer") bilgiler.push(kayit);
    else engeller.push(kayit);
  }
  return { engeller, bilgiler, bilinmeyenler };
}

function kisalt(metin, en = 80) {
  return metin.length > en ? metin.slice(0, en - 1) + "…" : metin;
}

/**
 * Yayın kilidini değerlendirir. icerik: kilit dosyasının metni ya da null; yasiyor(pid) → boolean.
 * Kilit biçimi: "pid=<sayı> surum=<metin> ..." (yayın betiği yazar, bitince siler).
 *
 * EN: Evaluates the deploy lock. icerik: the lock file's text or null; yasiyor(pid) → boolean.
 * Lock format: "pid=<number> surum=<text> ..." (the deploy script writes it and deletes it when done).
 */
export function kilitDurumu(icerik, yasiyor) {
  if (icerik == null) return null;
  const pid = Number(/pid=(\d+)/.exec(icerik)?.[1]);
  const surum = /surum=(\S+)/.exec(icerik)?.[1] ?? "?";
  if (pid && yasiyor(pid)) return `yayın sürüyor (sürüm ${surum}, PID ${pid}): yarıda kesilmez, bitmesini bekle`;
  return `yayın kilidi kalmış (sürüm ${surum}, süreç yok): yayın yarıda kalmış olabilir; ortamı denetle, sonra kilidi sil`;
}

/**
 * Süreçleri tür ve kopyaya göre toplar: "vite çalışıyor (kopya)" → [pid, ...].
 * EN: Groups processes by kind and working copy: "vite çalışıyor (kopya)" → [pid, ...].
 */
export function grupla(surecler) {
  const gruplar = new Map();
  for (const s of surecler) {
    const anahtar = `${s.tur} çalışıyor (${s.kopya})`;
    gruplar.set(anahtar, [...(gruplar.get(anahtar) ?? []), s.pid]);
  }
  return gruplar;
}

/**
 * "git stash list" çıktısını çözer: [{ ad, dal, ileti, yarim }]. İletisi "yarım" ile başlayan kayıt,
 * commit kancasından geçmediği için rafa alınmış yarım iştir.
 * EN: Parses "git stash list" output: [{ ad, dal, ileti, yarim }]. An entry whose message starts with "yarım"
 * (half-done) is unfinished work that was stashed because it could not pass the commit hook.
 */
export function rafCoz(cikti) {
  const raflar = [];
  for (const satir of cikti.split("\n")) {
    const m = /^(stash@\{\d+\}): (WIP on|On) ([^:]+): (.*)$/.exec(satir.trim());
    if (!m) continue;
    const ileti = m[4];
    raflar.push({ ad: m[1], dal: m[3], ileti, yarim: m[2] === "On" && ileti.toLocaleLowerCase("tr").startsWith("yarım") });
  }
  return raflar;
}

/** Raf kayıtları için uyarı satırları; yarım işler önde. / EN: Warning lines for stash entries; half-done work first. */
export function rafSatirlari(raflar) {
  const satir = (r) =>
    r.yarim
      ? `${r.ad} (${r.dal}): bekleyen yarım iş; dalın sahibi dönünce kendi kopyasında geri alır (git stash pop ${r.ad})`
      : `${r.ad} (${r.dal}): rafta iş (git stash); mola bunu görmez. Kalıcı olsun istiyorsan "yarım" diye commit et`;
  return [...raflar.filter((r) => r.yarim), ...raflar.filter((r) => !r.yarim)].map(satir);
}

/** Bütün bulgulardan kararı çıkarır. / EN: Turns all the findings into a verdict. */
export function karar({ kopyalar, kirliler, gonderilmemis, uzakYok = [], surecler, kilitler, devirNotu = null, raflar = [] }, uzak = "origin") {
  const engel = [];
  const uyari = [];
  const bilgi = [];
  for (const k of kirliler) engel.push(`${k.yol}: commit edilmemiş değişiklik (${k.sayi} dosya); "yarım" diye commit et. Commit kancası geçirmiyorsa kancayı atlama (--no-verify yok): "yarım" iletili stash al, yamasını yerel/mola-guvence/ altına yaz`);
  for (const [anahtar, pidler] of grupla(surecler.engeller)) engel.push(`${anahtar}: PID ${pidler.join(", ")}; durdur`);
  for (const k of kilitler) engel.push(`${k.yol}: ${k.ileti}`);
  if (devirNotu) (devirNotu.engel ? engel : uyari).push(devirNotu.ileti);
  uyari.push(...rafSatirlari(raflar));
  for (const g of gonderilmemis) uyari.push(`${g.yol}: ${uzak} deposuna gönderilmemiş ${g.sayi} commit (git push ${uzak} ${g.dal ?? "<dal>"})`);
  if (uzak === false) bilgi.push("uzak depo denetimi kapalı (ayar: uzak false); commit'ler yalnız bu makinede duruyor");
  for (const y of uzakYok) uyari.push(`${y}: "${uzak}" adlı uzak depo yok ya da hiç alınmamış; gönderim denetlenemedi`);
  for (const [anahtar, pidler] of grupla(surecler.bilgiler)) bilgi.push(`${anahtar}: PID ${pidler.join(", ")}; bilgi kapısını dinliyor, durmayı engellemez`);
  for (const b of surecler.bilinmeyenler ?? []) bilgi.push(`tanınmayan süreç (${b.kopya}): PID ${b.pid} ${b.komut}`);
  return { guvenli: engel.length === 0, engel, uyari, bilgi, kopyalar: kopyalar.map(({ yol, dal, commit }) => ({ yol, dal, commit })) };
}

/**
 * Devir notunun tazeliğini değerlendirir. sonCommitSn: dosyanın son commit zamanı (saniye) ya da null;
 * dosyaVar: dosya diskte var mı. Sorun yoksa null, varsa { ileti, engel } döner.
 *
 * EN: Evaluates how fresh the handoff note is. sonCommitSn: time of the file's last commit (seconds) or null;
 * dosyaVar: whether the file exists on disk. Returns null if there is no problem, otherwise { ileti, engel }.
 */
export function devirNotuDurumu(sonCommitSn, simdiSn, ayar, dosyaVar = true) {
  if (!dosyaVar && sonCommitSn == null) return null; // projede devir notu dosyası kullanılmıyor / EN: the project does not use a handoff note file
  if (sonCommitSn == null) return { ileti: `${ayar.dosya}: hiç commit edilmemiş; devir notunu yazıp commit et`, engel: ayar.engel };
  const dakika = Math.floor((simdiSn - sonCommitSn) / 60);
  if (dakika <= ayar.dakika) return null;
  const sure = dakika >= 120 ? `${Math.floor(dakika / 60)} saat` : `${dakika} dakika`;
  return { ileti: `${ayar.dosya}: son commit ${sure} önce; devir notunu güncelleyip commit et`, engel: ayar.engel };
}

/** PowerShell'in JSON süreç listesini ayrıştırır (Windows). / EN: Parses PowerShell's JSON process list (Windows). */
export function windowsSurecleriAyristir(metin) {
  let veri;
  try {
    veri = JSON.parse(metin);
  } catch {
    return [];
  }
  return (Array.isArray(veri) ? veri : [veri])
    .filter((x) => x && Number.isInteger(x.ProcessId) && typeof x.CommandLine === "string" && x.CommandLine)
    .map((x) => ({ pid: x.ProcessId, ppid: x.ParentProcessId ?? 0, pgid: x.ProcessId, komut: x.CommandLine, cwd: null }));
}

/**
 * Molaya girerken kaydedilen kopyalarla şimdikileri karşılaştırır.
 * EN: Compares the working copies recorded at the start of the break with the current ones.
 */
export function molaFarki(kayitli, simdiki) {
  const farklar = [];
  for (const k of kayitli) {
    const s = simdiki.find((x) => x.yol === k.yol);
    if (!s) farklar.push(`${k.yol}: kopya artık yok`);
    else if (s.commit !== k.commit) farklar.push(`${k.yol}: ${k.commit.slice(0, 7)} kaydedilmişti, şimdi ${s.commit.slice(0, 7)}`);
    else if (s.dal !== k.dal) farklar.push(`${k.yol}: dal ${k.dal ?? "(ayrık)"} kaydedilmişti, şimdi ${s.dal ?? "(ayrık)"}`);
  }
  for (const s of simdiki) if (!kayitli.some((k) => k.yol === s.yol)) farklar.push(`${s.yol}: molada yeni kopya`);
  return farklar;
}

// ---- dış dünya / EN: outside world ----

function cikti(komut, arg, secenek = {}) {
  try {
    return execFileSync(komut, arg, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 * 1024 * 1024, ...secenek });
  } catch (e) {
    return e.stdout ?? "";
  }
}

function yasiyor(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === "EPERM";
  }
}

function windowsSurecleri() {
  return windowsSurecleriAyristir(
    cikti("powershell", ["-NoProfile", "-Command", "Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId,CommandLine | ConvertTo-Json -Compress"]),
  );
}

function surecleriOku() {
  if (process.platform === "win32") return windowsSurecleri();
  const uid = typeof process.getuid === "function" ? process.getuid() : null;
  const surecler = [];
  for (const satir of cikti("ps", ["-axo", "pid=,pgid=,uid=,command="]).split("\n")) {
    const m = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(.*)$/.exec(satir);
    if (!m) continue;
    if (uid !== null && Number(m[3]) !== uid) continue; // yalnız kendi süreçlerimiz / EN: only our own processes
    surecler.push({ pid: Number(m[1]), pgid: Number(m[2]), komut: m[4], cwd: null });
  }
  if (!surecler.length) return surecler;
  if (fs.existsSync("/proc/self/cwd")) {
    for (const s of surecler) {
      try {
        s.cwd = fs.readlinkSync(`/proc/${s.pid}/cwd`);
      } catch {
        /* erişilemedi / EN: not accessible */
      }
    }
    return surecler;
  }
  // macOS ve öbürleri: çalışma klasörleri tek lsof çağrısıyla.
  // EN: macOS and others: working directories with a single lsof call.
  const cwd = new Map();
  let pid = 0;
  for (const satir of cikti("lsof", ["-a", "-d", "cwd", "-Fpn", "-p", surecler.map((s) => s.pid).join(",")]).split("\n")) {
    if (satir.startsWith("p")) pid = Number(satir.slice(1));
    else if (satir.startsWith("n")) cwd.set(pid, satir.slice(1));
  }
  for (const s of surecler) s.cwd = cwd.get(s.pid) ?? null;
  return surecler;
}

function bilgiGruplariniOku(surecler, kapilar) {
  const gruplar = new Set();
  if (process.platform === "win32") return gruplar; // Windows'ta kapı dinleyicisi denetlenmez / EN: port listeners are not checked on Windows
  for (const kapi of kapilar) {
    for (const p of cikti("lsof", ["-nP", `-iTCP:${kapi}`, "-sTCP:LISTEN", "-t"]).split("\n").filter(Boolean)) {
      const s = surecler.find((x) => x.pid === Number(p));
      if (s) gruplar.add(s.pgid);
    }
  }
  return gruplar;
}

/**
 * Denetimin kendisi, ataları ve aynı süreç grubundakiler (ör. aynı boru hattındaki `head`).
 * EN: The check itself, its ancestors and members of the same process group (e.g. `head` in the same pipeline).
 */
function haricSurecler() {
  const ebeveyn = new Map();
  const grup = new Map();
  if (process.platform === "win32") {
    for (const s of windowsSurecleri()) ebeveyn.set(s.pid, s.ppid);
    const haric = new Set();
    for (let p = process.pid; p > 0 && !haric.has(p); p = ebeveyn.get(p) ?? 0) haric.add(p);
    return haric;
  }
  for (const satir of cikti("ps", ["-axo", "pid=,ppid=,pgid="]).split("\n")) {
    const m = /^\s*(\d+)\s+(\d+)\s+(\d+)/.exec(satir);
    if (m) {
      ebeveyn.set(Number(m[1]), Number(m[2]));
      grup.set(Number(m[1]), Number(m[3]));
    }
  }
  const haric = new Set();
  for (let p = process.pid; p > 1 && !haric.has(p); p = ebeveyn.get(p) ?? 0) haric.add(p);
  const kendiGrubu = grup.get(process.pid);
  if (kendiGrubu) for (const [pid, g] of grup) if (g === kendiGrubu) haric.add(pid);
  return haric;
}

function gercekYol(yol) {
  try {
    return fs.realpathSync(yol);
  } catch {
    return yol;
  }
}

function topla(kok, ayar) {
  const kopyalar = kopyalariAyristir(cikti("git", ["worktree", "list", "--porcelain"], { cwd: kok }))
    .filter((k) => !k.kayip && !k.ciplak && fs.existsSync(k.yol))
    .map((k) => ({ ...k, yol: gercekYol(k.yol) }));
  const kirliler = [];
  const gonderilmemis = [];
  const uzakYok = [];
  const kilitler = [];
  const gorulenKilitler = new Set(); // yerel/ başka kopyaya bağ olabilir; aynı kilit bir kez yazılır / EN: yerel/ may be a link to another copy; the same lock is reported once
  const uzakVar = ayar.uzak !== false && cikti("git", ["for-each-ref", "--count=1", `refs/remotes/${ayar.uzak}/`], { cwd: kok }).trim() !== "";
  if (ayar.uzak !== false && !uzakVar && kopyalar.length) uzakYok.push(kopyalar[0].yol);
  for (const k of kopyalar) {
    const degisen = cikti("git", ["status", "--porcelain"], { cwd: k.yol }).split("\n").filter(Boolean).length;
    if (degisen) kirliler.push({ yol: k.yol, sayi: degisen });
    if (uzakVar) {
      const sayi = Number(cikti("git", ["rev-list", "--count", "HEAD", "--not", `--remotes=${ayar.uzak}`], { cwd: k.yol }).trim() || 0);
      if (sayi) gonderilmemis.push({ yol: k.yol, dal: k.dal, sayi });
    }
    const kilitYolu = path.join(k.yol, ayar.kilit);
    if (!fs.existsSync(kilitYolu)) continue;
    const gercek = gercekYol(kilitYolu);
    if (gorulenKilitler.has(gercek)) continue;
    gorulenKilitler.add(gercek);
    const ileti = kilitDurumu(fs.readFileSync(kilitYolu, "utf8"), yasiyor);
    if (ileti) kilitler.push({ yol: k.yol, ileti });
  }
  const surecler = surecleriOku();
  const siniflanan = surecleriSiniflandir(surecler, kopyalar, ayar, bilgiGruplariniOku(surecler, ayar.bilgiKapilari), haricSurecler());
  // Devir notu: bütün dallarda dosyaya dokunan son commit.
  // EN: Handoff note: the last commit touching the file, across all branches.
  const sonNot = Number(cikti("git", ["log", "-1", "--all", "--format=%ct", "--", ayar.devirNotu.dosya], { cwd: kok }).trim()) || null;
  const anaYol = kopyalar[0]?.yol ?? kok;
  const devirNotu = devirNotuDurumu(sonNot, Math.floor(Date.now() / 1000), ayar.devirNotu, fs.existsSync(path.join(anaYol, ayar.devirNotu.dosya)));
  const raflar = rafCoz(cikti("git", ["stash", "list"], { cwd: kok }));
  return { kopyalar, kirliler, gonderilmemis, uzakYok, surecler: siniflanan, kilitler, devirNotu, raflar };
}

function yaz(yol, veri) {
  fs.mkdirSync(path.dirname(yol), { recursive: true });
  fs.writeFileSync(yol, JSON.stringify(veri, null, 2) + "\n");
}

const YARDIM = `Kullanım: node mola.mjs [mola|denetle|bitti] [--kok <yol>] [--ayar <yol>]
  mola    durmak güvenli mi? (çıkış 0 güvenli, 1 değil)
  denetle aynı denetim, kayda dokunmadan
  bitti   moladan dön; kopyalar kaydedilen commit'te mi?
Ayar: ana kopyadaki ${AYAR_DOSYASI} (yoksa varsayılanlar).`;

function ana() {
  let secenek;
  try {
    secenek = argumanlariCoz(process.argv.slice(2));
  } catch (e) {
    console.error(`Hata: ${e.message}\n${YARDIM}`);
    process.exit(2);
  }
  if (secenek.komut === "yardim") {
    console.log(YARDIM);
    return;
  }
  const baslangic = path.resolve(secenek.kok ?? process.cwd());
  const kok = cikti("git", ["rev-parse", "--show-toplevel"], { cwd: baslangic }).trim();
  if (!kok) {
    console.error(`Hata: ${baslangic} bir git deposu değil.`);
    process.exit(2);
  }
  // Kayıt ve ayar ana kopyada durur (worktree listesinin ilki), komut hangi kopyadan çalışırsa çalışsın.
  // EN: The record and the config live in the main working copy (first in the worktree list), whichever copy the command runs from.
  const anaKopya = kopyalariAyristir(cikti("git", ["worktree", "list", "--porcelain"], { cwd: kok }))[0]?.yol ?? kok;
  const ayarYolu = secenek.ayar ? path.resolve(secenek.ayar) : path.join(anaKopya, AYAR_DOSYASI);
  let ayar;
  const notlar = [];
  try {
    if (fs.existsSync(ayarYolu)) ayar = ayariHazirla(JSON.parse(fs.readFileSync(ayarYolu, "utf8")));
    else {
      if (secenek.ayar) throw new Error(`ayar dosyası yok: ${ayarYolu}`);
      ayar = ayariHazirla({});
      notlar.push(`ayar dosyası yok (${AYAR_DOSYASI}); varsayılanlar kullanıldı`);
    }
  } catch (e) {
    console.error(`Hata: ayar okunamadı: ${e.message}`);
    process.exit(2);
  }
  const kayitYolu = path.join(anaKopya, ayar.kayit);
  const bulgular = topla(kok, ayar);
  const zaman = new Date().toISOString();
  for (const n of notlar) console.log("BİLGİ  " + n);

  if (secenek.komut === "bitti") {
    let onceki = null;
    try {
      onceki = JSON.parse(fs.readFileSync(kayitYolu, "utf8"));
    } catch {
      /* kayıt yok / EN: no record */
    }
    const farklar =
      onceki?.durum === "molada" && Array.isArray(onceki.kopyalar)
        ? molaFarki(onceki.kopyalar, bulgular.kopyalar)
        : [`kayıtlı bir mola yok (${ayar.kayit}); önce "mola" güvenli dönmeliydi`];
    // Rafa kaldırılmış iş moladan dönerken unutulmasın. / EN: So stashed work is not forgotten when the break ends.
    for (const s of rafSatirlari(bulgular.raflar)) console.log("UYARI  " + s);
    yaz(kayitYolu, { durum: "çalışıyor", zaman, molaBaslangici: onceki?.durum === "molada" ? onceki.zaman : null, kopyalar: bulgular.kopyalar.map(({ yol, dal, commit }) => ({ yol, dal, commit })), farklar });
    if (farklar.length) {
      console.log("Mola bitti, ama kopyalar molaya girerken kaydedilen yerde değil:");
      for (const f of farklar) console.log("  - " + f);
      process.exit(1);
    }
    console.log(`Mola bitti: ${bulgular.kopyalar.length} kopya kaydedilen commit'te. Devir notundan devam.`);
    return;
  }

  const k = karar(bulgular, ayar.uzak);
  for (const b of k.bilgi) console.log("BİLGİ  " + b);
  for (const u of k.uyari) console.log("UYARI  " + u);
  // "denetle" kayda dokunmaz: doğrulama koşusu liderin kaydının üstüne yazmasın.
  // EN: "denetle" leaves the record alone, so a verification run cannot overwrite the lead's record.
  const kaydet = secenek.komut !== "denetle";
  if (!k.guvenli) {
    if (kaydet) yaz(kayitYolu, { durum: "mola-bekliyor", zaman, engel: k.engel, uyari: k.uyari, bilgi: k.bilgi, kopyalar: k.kopyalar });
    console.log("Mola için durması gerekenler:");
    for (const e of k.engel) console.log("  - " + e);
    process.exit(1);
  }
  if (kaydet) yaz(kayitYolu, { durum: "molada", zaman, uyari: k.uyari, bilgi: k.bilgi, kopyalar: k.kopyalar });
  console.log(`Güvende: ${k.kopyalar.length} kopya temiz, çalışan iş yok. ${kaydet ? `Kayıt: ${ayar.kayit}` : "Kayda dokunulmadı (denetle)."}`);
  for (const x of k.kopyalar) console.log(`  ${x.dal ?? "(ayrık)"} ${x.commit.slice(0, 7)}  ${x.yol}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) ana();
