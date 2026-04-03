# Discord Emoji Yöneticisi (İndirici ve Yükleyici)

Tamamen kişisel user tokeniniz ile (bot kurulumuna veya yetki gereksinimlerine ihtiyaç duymadan) bulunduğunuz herhangi bir sunucudaki emojileri bilgisayarınıza indirebileceğiniz ve kendi sunucularınıza otomatik toplu emoji yükleyebileceğiniz NodeJS projesidir.

## 🚀 Özellikler

- **Toplu İndirme**: İstediğiniz Discord sunucusunun tam ID'sini yazarak o sunucudaki tüm özel ve hareketli (GIF) emojileri saniyeler içerisinde orijinal isimleriyle bilgisayarınıza `.zip` klasörü olarak indirir.
- **Akıllı Yeniden Adlandırma**: İndirilen emojilerin başlarındaki (`c_cat` gibi) çirkin ön ekleri ilk alt tireye kadar siler. Aynı isimden (örn: `cat`) birden fazla varsa akıllı bir şekilde `cat`, `cat2`, `cat3` olarak numaralandırır, ad çakışmalarını önler. 
- **Toplu Yükleme**: `yuklenecek_emojiler` klasörünün içine attığınız onlarca resim veya gif dosyasını otomatik bir şekilde belirttiğiniz yetkili Discord sunucusuna teker teker emojinin kendi adıyla ekler. Discord'un Spam Korumasına (Rate Limit) yakalanmamak için ideal 6.5 saniye garati bekleme sistemiyle tam otomatize çalışır.
- **Otomatik Temizlik**: Yükleme işlemi başarılı olan emojileri klasörden anında silerek geride çöp bırakmaz!

## 📥 Kurulum

1. Bilgisayarınızda NodeJS yüklü değilse [nodejs.org](https://nodejs.org/)'dan indirip kurun.
2. Projeyi ZIP halinde indirip klasöre çıkartın veya Github üzerinden forklayın.
3. Klasör içerisinde terminal / CMD açarak modülleri yükleyin:
```bash
npm install discord.js axios archiver
```

## ⚙️ Kullanım
Projeyi hiç kod bilmeden çalıştırmak için doğrudan içerisinde bulunan **`baslat.bat`** dosyasını çalıştırabilirsiniz. Çalıştırma ortamı size güzel ve şık bir menü sunacaktır.

1. Sizden 1 defalığına hesabınızın **Token** değerini isteyecektir (Bulduğunuz değeri sisteme yapıştırın. *Her ihtimale karşı sistem otomatik olarak usertoken.json oluşturup kaydedecek ve Github'a asla yüklemeyecektir*).
2. Sistem size "Emoji İndir" ya da "Emoji Yükle" isimli iki opsiyon sunar.

#### 🎯 Emoji İndirme:
Çıkan menüde `1` tuşuna basıp Enter'a basın, ardından kopyalamak istediğiniz sunucunun ID'sini yapıştırın. Sistem o sunucudaki her emojiyi bulunduğunuz klasöre temiz isiimleri ile *.zip* halinde çıkaracaktır.

#### 📤 Emoji Yükleme:
Menüde `2` tuşuna basın. Sistem klasörünüzün içine `yuklenecek_emojiler` adlı boş bir klasör oluşturur. İstediğiniz tüm görselleri o klasörün içine koyup menüden tekrar `2`'ye basın ve yüklenecek olan sunucunun ID'sini yazın. Emojiler yavaş yavaş ve garantili şekilde Discord'a aktarılacaktır.

### ⚠️ Önemli Uyarı
Bu proje eğitim ve kişisel hızlandırma amaçlı NodeJS deneyimi testidir. Self-bot sistemleri genel olarak Discord TOS ve kullanım kurallarını ihlal edebileceği için projenin kullanımındaki her türlü risk ve sorumluluk tamamen kullanan kişiye aittir.

## Lisans
[MIT](https://choosealicense.com/licenses/mit/)
