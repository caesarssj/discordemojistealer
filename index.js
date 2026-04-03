const fs = require('fs');
const path = require('path');
const axios = require('axios');
const archiver = require('archiver');
const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const tokenFile = path.join(__dirname, 'usertoken.json');
const uploadDir = path.join(__dirname, 'yuklenecek_emojiler');

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function start() {
    console.log('\n=======================================');
    console.log('Discord Emoji Yöneticisi');
    console.log('=======================================\n');

    if (fs.existsSync(tokenFile)) {
        const config = require(tokenFile);
        if (config.token) {
            showMenu(config.token);
            return;
        }
    }
    
    rl.question('Lütfen Kendi Discord Tokeninizi yapıştırın:\nToken: ', (token) => {
        const cleanToken = token.trim().replace(/^"|"$/g, '');
        fs.writeFileSync(tokenFile, JSON.stringify({ token: cleanToken }, null, 4));
        showMenu(cleanToken);
    });
}

function showMenu(token) {
    console.log('\nLütfen yapmak istediğiniz işlemi seçin:');
    console.log('[1] Bir sunucudaki tüm emojileri indir (Zip olarak)');
    console.log('[2] Klasördeki emojileri bir sunucuya YÜKLE (Yetkinizin olduğu sunucu)');
    console.log('[q] Çıkış');
    
    rl.question('\nSeçiminiz: ', (answer) => {
        const choice = answer.trim().toLowerCase();
        if (choice === 'q') process.exit(0);
        
        if (choice === '1') {
            askForGuildToDownload(token);
        } else if (choice === '2') {
            startUploadProcess(token);
        } else {
            console.log('Geçersiz seçim!');
            showMenu(token);
        }
    });
}

// ==========================================
// 1. İNDİRME BÖLÜMÜ
// ==========================================
function askForGuildToDownload(token) {
    console.log('\n--- EMOJİ İNDİRME BÖLÜMÜ ---');
    rl.question('Emojilerini indirmek istediğiniz sunucunun ID\'sini yazın (Menü için "m"): ', async (guildId) => {
        if (guildId.trim().toLowerCase() === 'm') {
            showMenu(token);
            return;
        }

        const id = guildId.trim();

        try {
            console.log('\nSunucu bilgileri alınıyor...');
            const response = await axios.get(`https://discord.com/api/v9/guilds/${id}`, {
                headers: { 'Authorization': token }
            });

            const guild = response.data;
            const emojis = guild.emojis;

            if (!emojis || emojis.length === 0) {
                console.log('Bu sunucuda hiç özel emoji bulunamadı!');
                askForGuildToDownload(token);
                return;
            }

            console.log(`\nSunucu bulundu: ${guild.name}`);
            console.log(`Toplam ${emojis.length} emoji bulundu. İndirme başlıyor...`);
            
            await downloadAndZip(guild.name, emojis);
            askForGuildToDownload(token);

        } catch (error) {
            handleApiError(error, token, () => askForGuildToDownload(token));
        }
    });
}

