# Ölçüm günlüğü

[English](MEASUREMENT-LOG.en.md) · Türkçe

Bu yöntemin tek oturumla çalışan bir insana göre neye mal olduğu ve ne kazandırdığı henüz bilinmiyor.
Bu sayfa o sorunun yanıtını biriktirir. **İlk ölçüm girişi 4 Aralık 2026 Cuma günü, sonraki üç giriş izleyen üç cuma (11, 18 ve 25 Aralık 2026) yayımlanır.**
Ölçüm bu dört girişle, yaklaşık bir ayda tamamlanır; son girişte sonuç özetlenir.

## Nasıl ölçülüyor

- Her görev dosyasının sonundaki "Ölçüm" bölümü: süre, tur sayısı, yakalanan hata ve aşaması, proje sahibine giden kararlar.
- `araclar/olcum.py`: oturum kayıtlarından rol başına token, mesaj, alt ajan çağrısı ve tahmini etkin süre; git geçmişinden commit sayıları.
- Projeler kod adıyla anılır. Mesaj metni, ad ya da dosya içeriği buraya girmez.
- Tahmin olan her sayı "tahmin" diye işaretlenir. Ölçülemeyen şey "ölçülmedi" diye yazılır; boş bırakılmaz, uydurulmaz.
- Sayılar zayıf ya da karışık çıksa da olduğu gibi yayımlanır. Yayımlanan giriş sonradan değiştirilmez; hata bulunursa sonraki girişte düzeltme olarak yazılır.
- Her giriş hangi araç sürümüyle ölçüldüğünü yazar (kitin commit kimliği). Araç değiştiyse o giriş önceki girişlerle karşılaştırılamaz; bu da girişte söylenir.

## Giriş şablonu

```
### GG.AA.YYYY · dönem: GG.AA – GG.AA (N iş günü)

Araç sürümü: kitin commit kimliği (`git -C ~/ProxyTeam rev-parse --short HEAD`)

| Ölçü | Proje A | Proje B | Not |
|---|---|---|---|
| Kapanan görev | | | görev dosyalarından |
| İlk turda kabul edilen görev | | | tur sayısı 1 olanlar |
| Yakalanan hata: plan / inceleme / bağımsız göz / canlı öncesi / canlı | | | aşamaya göre; "canlı öncesi" 08.12.2026'da eklendi (birleştirmeden sonra: dev ortamı ve uçtan uca test) |
| Proje sahibine giden karar | | | |
| Token: çıktı / önbellek yazma / önbellek okuma | | | olcum.py, üç rol toplamı |
| Proje sahibinin etkin süresi (tahmin) | | | olcum.py; yalnız mesaj yazılan süre |
| Tek oturumla karşılaştırma | | | yapıldıysa: hangi iş, hangi sonuç |

Gözlem (ölçüm değil): ...
Bu dönemde ölçümde değişen tanım ya da düzeltilen hata: ...
```

## Girişler

### 25.11.2026 · başlangıç

Sayı yok; bu giriş başlangıç çizgisidir.

- Yöntem iki projede, tek kişi tarafından, birkaç gündür kullanılıyor. Kurulurken ölçmek akılda yoktu.
- Kayıtlardan geriye dönük ölçme denendi. Zamana dayalı ölçüler tanımlara çok bağlı çıktı: alt ajan kayıtlarının sayılıp sayılmaması,
  uzun süren araç çağrıları ve yapıştırılan rol istemleri sonucu belirgin biçimde değiştirdi. Bu yüzden o sayılar burada yayımlanmıyor;
  ölçüm aracındaki ilgili hatalar düzeltildi.
- Bugünden itibaren görev dosyalarında "Ölçüm" bölümü tutuluyor.
- Gözlem (ölçüm değil): kesintiler azaldı, kararlar kayda geçti, işler daha düzenli ve daha hızlı ilerledi.
- Token maliyetinin tek oturuma göre fazla mı az mı olduğu bilinmiyor.

