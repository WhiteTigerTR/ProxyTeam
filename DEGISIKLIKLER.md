# Değişiklikler

[English](CHANGELOG.en.md) · Türkçe

Kitte neyin değiştiğini ve kiti daha önce kurmuş bir projede ne yapmanız gerektiğini yazar. En yeni giriş en üsttedir.
`kur.sh` yeniden çalıştırılabilir: var olan dosyaya dokunmaz, değişen her dosyanın yenisini `.yeni` olarak bırakır.

Güncellerken araçları ve rol metinlerini aynı gün değiştirin; araya iş koyarsanız oturumlar yeni araçla ama eski yazılı kuralla çalışır.

## 08.12.2026

| Değişiklik | Kurulu projede ne yapmalı |
|---|---|
| `mola.mjs denetle`: aynı denetim, kayda dokunmadan. Vekil doğrulamak için bunu kullanır; önceden vekilin doğrulama koşusu liderin kaydının üstüne yazıyordu. | Yeni `mola.mjs` dosyasını alın; `CLAUDE.md` bölümünü ve `docs/ekip/ilk-mesajlar.md` dosyasını birlikte güncelleyin. |
| `.vekilekip.json` içinde `"uzak": false`: bilerek uzak deposu olmayan projede her molada çıkan uyarı tek satır bilgiye döner. | Uzak deponuz bilerek yoksa ayara yazın. |
| Vekil yetkisine iki madde: vekil işin kapsamını kendi büyütmez; yayın ve sunucuya yazma işlerinde koşullu izin olsa da önce haber verir (karar proje sahibindeyse "tamam" bekler; yetki devredilmişse ya da yedek ve geri almayla kalıcı izin varsa beklemez). Silme her durumda sorulur. | Aynı iki dosyayla gelir. |
| Görev dosyasının ölçüm bölümünde hata aşamalarına "canlı öncesi" eklendi: birleştirmeden sonra, canlıdan önce (dev ortamı, uçtan uca test) yakalanan gerçek hata. İki projede de dört aşamaya girmeyen hatalar çıktı. Aşamanın adı aynı gün "kabul"den "canlı öncesi"ne çevrildi: "kabul" bir projede birleştirmeden önceki yakalama için kullanılıyordu ve kitte de inceleme kabulü anlamında geçiyor. | Yeni görev dosyalarında beş aşamayı kullanın. Projenizde aynı sözcük başka anlamda kullanıldıysa eski kayıtlara dokunmayın, ayrı sayın. |
| Kılavuzun "kullanımdan çıkan dersler" bölümüne dört ders eklendi (kapsam, bağımsız göze tur sınırı, koşullu izin, güncellemenin yarıda kalmaması). Bunlar kural değil; on kural değişmedi. | Bir şey gerekmez. |

## 27.11.2026

| Değişiklik | Kurulu projede ne yapmalı |
|---|---|
| Kurulum belgelerine "kiti indir" adımı eklendi; örneklerdeki yol `~/ProxyTeam` oldu. | Bir şey gerekmez. |
| Ölçüm günlüğü: her giriş hangi araç sürümüyle ölçüldüğünü yazar; sayılar olduğu gibi yayımlanır. | Kendi ölçümünüzü yayımlıyorsanız girişe kitin commit kimliğini yazın. |
| Bu dosya ve iki dildeki belgelerin eşliğini denetleyen test eklendi. | Bir şey gerekmez. |
| Karşılama sayfasına "içinde ne var" tablosu eklendi; kılavuzun özet listesine ölçüm maddesi girdi; raporun "iki dakikada okunması" hedef olarak yazıldı. | Bir şey gerekmez. |
| Karşılama sayfasındaki mola satırı düzeltildi: betik "yarım iş kalmadığını" değil, kaydedilmemiş iş ve çalışan süreç kalmadığını doğrular. Örnek klasörüne etiketli mesaj ve durum tablosu örneği eklendi (`ornek/mesajlar.md`). | Bir şey gerekmez. |
| Durum tablosuna "Tahmin kimin" sütunu ve "Lider görüşü" satırı eklendi: lider geliştiricinin tahminini değiştirmez, kendi görüşünü ayrı yazar. | `CLAUDE.md` içindeki "Ekip ve hat" bölümünü ve `docs/ekip/ilk-mesajlar.md` dosyasını birlikte güncelleyin. |
| `mola.mjs bitti`, rafta (`git stash`) iş varsa uyarır. Raf kayıtları dal adıyla yazılır; iletisi "yarım" ile başlayan kayıt bekleyen yarım iş sayılır. | Yeni `mola.mjs` dosyasını alın. |
| Tanıtım videoları yenilendi: akış videosunda mesaj etiketleri ve düzeltilmiş mola cümlesi; tanıtım videosunda "on kural, dört güvence". | Bir şey gerekmez. |
| Mola: commit kancası yarım işi geçirmiyorsa kanca atlanmaz; iş "yarım" iletisiyle rafa alınır, yaması `yerel/mola-guvence/` altına yazılır. | `CLAUDE.md` bölümünü ve `docs/ekip/ilk-mesajlar.md` dosyasını birlikte güncelleyin. |

