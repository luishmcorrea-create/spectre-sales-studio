import {nativeNames,tag,translated,detectLocale,localeOf,type Locale} from '../src/languages.js'
import {catalogue} from './catalogue.js'
import {qualityCopy} from './quality-copy.js'
import {proofCopy} from './proof-copy.js'
import {depthCopy} from './depth-copy.js'
import {coreCopy} from './core-copy.js'
import {artCopy} from './art-copy.js'
import {storyCopy} from './story-copy.js'
import {researchCopy} from './research-copy.js'
import {sampleCopy} from './sample-copy.js'
import {headings,terms} from './terms.js'
import {dynamicError,revised} from './locale-six.js'

const photoCopy:Record<string,string[]>={
 'Esta foto já foi escolhida na página {n}.':[
  'This photo is already selected on page {n}.','Esta foto ya se eligió para la página {n}.',
  'Dieses Foto ist bereits für Seite {n} ausgewählt.','この写真はすでに{n}ページで選択されています。',
  'Cette photo est déjà sélectionnée à la page {n}.','Это фото уже выбрано для страницы {n}.',
  'Questa foto è già stata scelta per la pagina {n}.','Deze foto is al gekozen voor pagina {n}.',
  'To zdjęcie wybrano już na stronie {n}.','Bu fotoğraf zaten {n}. sayfa için seçildi.',
  'Foto ini sudah dipilih untuk halaman {n}.','第 {n} 页已选用这张照片。',
  'این عکس قبلاً برای صفحهٔ {n} انتخاب شده است.','Tato fotka už je vybraná na stránce {n}.'
 ],
 'Esta foto já foi escolhida nas páginas {n}.':[
  'This photo is already selected on pages {n}.','Esta foto ya se eligió para las páginas {n}.',
  'Dieses Foto ist bereits für die Seiten {n} ausgewählt.','この写真はすでに{n}ページで選択されています。',
  'Cette photo est déjà sélectionnée aux pages {n}.','Это фото уже выбрано для страниц {n}.',
  'Questa foto è già stata scelta per le pagine {n}.','Deze foto is al gekozen voor pagina’s {n}.',
  'To zdjęcie wybrano już na stronach {n}.','Bu fotoğraf {n}. sayfalar için zaten seçildi.',
  'Foto ini sudah dipilih untuk halaman {n}.','第 {n} 页已选用这张照片。',
  'این عکس قبلاً برای صفحه‌های {n} انتخاب شده است.','Tato fotka už je vybraná na stránkách {n}.'
 ],
 'Aprove só se quiser repetir a foto.':[
  'Approve only if you want to use it again.','Aprueba la foto solo si quieres volver a usarla.',
  'Bestätige nur, wenn du das Foto erneut verwenden möchtest.','同じ写真をもう一度使いたい場合だけ承認してください。',
  'Ne l’approuvez que si vous souhaitez la réutiliser.','Подтвердите выбор, только если хотите использовать фото повторно.',
  'Approva solo se vuoi riutilizzare la foto.','Keur de foto alleen goed als je die opnieuw wilt gebruiken.',
  'Zatwierdź tylko wtedy, gdy chcesz ponownie użyć tego zdjęcia.','Yalnızca fotoğrafı tekrar kullanmak istiyorsanız onaylayın.',
  'Setujui hanya jika Anda ingin memakai foto ini lagi.','仅在想再次使用这张照片时才批准。',
  'فقط اگر می‌خواهید دوباره از این عکس استفاده کنید، آن را تأیید کنید.','Potvrďte výběr, jen pokud chcete fotku použít znovu.'
 ],
 'Não consegui comparar todas as fotos. Confira as outras páginas antes de aprovar.':[
  'I couldn’t compare all the photos. Check the other pages before approving.','No pude comparar todas las fotos. Revisa las demás páginas antes de aprobar.',
  'Nicht alle Fotos konnten verglichen werden. Prüfe vor der Freigabe die anderen Seiten.','すべての写真を比較できませんでした。承認する前に他のページを確認してください。',
  'Je n’ai pas pu comparer toutes les photos. Vérifiez les autres pages avant de valider.','Не удалось сравнить все фото. Перед подтверждением проверьте другие страницы.',
  'Non ho potuto confrontare tutte le foto. Controlla le altre pagine prima di approvare.','Ik kon niet alle foto’s vergelijken. Controleer de andere pagina’s voordat je de foto goedkeurt.',
  'Nie udało się porównać wszystkich zdjęć. Sprawdź pozostałe strony przed zatwierdzeniem.','Tüm fotoğraflar karşılaştırılamadı. Onaylamadan önce diğer sayfaları kontrol edin.',
  'Tidak semua foto dapat dibandingkan. Periksa halaman lain sebelum menyetujui.','无法比较所有照片。请先检查其他页面，再批准。',
  'مقایسهٔ همهٔ عکس‌ها ممکن نشد. پیش از تأیید، صفحه‌های دیگر را بررسی کنید.','Nepodařilo se porovnat všechny fotky. Před schválením zkontrolujte ostatní stránky.'
 ]
}
const requestCopy:Record<string,string[]>={
 'Recebendo a resposta…':[
  'Receiving the response…','Recibiendo la respuesta…','Antwort wird empfangen…','回答を受信しています…',
  'Réception de la réponse…','Получаем ответ…','Ricezione della risposta…','Antwoord wordt ontvangen…',
  'Odbieranie odpowiedzi…','Yanıt alınıyor…','Menerima respons…','正在接收回复…',
  'در حال دریافت پاسخ…','Přijímám odpověď…'
 ],
 'Gerando a imagem…':[
  'Generating the image…','Generando la imagen…',
  'Bild wird generiert…','画像を生成しています…',
  'Génération de l’image…','Генерация изображения…',
  'Generazione dell’immagine…','Afbeelding genereren…',
  'Generowanie obrazu…','Görsel oluşturuluyor…',
  'Membuat gambar…','正在生成图片…',
  'در حال تولید تصویر…','Vytvářím obrázek…'
 ],
 'Você poderá comparar a imagem antes de aplicar.':[
  'You can compare the image before applying it.','Podrás comparar la imagen antes de aplicarla.',
  'Du kannst das Bild vor dem Übernehmen vergleichen.','画像を適用する前に比較できます。',
  'Vous pourrez comparer l’image avant de l’appliquer.','Перед применением вы сможете сравнить изображение с оригиналом.',
  'Potrai confrontare l’immagine prima di applicarla.','Je kunt de afbeelding vergelijken voordat je die toepast.',
  'Przed zastosowaniem obrazu możesz porównać go z oryginałem.','Görseli uygulamadan önce karşılaştırabilirsiniz.',
  'Anda bisa membandingkan gambar sebelum menerapkannya.','你可以先对比图片，再决定是否使用。',
  'پیش از اعمال تصویر می‌توانید آن را مقایسه کنید.','Před použitím budete moct obrázek porovnat.'
 ],
 'Verificando o link…':[
  'Checking the link…','Comprobando el enlace…',
  'Link wird geprüft…','リンクを確認しています…',
  'Vérification du lien…','Проверка ссылки…',
  'Verifica del link…','Link controleren…',
  'Sprawdzanie linku…','Bağlantı kontrol ediliyor…',
  'Memeriksa tautan…','正在检查链接…',
  'در حال بررسی پیوند…','Kontroluji odkaz…'
 ],
 'Carregando a apresentação…':[
  'Loading the presentation…','Cargando la presentación…',
  'Präsentation wird geladen…','プレゼンテーションを読み込んでいます…',
  'Chargement de la présentation…','Загрузка презентации…',
  'Caricamento della presentazione…','Presentatie laden…',
  'Wczytywanie prezentacji…','Sunum yükleniyor…',
  'Memuat presentasi…','正在加载演示文稿…',
  'در حال بارگذاری ارائه…','Načítám prezentaci…'
 ],
 'Abrindo o projeto…':[
  'Opening the project…','Abriendo el proyecto…',
  'Projekt wird geöffnet…','プロジェクトを開いています…',
  'Ouverture du projet…','Открытие проекта…',
  'Apertura del progetto…','Project openen…',
  'Otwieranie projektu…','Proje açılıyor…',
  'Membuka proyek…','正在打开项目…',
  'در حال باز کردن پروژه…','Otevírám projekt…'
 ],
 'Lendo a resposta do chat…':[
  'Reading the chat response…','Leyendo la respuesta del chat…',
  'Chatantwort wird gelesen…','チャットの返信を読み込んでいます…',
  'Lecture de la réponse du chat…','Чтение ответа из чата…',
  'Lettura della risposta della chat…','Chatantwoord lezen…',
  'Odczytywanie odpowiedzi z czatu…','Sohbet yanıtı okunuyor…',
  'Membaca balasan dari obrolan…','正在读取聊天回复…',
  'در حال خواندن پاسخ گفتگو…','Čtu odpověď z chatu…'
 ],
 'Preparando a imagem…':[
  'Preparing the image…','Preparando la imagen…',
  'Bild wird vorbereitet…','画像を準備しています…',
  'Préparation de l’image…','Подготовка изображения…',
  'Preparazione dell’immagine…','Afbeelding voorbereiden…',
  'Przygotowywanie obrazu…','Görsel hazırlanıyor…',
  'Menyiapkan gambar…','正在准备图片…',
  'در حال آماده‌سازی تصویر…','Připravuji obrázek…'
 ],
 'Preparando a prévia…':[
  'Preparing the preview…','Preparando la vista previa…',
  'Vorschau wird vorbereitet…','プレビューを準備しています…',
  'Préparation de l’aperçu…','Подготовка предпросмотра…',
  'Preparazione dell’anteprima…','Voorbeeld voorbereiden…',
  'Przygotowywanie podglądu…','Önizleme hazırlanıyor…',
  'Menyiapkan pratinjau…','正在准备预览…',
  'در حال آماده‌سازی پیش‌نمایش…','Připravuji náhled…'
 ],
 'Abrindo o PDF…':[
  'Opening the PDF…','Abriendo el PDF…',
  'PDF wird geöffnet…','PDF を開いています…',
  'Ouverture du PDF…','Открытие PDF…',
  'Apertura del PDF…','PDF openen…',
  'Otwieranie pliku PDF…','PDF açılıyor…',
  'Membuka PDF…','正在打开 PDF…',
  'در حال باز کردن فایل PDF…','Otevírám PDF…'
 ],
 'O {provider} está processando seu pedido…':[
  '{provider} is processing your request…','{provider} está procesando tu solicitud…',
  '{provider} bearbeitet deine Anfrage…','{provider} がリクエストを処理しています…',
  '{provider} traite votre demande…','{provider} обрабатывает ваш запрос…',
  '{provider} sta elaborando la tua richiesta…','{provider} verwerkt je verzoek…',
  '{provider} przetwarza Twoje żądanie…','{provider} isteğinizi işliyor…',
  '{provider} sedang memproses permintaan Anda…','{provider} 正在处理你的请求…',
  '{provider} در حال پردازش درخواست شماست…','{provider} zpracovává váš požadavek…'
 ],
 'Pode levar alguns minutos.':[
  'This may take a few minutes.','Puede tardar unos minutos.',
  'Das kann ein paar Minuten dauern.','数分かかることがあります。',
  'Cela peut prendre quelques minutes.','Это может занять несколько минут.',
  'Potrebbero volerci alcuni minuti.','Dit kan enkele minuten duren.',
  'To może potrwać kilka minut.','Bu işlem birkaç dakika sürebilir.',
  'Proses ini mungkin memerlukan beberapa menit.','这可能需要几分钟。',
  'ممکن است چند دقیقه طول بکشد.','Může to trvat několik minut.'
 ],
 'Preparando o pedido…':[
  'Preparing the request…','Preparando la solicitud…',
  'Anfrage wird vorbereitet…','リクエストを準備しています…',
  'Préparation de la demande…','Подготовка запроса…',
  'Preparazione della richiesta…','Verzoek voorbereiden…',
  'Przygotowywanie żądania…','İstek hazırlanıyor…',
  'Menyiapkan permintaan…','正在准备请求…',
  'در حال آماده‌سازی درخواست…','Připravuji požadavek…'
 ],
 'Verificando a conexão com o {provider}…':[
  'Checking the connection to {provider}…','Comprobando la conexión con {provider}…',
  'Verbindung mit {provider} wird geprüft…','{provider} への接続を確認しています…',
  'Vérification de la connexion à {provider}…','Проверка подключения к {provider}…',
  'Verifica della connessione a {provider}…','Verbinding met {provider} controleren…',
  'Sprawdzanie połączenia z {provider}…','{provider} bağlantısı kontrol ediliyor…',
  'Memeriksa koneksi ke {provider}…','正在检查与 {provider} 的连接…',
  'در حال بررسی اتصال به {provider}…','Kontroluji připojení ke službě {provider}…'
 ],
 'Aguardando a resposta do {provider}…':[
  'Waiting for a response from {provider}…','Esperando la respuesta de {provider}…',
  'Warten auf die Antwort von {provider}…','{provider} からの応答を待っています…',
  'En attente de la réponse de {provider}…','Ожидание ответа от {provider}…',
  'In attesa della risposta di {provider}…','Wachten op antwoord van {provider}…',
  'Oczekiwanie na odpowiedź od {provider}…','{provider} yanıtı bekleniyor…',
  'Menunggu respons dari {provider}…','正在等待 {provider} 的回复…',
  'در انتظار پاسخ {provider}…','Čekám na odpověď služby {provider}…'
 ],
 'Conferindo a resposta…':[
  'Checking the response…','Revisando la respuesta…',
  'Antwort wird geprüft…','応答を確認しています…',
  'Vérification de la réponse…','Проверка ответа…',
  'Verifica della risposta…','Antwoord controleren…',
  'Sprawdzanie odpowiedzi…','Yanıt kontrol ediliyor…',
  'Memeriksa respons…','正在检查回复…',
  'در حال بررسی پاسخ…','Kontroluji odpověď…'
 ],
 'Montando as páginas…':[
  'Putting the pages together…','Componiendo las páginas…',
  'Seiten werden zusammengestellt…','ページを作成しています…',
  'Assemblage des pages…','Сборка страниц…',
  'Composizione delle pagine…','Pagina’s samenstellen…',
  'Składanie stron…','Sayfalar oluşturuluyor…',
  'Menyusun halaman…','正在排版页面…',
  'در حال چیدن صفحه‌ها…','Sestavuji stránky…'
 ],
 'Conferindo o PDF…':[
  'Checking the PDF…','Revisando el PDF…',
  'PDF wird geprüft…','PDF を確認しています…',
  'Vérification du PDF…','Проверка PDF…',
  'Verifica del PDF…','PDF controleren…',
  'Sprawdzanie pliku PDF…','PDF kontrol ediliyor…',
  'Memeriksa PDF…','正在检查 PDF…',
  'در حال بررسی فایل PDF…','Kontroluji PDF…'
 ],
 'Consultando as fontes autorizadas…':[
  'Checking the sources you approved…','Consultando las fuentes autorizadas…',
  'Freigegebene Quellen werden geprüft…','許可された情報源を確認しています…',
  'Consultation des sources autorisées…','Проверка разрешённых источников…',
  'Consultazione delle fonti autorizzate…','Goedgekeurde bronnen raadplegen…',
  'Przeglądanie zatwierdzonych źródeł…','İzin verilen kaynaklar inceleniyor…',
  'Memeriksa sumber yang diizinkan…','正在查阅已获授权的来源…',
  'در حال بررسی منابع مجاز…','Procházím povolené zdroje…'
 ],
 'Salvando o resultado…':[
  'Saving the result…','Guardando el resultado…',
  'Ergebnis wird gespeichert…','結果を保存しています…',
  'Enregistrement du résultat…','Сохранение результата…',
  'Salvataggio del risultato…','Resultaat opslaan…',
  'Zapisywanie wyniku…','Sonuç kaydediliyor…',
  'Menyimpan hasil…','正在保存结果…',
  'در حال ذخیرهٔ نتیجه…','Ukládám výsledek…'
 ],
 'O pedido continua em andamento.':[
  'Your request is still in progress.','La solicitud sigue en curso.',
  'Deine Anfrage wird noch bearbeitet.','リクエストの処理が続いています。',
  'Votre demande est toujours en cours.','Запрос ещё обрабатывается.',
  'La richiesta è ancora in corso.','Je verzoek wordt nog verwerkt.',
  'Żądanie jest nadal przetwarzane.','İsteğiniz hâlâ işleniyor.',
  'Permintaan Anda masih diproses.','请求仍在处理中。',
  'درخواست شما همچنان در حال پردازش است.','Požadavek se stále zpracovává.'
 ],
 'Ainda aguardando uma atualização do estúdio…':[
  'Still waiting for an update from the studio…','Seguimos esperando que el estudio actualice el estado…',
  'Wir warten noch auf eine Rückmeldung vom Studio…','スタジオからの進捗情報を引き続き待っています…',
  'Toujours en attente d’un point d’avancement du studio…','Всё ещё ждём обновления статуса от студии…',
  'Ancora in attesa di un aggiornamento dallo studio…','Nog steeds in afwachting van een update van de studio…',
  'Nadal czekamy na informację o postępach ze studia…','Stüdyodan hâlâ durum bilgisi bekleniyor…',
  'Masih menunggu kabar terbaru dari studio…','仍在等待工作室更新进度…',
  'هنوز منتظر اعلام وضعیت از طرف استودیو هستیم…','Stále čekám na zprávu ze studia…'
 ],
 'Interromper o pedido não desfaz o uso da conta.':[
  'Stopping the request won’t undo any usage on your account.','Detener la solicitud no anula el consumo de tu cuenta.',
  'Wenn du die Anfrage stoppst, bleibt der bisherige Verbrauch auf deinem Konto bestehen.','リクエストを停止しても、アカウントの利用分は取り消されません。',
  'Arrêter la demande n’annule pas la consommation déjà enregistrée sur votre compte.','Остановка запроса не отменяет уже учтённый расход ресурсов на вашем аккаунте.',
  'Interrompere la richiesta non annulla i consumi già registrati sul tuo account.','Als je het verzoek stopt, blijft het verbruik op je account staan.',
  'Zatrzymanie żądania nie cofnie zużycia zasobów na koncie.','İsteği durdurmak hesabınıza yansıyan kullanımı geri almaz.',
  'Menghentikan permintaan tidak membatalkan penggunaan yang sudah tercatat di akun Anda.','停止请求不会撤销账户已产生的用量。',
  'توقف درخواست، مصرف ثبت‌شده در حسابتان را لغو نمی‌کند.','Zastavením požadavku se nezruší spotřeba už započítaná na vašem účtu.'
 ],
 'Você pode interromper e manter a pesquisa anterior.':[
  'You can stop and keep your previous research.','Puedes detener la consulta y conservar la investigación anterior.',
  'Du kannst den Vorgang stoppen und deine bisherige Recherche behalten.','処理を停止しても、前回の調査結果は残せます。',
  'Vous pouvez arrêter et garder les résultats de la recherche précédente.','Можно остановить поиск и сохранить результаты предыдущего исследования.',
  'Puoi interrompere e conservare la ricerca precedente.','Je kunt stoppen en je vorige onderzoek bewaren.',
  'Możesz przerwać i zachować wyniki poprzedniego wyszukiwania.','İşlemi durdurup önceki araştırmayı koruyabilirsiniz.',
  'Anda bisa berhenti dan tetap menyimpan hasil riset sebelumnya.','你可以停止操作并保留上一次的调研结果。',
  'می‌توانید کار را متوقف کنید و نتایج پژوهش قبلی را نگه دارید.','Můžete vyhledávání zastavit a ponechat si výsledky předchozího průzkumu.'
 ],
 'O PDF é gerado neste computador.':[
  'The PDF is created on this computer.','El PDF se genera en este equipo.',
  'Das PDF wird auf diesem Computer erstellt.','PDF はこのコンピューターで作成されます。',
  'Le PDF est créé sur cet ordinateur.','PDF создаётся на этом компьютере.',
  'Il PDF viene creato su questo computer.','De PDF wordt op deze computer gemaakt.',
  'Plik PDF powstaje na tym komputerze.','PDF bu bilgisayarda oluşturulur.',
  'PDF dibuat di komputer ini.','PDF 在这台电脑上生成。',
  'فایل PDF روی همین رایانه ساخته می‌شود.','PDF se vytváří na tomto počítači.'
 ],
 'A resposta do estúdio foi interrompida. Confira o projeto antes de tentar de novo.':[
  'The studio’s response was interrupted. Check your project before trying again.','Se interrumpió la respuesta del estudio. Revisa el proyecto antes de volver a intentarlo.',
  'Die Antwort des Studios wurde unterbrochen. Prüfe dein Projekt, bevor du es erneut versuchst.','スタジオからの応答が途切れました。プロジェクトを確認してから、もう一度お試しください。',
  'La réponse du studio a été interrompue. Vérifiez votre projet avant de réessayer.','Ответ от студии прервался. Проверьте проект перед повторной попыткой.',
  'La risposta dello studio si è interrotta. Controlla il progetto prima di riprovare.','Het antwoord van de studio werd onderbroken. Controleer je project voordat je het opnieuw probeert.',
  'Odbiór odpowiedzi ze studia został przerwany. Sprawdź projekt, zanim spróbujesz ponownie.','Stüdyodan gelen yanıt kesildi. Yeniden denemeden önce projenizi kontrol edin.',
  'Respons dari studio terputus. Periksa proyek Anda sebelum mencoba lagi.','工作室的响应已中断。请先检查项目，再重试。',
  'دریافت پاسخ از استودیو قطع شد. پیش از تلاش دوباره، پروژه را بررسی کنید.','Příjem odpovědi ze studia se přerušil. Před dalším pokusem zkontrolujte projekt.'
 ]
}
const dictionaries=[terms,requestCopy,photoCopy,proofCopy,qualityCopy,depthCopy,researchCopy,sampleCopy,storyCopy,artCopy,coreCopy,catalogue]
export const browserLanguage=detectLocale(typeof document==='undefined'?['pt']:navigator.languages?.length?navigator.languages:[navigator.language])
export const preference=localeOf(typeof document==='undefined'?'pt':document.querySelector<HTMLMetaElement>('meta[name=spectre-language]')?.content)||'auto'
export const lang=preference==='auto'?browserLanguage:preference
export const languageTag=tag(lang)
const index=translated.findIndex(x=>x===lang)
const normalized=(s:string)=>s.trim().replace(/\s+/gu,' ')
const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
function lookup(s:string){
  if(index<0)return
  if(index<2&&Object.hasOwn(revised,s))return revised[s][index]
  for(const dict of dictionaries)if(Object.hasOwn(dict,s)&&dict[s][index])return dict[s][index]
}
export function localizedError(message:string):string {
  if(!message||index<0)return message
  const fixed=lookup(message)
  if(fixed||index>1)return fixed??message
  const critical=message.match(/^Página (\d+) · (.+?\.) (.+\.)$/u)
  if(critical&&Object.hasOwn(qualityCopy,critical[2])&&Object.hasOwn(qualityCopy,critical[3]))
    return tr('Página ')+critical[1]+' · '+tr(critical[2])+' '+tr(critical[3])
  return dynamicError(message,index)??message
}
// Só traduzimos literais do estúdio. Valores do projeto, nomes, textos, URLs,
// anexos, pedidos e respostas da IA passam como interpolações, sem tradução.
export function tr(source:string):string{
  if(index<0||!source)return source
  const key=normalized(source)
  const match=key.match(/^(←\s*)?(.+?)(\s*[→↗↓])?$/u)
  if(!match)return source
  const translatedText=lookup(match[2])||lookup(match[2].replace(/ ·$/,''))?.concat(' ·')
  if(!translatedText)return source
  return source.replace(source.trim(),()=> (match[1]??'')+translatedText+(match[3]??''))
}
export function titleFor(key:string,original:string){
  const parts=headings[key]?.[index]?.split('|')
  return parts?esc(parts[0])+(key==='home'?'<br>':'')+'<i>'+esc(parts[1])+'</i>':original
}
const marker='\uE000'
function fragment(source:string){
  return source.split(marker).map(s=>{
    if(/^\s*&(?:nbsp|amp|gt|lt|quot);\s*$/u.test(s))return s
    const result=tr(s)
    return s===result?s:esc(result)
  }).join(marker)
}
export function markup(source:string){
  if(index<0)return source
  return source.split(/(<!--[\s\S]*?-->|<\/?[a-zA-Z][^>]*>)/g).map((s,i)=>i%2?
    s.replace(/(\s(?:aria-label|placeholder|alt|title)=")([^"]+)"/g,(_,attr,value)=>attr+fragment(value)+'"'):fragment(s)).join('')
}
const templates=new WeakMap<TemplateStringsArray,string[]>()
export function ui(strings:TemplateStringsArray,...values:unknown[]){
  let parts=templates.get(strings)
  if(!parts){
    parts=markup(strings.join(marker)).split(marker)
    templates.set(strings,parts)
  }
  return values.reduce<string>((s,value,i)=>s+String(value)+parts![i+1],parts[0])
}
export function localeOptions(value:Locale,forOutput=false){
  return (Object.keys(nativeNames) as Locale[]).map(code=>
    '<option lang="'+tag(code)+'" dir="auto" value="'+(forOutput?tag(code):code)+'" '+(code===value?'selected':'')+'>'+nativeNames[code]+'</option>').join('')
}

export function setupLanguages(icon:string,change:(v:string)=>Promise<void>){
  document.documentElement.lang=languageTag
  document.documentElement.dir=lang==='fa'?'rtl':'ltr'
  // Apenas o HTML estático inicial, antes de montar projetos ou campos.
  if(index>=0){
    for(const element of document.body.querySelectorAll<HTMLElement>('*:not(script,svg,path)')){
      for(const attr of ['title','aria-label','alt','placeholder']){
        const text=element.getAttribute(attr)
        if(text)element.setAttribute(attr,tr(text))
      }
      for(const node of element.childNodes)if(node.nodeType===Node.TEXT_NODE&&node.nodeValue)node.nodeValue=tr(node.nodeValue)
    }
  }
  const label=document.querySelector<HTMLLabelElement>('#languagePicker')!
  const caption=tr('Idioma da interface')
  const note=index<0?'':' · '+tr('Tradução assistida')
  label.title=caption+' · '+nativeNames[lang]+note
  if(note){
    const info=document.createElement('p')
    info.id='translationNote'
    info.textContent=label.title+' · '+tr('Idioma de apoio')+' · Português (Brasil)'
    document.querySelector('#helpBody')?.after(info)
  }
  label.innerHTML=icon+'<span dir="ltr">'+lang.toUpperCase()+'</span><select id="uiLanguage" aria-label="'+esc(caption)+'"><option value="auto">'+esc(tr('Usar idioma do navegador'))+' · '+nativeNames[browserLanguage]+'</option>'+localeOptions(lang)+'</select>'
  const select=label.querySelector('select')!
  if(note)select.setAttribute('aria-description',tr('Tradução assistida'))
  select.value=preference
  select.addEventListener('change',async()=>{
    select.disabled=true
    try{await change(select.value)}
    finally{select.disabled=false;select.value=preference}
  })
}