Takvim: 04.12.2026 Cuma (ilk ölçüm), 11.12.2026, 18.12.2026, 25.12.2026.

### 08.12.2026 · dönem: 25.11 – 07.12 (9 iş günü, 13 takvim günü)

Bu giriş 04.12.2026 için söz verilmişti; dört gün geç yayımlandı. Dönem bu yüzden 07.12 sonuna kadar uzatıldı.

Araç sürümü: `e59a47d` (`olcum.py` 26.11.2026'dan beri değişmedi)

| Ölçü | ATLAS | KUZEY | Not |
|---|---|---|---|
| Kapanan görev | ölçülmedi | 31 | ATLAS'ın görev dosyalarındaki ölçüm bölümü yalnız teknik ölçüm tutuyor |
| İlk turda kabul edilen görev | ölçülmedi | 9 / 22 | KUZEY: 9 görevde tur alanı boş, onlar sayılmadı |
| Yakalanan hata: plan / inceleme / bağımsız göz / canlı | ölçülmedi | 3 / 3 / 9 / 0 | KUZEY: bu kümelere girmeyen 3 hata daha var; 9 görevde alan boş |
| Proje sahibine giden karar | ölçülmedi | ölçülmedi | KUZEY'in alanı karar değil temas sayıyor (20) |
| Token: çıktı / önbellek yazma / önbellek okuma | 27,5 milyon / 122,8 milyon / 11,36 milyar | 8,6 milyon / 24,9 milyon / 2,76 milyar | olcum.py, üç rol toplamı |
| Proje sahibinin etkin süresi (tahmin) | 2.009 dk | 1.155 dk | aynı kişi; iki süre üst üste binebilir, toplanmaz |
| Ekibin etkin süresi (tahmin) | 8.118 dk | 2.279 dk | en az bir oturumun etkin olduğu süre |
| Proje sahibi etkin değilken ekibin çalıştığı süre (tahmin) | 6.417 dk (%79) | 1.326 dk (%58) | ekibin etkin süresine oranla |
| Proje sahibinin mesajı | 458 | 254 | |
| Vekil kararı (mesajlarda geçen) | 301 | 104 | üç rolün kayıtlarında; aynı karar birden çok kayıtta geçebilir |
| Commit / yeni görev dosyası / yeni karar kaydı | 1.042 / 49 / 23 | 498 / 76 / 11 | git geçmişinden |
| Tek oturumla karşılaştırma | yapılmadı | yapılmadı | |

Gözlem (ölçüm değil): iki projede de ekip, proje sahibi etkin değilken çalışmayı sürdürdü. Bunun işe ne kattığı bu sayılardan çıkmaz.

Bu sayılar neyi söylemez:

- Token sayıları tek başına "pahalı" ya da "ucuz" demek değildir; karşılaştıracak tek oturum ölçümü yok.
- Önbellek okuma büyük bir sayıdır, ama çıktı tokenıyla aynı ağırlıkta değildir. Ücret hesaplanmadı.
- Dönemin içinde kitin kendi güncellemeleri ve KUZEY'de geriye dönük düzeltmeler var; bunlar yöntemin gündelik maliyeti değil, ek iştir ve ayrılamadı.
- KUZEY'de birleştirme ve canlıya yükseltme sayıları 0 çıktı: proje commit konusu kalıbını kullanmıyor. Sayı "hiç olmadı" anlamına gelmez.
- KUZEY'de rolü belli olmayan bir oturum kaydı ölçüme alınmadı; ölçüm bölümü olmayan 67 eski görev dosyası da sayılmadı.

Bu dönemde ölçümde değişen tanım ya da düzeltilen hata: yok. Şablona dört satır eklendi (ekibin etkin süresi, proje sahibi yokken çalışma, mesaj ve karar sayıları, commit); sonraki girişlerde de tutulacak.

Sonraki girişte düzeltilecek eksik: ATLAS görev sayılarını tutmuyor. 11.12 girişine kadar tutmaya başlamazsa o satırlar yine "ölçülmedi" yazılır.