async function downloadAndZip(guildName, emojis) {
    return new Promise(async (resolve) => {
        const tempDir = path.join(__dirname, 'temp_emojis');
        if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir);

        const safeGuildName = guildName.replace(/[<>:"/\\|?*]/g, '_');
        const zipFileName = `${safeGuildName}_Emojiler.zip`;
        const zipFilePath = path.join(__dirname, zipFileName);
        
        const output = fs.createWriteStream(zipFilePath);
        const archive = archiver('zip', { zlib: { level: 9 } });

        output.on('close', () => {
            console.log(`\n\n[BAŞARILI] İşlem tamamlandı! Dosya kaydedildi: ${zipFileName}`);
            try { fs.rmSync(tempDir, { recursive: true, force: true }); } catch(e) {}
            resolve();
        });

        archive.on('error', (err) => {
            console.error('\n[HATA] Zip arşivi oluşturulurken bir hata oluştu');
            resolve();
        });

        archive.pipe(output);

        let downloaded = 0;
        let failed = 0;
        const nameCounts = {};

        for (const emoji of emojis) {
            try {
                const extension = emoji.animated ? '.gif' : '.png';
                let safeName = emoji.name.replace(/[<>:"/\\|?*]/g, '');
                
                // Ön ekleri (c_ vs) alt tireye kadar sil
                if (safeName.includes('_')) {
                    safeName = safeName.substring(safeName.indexOf('_') + 1);
                }
                if (!safeName) safeName = "isimsiz";
                
                if (!nameCounts[safeName]) {
                    nameCounts[safeName] = 1;
                } else {
                    nameCounts[safeName]++;
                    safeName = `${safeName}${nameCounts[safeName]}`;
                }
                
                const fileName = `${safeName}${extension}`;
                const emojiUrl = `https://cdn.discordapp.com/emojis/${emoji.id}${extension}?size=128`;

                const response = await axios({
                    url: emojiUrl,
                    method: 'GET',
                    responseType: 'stream'
                });
                
                archive.append(response.data, { name: fileName });
                downloaded++;
                process.stdout.write(`\rİlerleme: ${downloaded}/${emojis.length} emoji indirildi...`);
            } catch (err) {
                failed++;
            }
        }
        
        if (failed > 0) console.log(`\n${failed} emoji indirilemedi.`);
        archive.finalize();
    });
}


// ==========================================
// 2. YÜKLEME BÖLÜMÜ
// ==========================================
function startUploadProcess(token) {
    console.log('\n--- EMOJİ YÜKLEME BÖLÜMÜ ---');
    
    if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir);
        console.log(`\n[BİLGİ] Bulunduğunuz yere "yuklenecek_emojiler" adında bir klasör oluşturuldu.`);
        console.log('Lütfen yüklemek istediğiniz emojileri (PNG, JPG, GIF) klasörün içine atın.');
    }

    const files = fs.readdirSync(uploadDir).filter(file => {
        const ext = path.extname(file).toLowerCase();
        return ['.png', '.jpg', '.jpeg', '.gif'].includes(ext);
    });

    if (files.length === 0) {
        console.log(`\n[UYARI] "yuklenecek_emojiler" klasörü şu an boş!`);
        console.log('Lütfen içine resim veya gif atıp öyle tekrar deneyin.');
        setTimeout(() => showMenu(token), 3000);
        return;
    }

    console.log(`\nKlasörde ${files.length} adet emoji bulundu.`);
    rl.question('Emojilerin ekleneceği sunucunun ID\'sini yazın (İptal için "m"): ', async (guildId) => {
        if (guildId.trim().toLowerCase() === 'm') {
            showMenu(token);
            return;
        }

        await uploadEmojis(guildId.trim(), token, files);
    });
}

async function uploadEmojis(guildId, token, files) {
    console.log('\nYükleme işlemi başlıyor... (Spam engeli yememesi için aralıklarla yüklenecek)');
    
    let uploaded = 0;
    let failed = 0;

    for (const file of files) {
        const filePath = path.join(uploadDir, file);
        const ext = path.extname(file).toLowerCase();
        const baseName = path.basename(file, ext).replace(/[<>:"/\\|?*#@!\[\]$%\^&+,]/g, '').replace(/\s+/g, '_');
        
        // Sadece 2 karakterden uzun alfanumerik (Discord kuralları: min 2 karakter)
        const emojiName = baseName.length < 2 ? baseName + "_emj" : baseName;

        let mime = 'image/png';
        if (ext === '.gif') mime = 'image/gif';
        if (ext === '.jpg' || ext === '.jpeg') mime = 'image/jpeg';

        try {
            const fileData = fs.readFileSync(filePath);
            const base64Data = fileData.toString('base64');
            const dataURI = `data:${mime};base64,${base64Data}`;

            const response = await axios.post(`https://discord.com/api/v9/guilds/${guildId}/emojis`, {
                name: emojiName,
                image: dataURI,
                roles: []
            }, {
                headers: {
                    'Authorization': token,
                    'Content-Type': 'application/json'
                }
            });

            if (response.status === 201 || response.status === 200) {
                uploaded++;
                console.log(`[+] Eklendi: ${emojiName}`);
                fs.unlinkSync(filePath); // Başarılıysa sil
            }

            // Discord spam filtrelerine yakalanmamak için 6.5 saniye bekle (garanti süre)
            await sleep(6500);
            
        } catch (error) {
            failed++;
            if (error.response) {
                const isRateLimit = error.response.status === 429;
                const limitStr = isRateLimit ? "(Rate Limit Hızlı Yüklendi)" : "";
                const msg = error.response.data && error.response.data.message ? error.response.data.message : error.response.status;
                
                if (isRateLimit) {
                    let retryAfterSek= (error.response.data.retry_after || 5);
                    const kisaBeklemeSuresi = (retryAfterSek * 1000) + 1000; // 1 saniye garanti payı ekle
                    
                    if(retryAfterSek > 60) {
                        const dakika = (retryAfterSek / 60).toFixed(1);
                        console.log(`\n======================================================`);
                        console.log(`[!] Discord geçici süreliğine emoji yüklemenizi durdurdu.`);
                        console.log(`[!] DİKKAT: Çok fazla sınır aşıldığı için ~${dakika} DAKİKA beklemeniz gerekiyor!`);
                        console.log(`[!] Beklemek istemiyorsanız programı kapatıp daha sonra tekrar aynı işlemi yapabilirsiniz.`);
                        console.log(`======================================================`);
                        console.log(`\nBekleniyor... (${dakika} dakika sürecek)`);
                    } else {
                        console.log(`[-] SPAM Koruması (${file}) -> ${retryAfterSek.toFixed(1)} saniye beklemesi gerekiyor...`);
                    }
                    
                    await sleep(kisaBeklemeSuresi);
                } else {
                    console.error(`[-] Hata (${file}): ${msg} ${limitStr}`);
                }
            } else {
                console.error(`[-] Hata (${file}): Dosya yüklenemedi.`);
            }
        }
    }

    console.log(`\n[SONUÇ] Yükleme tamamlandı!`);
    console.log(`Başarılı: ${uploaded}  |  Başarısız: ${failed}`);
    if (uploaded > 0) {
        console.log(`Yüklenen dosyalar bilgisayarınızdan otomatik silindi.`);
    }
    
    setTimeout(() => showMenu(token), 1500);
}

// Genel API hatalarını izleme
function handleApiError(error, token, retryFunc) {
    if (error.response && error.response.status === 401) {
        console.error('\n[HATA] Yetkisiz! Token geçersiz olabilir. usertoken.json dosyasını silip tekrar deneyin.');
        try { fs.unlinkSync(tokenFile); } catch(e) {}
        process.exit(1);
    } else if (error.response && error.response.status === 403) {
        console.error('\n[HATA] Bu işlem için yetkiniz yok veya ID hatalı.');
        retryFunc();
    } else {
        console.error('\n[HATA] Bir sorun oluştu:', error.message);
        retryFunc();
    }
}

start();
