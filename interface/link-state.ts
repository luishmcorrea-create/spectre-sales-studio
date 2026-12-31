import type {Chat,Route} from '../src/types.js'
import {families,isCli,isApi} from '../src/providers.js'
import {translated,type Locale} from '../src/languages.js'
import {lang,tr} from './i18n.js'
import {icon} from './icons.js'

// O registro documental não substitui a verificação desta sessão.
const copy={
 limits:'Limites do Spectre|Spectre limits|Límites de Spectre|Grenzen von Spectre|Spectre の制限|Limites de Spectre|Ограничения Spectre|Limiti di Spectre|Spectre-limieten|Limity Spectre|Spectre sınırları|Batas Spectre|Spectre 限制|محدودیت‌های Spectre|Limity Spectre',
 context:'O contexto disponível depende do modelo.|Available context depends on the model.|El contexto disponible depende del modelo.|Der Kontext hängt vom Modell ab.|コンテキスト長はモデルによって異なります。|Le contexte dépend du modèle.|Контекст зависит от модели.|Il contesto dipende dal modello.|De context hangt af van het model.|Kontekst zależy od modelu.|Bağlam modele bağlıdır.|Konteks bergantung pada model.|上下文长度取决于模型。|اندازهٔ زمینه به مدل بستگی دارد.|Kontext závisí na modelu.',
 resume:'Ao interromper, você pode retomar a etapa salva. O provedor ainda pode cobrar pelo pedido.|After stopping, resume the saved step. The provider may still charge for the request.|Al interrumpir, puedes retomar el paso guardado. El proveedor podría cobrar la solicitud.|Nach dem Abbruch können Sie beim gespeicherten Schritt fortfahren. Es können Kosten anfallen.|中断後は保存済みの手順から再開できます。リクエストには料金がかかる場合があります。|Reprenez à l’étape enregistrée après un arrêt. La demande peut être facturée.|После остановки продолжите с сохранённого шага. Запрос может быть платным.|Dopo lo stop riprendi dal passaggio salvato. La richiesta può essere addebitata.|Ga na het stoppen door bij de opgeslagen stap. Er kunnen kosten zijn.|Po zatrzymaniu wróć do zapisanego kroku. Dostawca może naliczyć opłatę.|Durdurduktan sonra kayıtlı adımdan devam edin. İstek ücretlendirilebilir.|Lanjutkan dari langkah tersimpan setelah berhenti. Biaya mungkin tetap dikenakan.|停止后可从保存的步骤继续。服务商仍可能收费。|پس از توقف از مرحلهٔ ذخیره‌شده ادامه دهید. ممکن است هزینهٔ درخواست دریافت شود.|Po zastavení pokračujte od uloženého kroku. Požadavek může být zpoplatněn.',
 status:'Sobre esta conexão|About this connection|Sobre esta conexión|Über diese Verbindung|この接続について|À propos de cette connexion|Об этом подключении|Informazioni sulla connessione|Over deze verbinding|Informacje o połączeniu|Bu bağlantı hakkında|Tentang koneksi ini|关于此连接|درباره این اتصال|O tomto připojení',
 local:'Detectado neste computador|Detected on this computer|Detectado en este equipo|Auf diesem Computer erkannt|このパソコンで検出済み|Détecté sur cet ordinateur|Обнаружено на этом компьютере|Rilevato su questo computer|Op deze computer gevonden|Wykryto na tym komputerze|Bu bilgisayarda algılandı|Terdeteksi di komputer ini|已在此电脑上检测到|در این رایانه شناسایی شد|Zjištěno v tomto počítači',
 docs:'Documentação verificada|Documentation reviewed|Documentación revisada|Dokumentation geprüft|ドキュメント確認済み|Documentation vérifiée|Документация проверена|Documentazione verificata|Documentatie gecontroleerd|Dokumentacja sprawdzona|Belgeler incelendi|Dokumentasi diperiksa|已核对文档|مستندات بررسی شد|Dokumentace zkontrolována',
 pending:'Resposta ainda não testada|Response not yet tested|Respuesta aún sin probar|Antwort noch nicht getestet|応答は未テストです|Réponse non testée|Ответ ещё не проверен|Risposta non ancora verificata|Antwoord nog niet getest|Odpowiedź jeszcze niesprawdzona|Yanıt henüz test edilmedi|Respons belum diuji|尚未测试响应|پاسخ هنوز آزمایش نشده است|Odpověď zatím neověřena',
 tested:'Resposta verificada nesta sessão|Response verified in this session|Respuesta verificada en esta sesión|Antwort in dieser Sitzung geprüft|このセッションで応答を確認済み|Réponse vérifiée dans cette session|Ответ проверен в этом сеансе|Risposta verificata in questa sessione|Antwoord in deze sessie geverifieerd|Odpowiedź sprawdzona w tej sesji|Bu oturumda yanıt doğrulandı|Respons diverifikasi dalam sesi ini|本次会话已验证响应|پاسخ در این نشست تأیید شد|Odpověď ověřena v této relaci',
 required:'Antes de enviar o projeto, teste a conexão com uma palavra.|Test the connection with one word before sending project data.|Prueba la conexión con una palabra antes de enviar el proyecto.|Teste die Verbindung vor dem Senden mit einem Wort.|プロジェクトを送る前に、1語で接続をテストしてください。|Testez la connexion avec un mot avant d’envoyer le projet.|Проверьте соединение одним словом перед отправкой проекта.|Prima dell’invio, prova la connessione con una parola.|Test de verbinding met één woord voor je het project verstuurt.|Przed wysłaniem sprawdź połączenie jednym słowem.|Projeyi göndermeden önce bağlantıyı tek sözcükle test edin.|Uji koneksi dengan satu kata sebelum mengirim proyek.|发送项目之前，请用一个词测试连接。|پیش از ارسال پروژه، اتصال را با یک کلمه آزمایش کنید.|Před odesláním projektu otestujte připojení jedním slovem.',
 localOnly:'Pesquisa e imagens têm autorizações separadas. O PDF é montado aqui.|Research and images require separate approvals. The PDF is built locally.|La investigación y las imágenes requieren permisos separados. El PDF se crea en tu equipo.|Recherche und Bilder erfordern separate Freigaben. Das PDF entsteht lokal.|調査と画像には別々の許可が必要です。PDF は端末上で作成されます。|La recherche et les images nécessitent des accords distincts. Le PDF est créé localement.|Для поиска и изображений нужны отдельные разрешения. PDF создаётся локально.|Ricerca e immagini richiedono autorizzazioni separate. Il PDF viene creato in locale.|Onderzoek en afbeeldingen vereisen aparte toestemming. De PDF wordt lokaal gemaakt.|Badania i obrazy wymagają osobnych zgód. PDF powstaje lokalnie.|Araştırma ve görseller ayrı izin gerektirir. PDF yerel olarak oluşturulur.|Riset dan gambar memerlukan izin terpisah. PDF dibuat secara lokal.|调研和图像需要单独授权。PDF 在本地生成。|پژوهش و تصویر به مجوز جداگانه نیاز دارند. PDF روی دستگاه ساخته می‌شود.|Průzkum a obrázky vyžadují zvláštní svolení. PDF se vytváří místně.',
 privacy:'No nível gratuito, o Google pode usar o conteúdo para melhorar seus produtos.|On the free tier, Google may use content to improve its products.|En el nivel gratuito, Google puede usar el contenido para mejorar sus productos.|Im kostenlosen Tarif kann Google Inhalte zur Produktverbesserung nutzen.|無料枠では Google が製品改善にコンテンツを使用する場合があります。|Dans l’offre gratuite, Google peut utiliser le contenu pour améliorer ses produits.|На бесплатном тарифе Google может использовать данные для улучшения продуктов.|Nel piano gratuito Google può usare i contenuti per migliorare i prodotti.|In het gratis abonnement mag Google inhoud gebruiken om producten te verbeteren.|W bezpłatnej wersji Google może użyć treści do ulepszania produktów.|Google ücretsiz planda içeriği ürün geliştirmek için kullanabilir.|Pada paket gratis, Google dapat memakai konten untuk meningkatkan produknya.|在免费层级，Google 可能使用内容来改进产品。|در طرح رایگان، گوگل ممکن است از محتوا برای بهبود محصولات استفاده کند.|V bezplatné verzi může Google použít obsah ke zlepšení produktů.',
 manual:'Envio manual|Manual handoff|Envío manual|Manuelle Übergabe|手動送信|Envoi manuel|Ручная отправка|Invio manuale|Handmatig verzenden|Wysyłanie ręczne|Manuel gönderim|Kirim manual|手动发送|ارسال دستی|Ruční odeslání',
 protocol:'Formato da resposta|Response format|Formato de respuesta|Antwortformat|応答形式|Format de réponse|Формат ответа|Formato della risposta|Antwoordformaat|Format odpowiedzi|Yanıt biçimi|Format respons|响应格式|قالب پاسخ|Formát odpovědi',
 reference:'Guia oficial|Official guide|Guía oficial|Offizieller Leitfaden|公式ガイド|Guide officiel|Официальное руководство|Guida ufficiale|Officiële gids|Oficjalny przewodnik|Resmî kılavuz|Panduan resmi|官方指南|راهنمای رسمی|Oficiální příručka',
}
const dictionary=Object.fromEntries(Object.entries(copy).map(([k,v])=>[k,v.split('|')])) as Record<keyof typeof copy,string[]>
export function label(k:keyof typeof copy,locale:Locale=lang){
 return dictionary[k][translated.findIndex(code=>code===locale)+1]
}
const refs={
 codex:['codex exec','JSONL · JSON Schema','https://learn.chatgpt.com/docs/non-interactive-mode'],
 'claude-code':['claude -p','JSON Schema','https://code.claude.com/docs/en/headless'],
 'grok-build':['grok agent stdio','ACP · JSON','https://docs.grok.com/build/cli/headless-scripting'],
 antigravity:['agy','stream-json · JSON','https://antigravity.google/docs/cli/overview'],
 openai:['OpenAI Responses','JSON Schema','https://developers.openai.com/api/docs/guides/structured-outputs/'],
 anthropic:['Anthropic Messages','JSON Schema','https://platform.claude.com/docs/en/build-with-claude/structured-outputs'],
 xai:['xAI Responses','JSON Schema','https://docs.grok.com/developers/model-capabilities/text/structured-outputs'],
 gemini:['Google generateContent','JSON Schema','https://ai.google.dev/gemini-api/docs/structured-output']
} as const
export function linkState(route:Exclude<Route,'demo'>,chat:Chat,detected:boolean,tested:boolean){
 const manual=route==='manual'
 const ref=manual?[families[chat].chat,'JSON','']:refs[route]
 const name=manual?label('manual'):tested?label('tested'):isCli(route)&&detected?label('local'):label('docs')
 const note=manual||tested?'':label('pending')
 return `<details class="linkState"><summary><span>${icon(tested?'circle-check':manual?'messages-square':'book-open',17)}${name}</span>${note?'<small>'+note+'</small>':''}</summary>
 <div><div class="powers">
   <div>${icon('file-text',17)}<span><b>${tr('Texto')}</b>${tr('Estudo, criação e revisão')}</span></div>
   <div>${icon('search',17)}<span><b>${tr('Fontes do estudo')}</b>${tr('Web, respostas e anexos')}</span></div>
   <div>${icon('image',17)}<span><b>${tr('Imagens')}</b>${tr('Configuração à parte')}</span></div>
 </div>
 <p><bdi>${ref[0]}</bdi> · ${label('protocol')} · <bdi>${ref[1]}</bdi></p>
 ${manual?'':`<p>${label('limits')} · <bdi>${isCli(route)?'250 kB':'550 kB · 8 192 tokens'}</bdi>. ${label('context')}</p>`}
 <p>${label('localOnly')}</p>
 ${manual?'':`<p>${label('resume')}</p>`}
 ${!manual?`<a href="${ref[2]}" target="_blank" rel="noreferrer">${label('reference')} ${icon('arrow-up-right',14)}</a>`:''}</div></details>
 ${isApi(route)&&route==='gemini'?`<small class="dataNotice">${label('privacy')}</small>`:''}`
}