## 26.11.2026

| Değişiklik | Kurulu projede ne yapmalı |
|---|---|
| `araclar/olcum.py`: oturum çalışırken gelen mesajlar sayılıyor; iznini proje sahibinin verdiği araç çağrılarının süresi çalışma sayılmıyor (`izin_bekleme_dakika`); kesinti satırı mesaj sayılmıyor; adı `_` ile başlayan dosyalar görev ve karar sayılmıyor; etiket mesajın başında da tanınıyor, yalnız büyük harfle. | Yeni `olcum.py` dosyasını alın. **Eski araçla alınmış sayılar yenisiyle karşılaştırılamaz**; gerekiyorsa eski dönemi yeni araçla yeniden ölçün. |
| Mola sırası değişti: önce denetim ve çıktısı vekile, sonra engeller ve devir notu, sonra yeniden denetim; vekil kaydı kendisi doğrular. | `CLAUDE.md` içindeki "Ekip ve hat" bölümünü ve `docs/ekip/ilk-mesajlar.md` dosyasını **birlikte** güncelleyin; yalnız biri güncellenirse oturumlar çelişen talimat alır. |
| Rapor etiketleri (`RAPOR`, `SORU`, `BİLGİ`, `DÜZELTME`) ve karar kalıpları rol metinlerine girdi. | Aynı iki dosyayla gelir. Etiket kullanılmayan projede ölçümün etiket sayıları 0 çıkar. |
| Yeni kurallar: yeni kişisel veri toplayan değişiklik proje sahibine gider; vekil ve lider aynı hesaptaysa lider büyük alt ajan dalgasından önce vekile sorar. Durum tablosu için hazır metin. | Aynı iki dosyayla gelir. |
| Commit konusu kuralı şablona yazıldı ("Birleştirme…", "canlıya yükseltme"). | İsteğe bağlı. Kullanılmazsa ölçümde bu iki sayı 0 çıkar. |
| `kur.sh`, `.gitignore` dosyasına `__pycache__/` satırını da yazar. | `.gitignore` dosyanıza `__pycache__/` ekleyin; yoksa ölçüm testinden sonra mola engellenir. |
| Rol kancası onay cümlesini içeren kabuk komutunu durdurur; sır kancasının komut listesi genişledi; yayın kilidi tek adımda alınır. | Bu örnek dosyaları kopyaladıysanız yeniden kopyalayın. Kopyalamadıysanız etkisi yok. |
| Belgeler ve kod açıklamaları iki dilli oldu. `README.md` karşılama sayfası; kılavuz `KILAVUZ.md` ve `GUIDE.en.md`. | Bir şey gerekmez. |

## 25.11.2026

İlk yayın. Asıl kite göre eklenenler: canlıya çıkış kapısı (`araclar/canli.mjs`), ölçüm aracı, devir notu denetimi, tek yazar kuralı, rol ve onay kancası örnekleri.

| Değişiklik | Kurulu projede ne yapmalı |
|---|---|
| `.vekilekip.json` dosyasına yeni alanlar geldi (`devirNotu`, `canli`). | **Önce `araclar/mola.mjs` dosyasını güncelleyin, sonra ayar dosyasını.** Eski `mola.mjs` bilinmeyen alanı reddeder ve mola denetimi çalışmaz. |
| Canlıya çıkış ayrı bir ayar oldu (`canli.yetki`, varsayılan `sahip`). | Vekilin canlıya çıktığı projede `canli.yetki: "vekil"` seçin; yoksa yayın akışı onay bekler. |
| `docs/DURUM.md` dosyasını yalnız lider yazar; geliştiricinin devir notu görev dosyasında, vekilinki `yerel/vekil/rapor.md` dosyasında. | `CLAUDE.md` bölümünü ve `docs/ekip/ilk-mesajlar.md` dosyasını birlikte güncelleyin; lidere bir kez söyleyin. |
