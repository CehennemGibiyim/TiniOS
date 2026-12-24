import { Evidence } from "../bits";

const LV: [number, string][] = [
  [3, "Etki tarımda ya da klinikte yerleşik; birbirini destekleyen çok sayıda çalışma var."],
  [2, "Kontrollü deney ya da derleme var; etki kısa süreli, dolaylı veya her koşulda doğrulanmamış."],
  [1, "Küçük, erken ya da dolaylı çalışmalar. Umut verici olabilir, karar vermeye yetmez."],
  [0, "Arşivde dayanak yok ya da iddia sınandı ve doğrulanmadı."],
];
export function Method() {
  return (
    <div className="grid max-w-[68ch] gap-6 p-4 @md:p-6">
      <section><h2 className="text-[24px] font-bold">Duyduğunuz ses ne kadar gerçek?</h2>
        <dl className="mt-2 grid gap-3">
          <div><dt className="font-semibold">Gerçek kayıt</dt><dd>Wikimedia Commons’taki açık lisanslı arazi kayıtları. Bazıları duyulabilsin diye hızlandırılmış ya da yavaşlatılmıştır; sayfasında yazar.</dd></div>
          <div><dt className="font-semibold">Ses modeli</dt><dd>Yayımlanmış frekans ve ritim bilgisinden bilgisayarda kurulan ses. Canlının sesinin yaklaşık bir taslağıdır, kaydı değildir.</dd></div>
          <div><dt className="font-semibold">Saf ton</dt><dd>Yalnızca baskın frekans. İnsan 20 Hz’in altını ve 20 kHz’in üstünü duyamadığı için bu tonlar ikiye katlanarak ya da bölünerek duyulur aralığa taşınır.</dd></div>
        </dl>
      </section>
      <section><h2 className="text-[24px] font-bold">Bir sayının üç ayrı kaynağı</h2>
        <dl className="mt-2 grid gap-3">
          <div><dt className="font-semibold">Arşivde işlenmiş</dt><dd>Kaynaklarına bağlantı verilen, elle işlenen canlılar. Sayı her zaman ses değildir: titreşim, kamçı dönüşü ya da algılanan frekans olabilir; başlığın altında yazar.</dd></div>
          <div><dt className="font-semibold">Kayıttan otomatik ölçüm</dt><dd>Dünyadaki gönüllü kayıtlarından hesaplanır: kaydın her anında uğultudan ayrışan ses bulunur, sonra zaman içinde en baskın frekans alınır. Saha kayıtlarının pes bölgesi çoğunlukla rüzgâr ve motor uğultusudur; bu yüzden ötücü kuş, çekirge, ağustos böceği ve kemirgenlerde 1 kHz’in, diğerlerinde 200 Hz’in altına bakılmaz, sürekli pes tonlar da arka plan sayılır. Yarasalar yalnızca yüksek hızlı kayıtlardan ölçülür. Kayıtta başka bir canlı baskınsa değer yanlış çıkabilir.</dd></div>
          <div><dt className="font-semibold">Atlas ölçümü</dt><dd>Frekans Atlası’nın sunucuda, tek bir kayıttan yaptığı otomatik ölçüm. Arka plandan ayrışmayanlar haritaya alınmaz.</dd></div>
          <div><dt className="font-semibold">Akraba bilgisi</dt><dd>Türün ait olduğu grup için yayımlanmış bulgu. O tür için ölçüm sayılmaz.</dd></div>
        </dl>
        <p className="mt-3">Hiçbiri yoksa “Frekans verisi yok” yazar. Uydurma değer üretilmez.</p>
      </section>
      <section><h2 className="text-[24px] font-bold">Kanıt düzeyleri</h2>
        <ul className="mt-2 grid gap-3">{LV.map(([l, t]) => <li key={l}><Evidence level={l} /><p>{t}</p></li>)}</ul>
        <p className="mt-3">Düzeyleri bu arşivi hazırlarken kaynakları okuyarak biz verdik; resmî bir sınıflama değildir. Kaynaklara her canlının sayfasından ulaşabilirsiniz.</p>
      </section>
      <section><h2 className="text-[24px] font-bold">Bir canlının tek bir “kodu” yoktur</h2><p className="mt-2">Canlılar tek bir frekans yaymaz; sesleri bir aralığa yayılır, bireye, yaşa ve sıcaklığa göre değişir. Gösterilen sayı en belirgin ya da en çok bildirilen frekanstır. Bitki ve maya gibi canlılarda ölçülen şey ses değil, titreşim ya da algılanan frekans olabilir; sayfasında belirtilir.</p></section>
      <section><h2 className="text-[24px] font-bold">Belgeseller</h2><p className="mt-2">Belgesel arşivi; YouTube, Dailymotion ve Archive.org’daki filmleri canlı sınıflarına ayırır ve kendi oynatıcılarında gösterir. Katalog elle seçildi, her videonun oynatılabildiği denetlendi; içeriklerinin bilimsel doğruluğu tek tek incelenmedi. Archive.org videolarının altyazısı Türkçeye çevrilip Türkçe seslendirilebilir; diğer kaynaklarda videonun kendi altyazı ve ses seçenekleri kullanılır.</p></section>
      <section><h2 className="text-[24px] font-bold">Güvenli dinleme</h2><p className="mt-2">Sesi düşük açıp yavaşça yükseltin. Tiz ve sürekli tonları kulaklıkla uzun süre dinlemeyin. Buradaki sesler tedavi yerine geçmez.</p></section>
    </div>
  );
}
