# MAMINA-Khatma — v2.4.0

Application web de khatma du Coran en 30 jours (rawaya Warsh 'an Nafi', mushaf KFGQPC, 604 pages, 20 pages par jour).

Production : https://mamina-khatma.vercel.app

## v2.19.0 — 14/12/2026 (phase 1 du lot du 14/12)
- Moteur de pages imprimées (15 lignes) extrait dans `pagelayout.js`, partagé par le lecteur et le Hifz. Largeur des numéros d'âya cerclés (police Scheherazade, iPhone) prise en compte.
- Lecteur : trois affichages (pages imprimées, grande police, continu), défilement ou glissement page par page (flèches latérales), encre unique, loupe à deux doigts (×2,2, déplaçable, fermeture ×).
- Barre inférieure : › page précédente, n° de page / 604, ‹ page suivante, « عرض », 👁 test (révélation au doigt), ☰ menu (marque, « اسمع وكرّر » la page, juz, hizb, sourates).
- Reprise de lecture par âya : la position enregistre l'âya en haut de l'écran ; le bouton indique sourate, âya et page, et la reprise place cette âya en haut et la surligne.
- Barre d'outils du lecteur : tient à 320 px (le bouton de gauche n'est plus coupé).
- Paramètres : sections « المظهر » (automatique, jour, nuit) et « عرض المصحف ».
- Mode nuit de toute l'application : `theme-dark.css` généré par `tools/gen_dark.py` (+ `tools/dark_manual.css`) ; à régénérer après toute modification des feuilles.

## v2.18.0 — 13/12/2026
- En-tête : l'image (minaret, palmier) descend avec la barre d'état (application installée sur iPhone) ; sur écran étroit, les icônes restent dans l'espace entre le palmier et le minaret.
- Carte de la date : plus d'action au toucher. Carte « التقويم الهجري » : prochaine occasion seule, complète, sans troncature. Réglage de la date conservé dans les paramètres.
- Carte des horaires de prière : en-tête sur deux lignes (« … بعد » et réveil du Fajr entiers).
- Contrôle automatique : aucun texte tronqué ni débordement sur la page d'accueil de 320 à 1280 px, avec et sans barre d'état simulée.
- Mushaf : lecture continue (📜 متصلة) en plein écran, bouton de bord pour les réglages.
- Adhkar et doua : lecture continue sans source ni séparateurs ; le nombre de répétitions reste en petit.
- Hifz : segment affiché dans sa page de 15 lignes (début et fin de chaque âya sur leurs lignes KFGQPC ; coupures internes estimées par programmation dynamique sur la largeur des mots). Âya récitée surlignée, plein écran, bouton de bord. Mode test : âyas voilées, révélées au passage du doigt. Contrôle : 604 pages composées, 114 titres, 113 basmalas.

## v2.17.0 — 13/12/2026
- Nouvelle icône (emblème hexagonal vert et or, livre ouvert, croissant) ; nom sur l'écran d'accueil : « ختمة مامين ». Anciennes icônes archivées hors dépôt.
- Mushaf : en-tête de chaque page (sourate, juz, hizb avec quart) — table `data/pagemeta.json` générée depuis quran-meta 7.1.0 (MIT, Warsh), contrôlée contre KFGQPC warshData_v10 : 0 écart de page, 0 écart de juz.
- Recherche dans le texte coranique (squelette consonantique, insensible aux voyelles, alifs et hamzas ; variante الصلاة/الصلوة).
- Réveil intelligent du Fajr (`fajr.js`) : décalage avant/après l'adhan, répétitions, intervalle, son, répétition différée, mode nuit, fichier ICS 30 jours, conseil pour l'alarme « Horloge ».
- Carte « التقويم الهجري » avec la prochaine occasion et le compte à rebours.
- Icônes d'en-tête agrandies et réparties ; pastille du nombre de ختمات visible.
- Numéro de version (paramètres, « عن التطبيق ») et bouton « التحقق من التحديث ».
- « عن التطبيق » réécrit : six familles, 29 fonctions, sept volets d'emploi, sources mises à jour.

## Fonctions
- Wird du jour validé par un seul bouton (« تمّ ورد اليوم »), compatible avec les données de la v1.
- Date hégirienne (calendrier Umm al-Qura, repli arithmétique) avec réglage ±3 jours.
- Lecteur Warsh hors connexion : signets, reprise de lecture, défilement automatique, mode nuit, écran maintenu allumé, index des sourates et des juz', accès direct à une page.
- Archives des khatmas, jours manqués, série de jours, sauvegarde et restauration.
- Adhkar du matin et du soir avec compteur par dhikr (progression enregistrée, remise à zéro quotidienne).
- Douas ma'thour : les 131 autres chapitres de Hisn al-Muslim, recherche, filtres, favoris, copie.
- Doua jami' : 21 douas prophétiques de Hisn al-Muslim enchaînées, chacune avec sa référence.
- Misbaha : dhikr prédéfinis ou personnels, objectif (33, 100…), annulation, totaux, vibration.
- Nouvelle interface (onglets, polices Tajawal et Amiri, icônes SVG, nouvelle icône d'application).

## Données
Stockées dans le navigateur (localStorage), clés de la v1 conservées : `completed_pages`, `cycle_start`, `archived_khatmas`, `hijri_offset`.

## Sources
Texte et police Warsh : King Fahd Glorious Quran Printing Complex (KFGQPC), via thetruetruth/quran-data-kfgqpc (commit 281dbbe), servis par jsDelivr.

Adhkar et douas : حصن المسلم, Dr Sa'id ibn Ali ibn Wahf al-Qahtani ; transcription JSON Abdellah SELLAM (MIT), asellam/HisnElMuslim@872764c (licence dans public/data). Adhkar du matin et du soir recoupés avec Seen-Arabic/Morning-And-Evening-Adhkar-DB (MIT).

Polices : Amiri et Tajawal (SIL OFL 1.1, licences dans public/fonts).

## Construction
`npm install && npm run build` (Vite ; fichiers statiques dans `public/`).

## Versions
- `v1-original` : version React d'origine (étiquette git).
- `v2.1.0` : lecteur Warsh, date hégirienne.
- `v2.2.0` : adhkar, douas, misbaha, nouvelle interface.
- `v2.3.0` : onglet الأذكار unifié (matin, soir, doua jami', douas), onglet المصحف, audio des adhkar (hisnmuslim.com, lecture de Hamad al-Duraihim, 280 entrées sur 302), misbaha déplaçable, redimensionnable et plein écran, nouvelle grille des jours.
- `v2.4.0` : onglet الحفظ (plan quotidien par versets ou pages, portions manuelles datées, lecture, masquage pour s'auto-tester, compteur de répétitions, enregistrement de sa voix et écoute répétée, révision) ; déplacement vertical du bouton de misbaha corrigé.

Pr Ahmed El Heiba Mamina

## v2.5.0 (13/12/2026)
- Adhkar : bascule matin → soir à l'heure du ‘asr calculée pour Nouakchott (avant : 14 h fixe).
- Hifz : écoute verset par verset de deux récitateurs Warsh (Yassin al-Jazairi, Abdul-Basit) depuis everyayah.com, répétition de chaque verset (1–10×) et de tout le passage ; bouton ▶ par verset.
- Table `data/warsh2hafs.json` : correspondance compte de Warsh (madani dernier) → compte koufi, construite à partir des données de quran-ws/qiraat-ayah-map (CC BY 4.0) ; 114/114 sourates conformes au décompte KFGQPC Warsh v10 (6214 versets) ; 6203/6214 fins de verset concordantes, les 11 écarts étant des variantes de lecture (يعملون/تعملون…).
- Lisibilité du texte coranique : interligne augmenté (lecteur 2,45 ; hifz 2,7, taille 32 px) pour séparer les voyelles des lignes voisines.
- « عن التطبيق » : présentation, mode d'emploi, installation, sources, texte de partage (WhatsApp / partage natif).

## v2.6.0 (13/12/2026)
- Tajwid au toucher (hifz) : `tajweed.js` déduit les règles des signes de ḍabṭ du texte KFGQPC Warsh v10 (nun sakina et tanwin, mim sakina, ghunna, qalqala, lam de l'article, madd muttaṣil/munfaṣil/lāzim/badal/līn, naql, taqlīl, ibdāl, tashīl, taghlīẓ al-lām, lafẓ al-jalāla, ṣila). Étiqueté expérimental.
- Tasmee' expérimental : reconnaissance sur l'appareil (transformers.js 3.8.1, modèle iqbalaesthetic/Basira = ONNX de tarteel-ai/whisper-base-ar-quran, Apache-2.0, révision 314f3d7), alignement mot à mot tolérant aux différences de rasm et de hamza ; signale mots omis (rouge) ou différents (orange).
- Le service worker ne supprime plus que ses propres caches (`mk-*`) : le modèle téléchargé est conservé lors des mises à jour.

## v2.7.0 (13/12/2026)
- Tasmee' : rééchantillonnage en JavaScript (sans OfflineAudioContext), étapes affichées, contrôle de l'enregistrement (vide, trop court, silencieux), délai de garde avec message explicite, un seul fil wasm, message si aucune parole reconnue.
- Hifz : « تكرار كل آية » et « تكرار المقطع كاملا » séparés ; « تكرار التسجيل » propre aux enregistrements.
- Hifz : enregistrement de la récitation du récitateur pour le passage (fichier unique, chaque verset répété) dans le téléphone, lisible hors connexion et en boucle.

## v2.8.0 (13/12/2026, aperçu)
- Signets nommés, liés à un verset (toucher un verset dans le lecteur), retour exact au verset (surbrillance) ; suppression déplacée dans « ✎ » et protégée par la saisie du mot « حذف ».
- Fiche du verset : tafsir au choix (al-Qurtubi par défaut, Ibn Juzay, Ibn Achour, al-Tabari, Ibn Kathir, al-Baghawi, al-Sa'di, al-Muyassar), source spa5k/tafsir_api figée au commit 311a038, correspondance Warsh→koufi.
- Import de sauvegarde tolérant (v2.7.1).
- Verrouillage facultatif (lock.js) : code d'au moins 4 caractères (chiffres ou lettres ; chiffres arabes-indiens acceptés), créé/changé/retiré dans Réglages (ancien code exigé) ; empreinte SHA-256 salée seulement ; écran au lancement et après 1 min hors de l'application ; indice après 3 échecs ; attente de 30 s après 5 échecs ; non inclus dans la sauvegarde.

## v2.9.0 (13/12/2026, aperçu) — design « C » choisi par Pr Ahmed
- Accueil clair : en-tête sur une ligne (« ختمة مامين »), date hégirienne en pastille verte compacte, carte du ward avec anneau de progression, onglets « الأيام / الأجزاء / الإحصاء » (mémorisés), cartes de jours sur deux colonnes (n°, pages, sourate de début, pastille d'état, barre de progression), vue des 30 ajza' avec pourcentage lu, barre d'onglets blanche.
- Anciennes règles de grille neutralisées par `:not(.dgrid)` (conservées dans theme.css).
- Signets « suiveurs » : en enregistrant une position, on choisit soit une nouvelle marque nommée, soit une marque existante (ex. « ختمة الحفظ ») qui avance à cet endroit ; la position précédente est gardée et peut être rétablie depuis ✎.
- Suivi automatique de la lecture : une page est comptée lue si elle est restée affichée au moins 4 s puis a été dépassée (ou si la fin du ward est atteinte) ; « جزئي » = pages lues sans le ward complet ; ward complet = toutes ses pages lues → coché automatiquement (annulable). Pages lues stockées dans `mk_read` (incluses dans la sauvegarde, remises à zéro avec la dorure).
- v2.9.1 : en-tête « désert mauritanien » (décor SVG dessiné pour l'application : mosquée à minaret carré et murs crénelés, palmier dattier) ; badge en arc de mihrab ; titre en Scheherazade New 700 (SIL, OFL — fichier fontsource non modifié, `public/fonts/`), jamais tronqué (vérifié à 360, 375 et 390 px) ; carte de date à filet doré, séparateur et icônes ; ciel simple sur les autres onglets.
- v2.9.2 : retour à la base du design C (à la demande de Pr Ahmed, l'en-tête « désert » v2.9.1 est retiré) ; conservés : titre complet en Scheherazade New, badge mihrab (avec reflet), carte de date à filet doré ; nouveaux : boutons d'en-tête en joyaux verts brillants à filet doré, icônes des raccourcis en pièces d'or, barre d'onglets à tuiles avec onglet actif en relief lumineux, motif géométrique doré discret derrière l'en-tête.
- v2.9.3 : titre dimensionné selon la place réellement disponible (unités cqi), jamais recouvert par les boutons ; sous-titre sur deux lignes si nécessaire ; en dessous de 350 px (ou zoom Safari), boutons au-dessus et titre en pleine largeur. Vérifié à 430, 390, 375, 360, 339 et 320 px.
- v2.10.0 :
  - photo de la mosquée (tirée de la maquette ChatGPT de Pr Ahmed) derrière le nom et le badge, onglet الورد ;
  - l'anneau affiche la progression du ward (pages réellement lues) + ligne « الختمة X% » ;
  - barre « قرأت n من N صفحة » en direct dans le lecteur ;
  - verrou : invitation à créer un code (tous les 7 jours tant qu'il n'existe pas) ; actions sensibles protégées par le code (annulation d'un ward, nouvelle dorure, archivage, suppression d'une khatma ou d'un signet, restauration, date de début ; délai de grâce 60 s) ; délai de verrouillage au choix (immédiat, 1 min, 5 min) ;
  - misbaha : vibration iPhone (Safari 17.4+/iOS 18, interrupteur `<input switch>`), son « tambour + cloche » à l'objectif, réglages (vibration, son, petite pulsation à chaque compte, essai).
- v2.10.1 : l'anneau redevient celui de la khatma entière (demande de Pr Ahmed) ; barre « تقدّم الورد » avec % dans la carte du ward ; % visible dans la case d'un jour partiel ; progression liée à la page d'arrêt : rester ~3 s sur une page compte toutes les pages du ward jusqu'à elle (page 13 du jour 1 → 65 %), la dernière page coche le ward.
- v2.10.2 : la grande barre de la carte du ward devient « الالتزام بالخطة » (retard calculé sur les jours passés, en pages réellement lues : vert à jour ; or ≤ 1 jour ; orange ≤ 3 ; rouge clignotant au-delà ; lien « ابدأ الاستدراك ») ; la progression du jour reste dans le trait de chaque case ; code d’accès toujours facultatif, avec « لا أريد رمزا » pour ne plus être sollicité.
- v2.10.3 : « عن التطبيق » refondu (bandeau photo, pastilles, 10 atouts en grille avec pièces d'or, mode d'emploi en volets numérotés, installation, confidentialité, sources, partage) ; nom de l'auteur retiré de cette section (demande de Pr Ahmed) ; texte de partage mis à jour. Ancienne version archivée hors dépôt.
- v2.10.4 : photo de la mosquée de Chinguetti fournie par Pr Ahmed (sous sa responsabilité, 13/12/2026), nettoyée (icône retirée, débruitage), agrandie 1,5×, étalonnée, ciel prolongé vers le haut ; en-tête : minaret sous le titre, murs derrière la carte de date ; bandeau de « عن التطبيق » avec la même photo. L'image de la maquette ChatGPT est retirée (archivée hors dépôt).
- v2.10.5 : la photo de Chinguetti n'est plus collée telle quelle (demande de Pr Ahmed) : mosquée détourée (ciel retiré par segmentation + GrabCut), étalonnée, en WebP transparent (44 Ko), posée comme élément de décor sous le titre avec une lueur dorée ; le nom revient sur le fond crème à motif doré ; bandeau « عن التطبيق » vert à motif avec la mosquée en bas.
- v2.10.6 : palmier dattier (détouré de la maquette fournie par Pr Ahmed) ajouté à gauche, face au minaret, avec ombre au sol ; fichier décor versionné (?v=2.10.6). Note : v2.10.5 a été poussé en production le 13/12 à 16:40 par un « انشر » interrompu ensuite (signalé à Pr Ahmed).
- v2.11.0 : choix du « خط المصحف » (Scheherazade New — par défaut sur iPhone/iPad/Mac Safari, qui place mal les signes du خط مجمع الملك فهد ; Amiri Quran ; خط مجمع الملك فهد — par défaut ailleurs) dans le lecteur (bouton « خط ») et les réglages (avec aperçu) ; numéro de verset en médaillon doré pour Scheherazade et Amiri. Polices OFL non modifiées (fontsource).
- v2.11.1 : الإعدادات regroupées en 5 sections (المصحف والقراءة : police, taille du mushaf et du hifz, mode nuit ; المسبحة : taille, position, alertes ; التاريخ والدورة ; القفل ; النسخ الاحتياطي) ; carte de réglages retirée de la page de la misbaha et bouton « خط » retiré du lecteur ; hifz : compteur cumulatif par segment (aujourd'hui, total, séances, écoutes complètes du récitateur, date de début, annulation), badge 🔁 dans la liste, alerte à 100 répétitions sans mémorisation.
- v2.12.0 : hifz — chaque reprise complète du segment par le récitateur s'ajoute automatiquement au total cumulé (progression « اكتملت k من n » pendant l'écoute ; saisie manuelle « قرأته بنفسي » secondaire) ; misbaha — « المجموع التراكمي » par dhikr : objectif lointain (1 000 à 1 000 000 ou libre), barre de progression, reste, moyenne quotidienne, durée estimée, ajout manuel daté (et retrait protégé par le code), journal quotidien.
- v2.12.1 : le compteur cumulatif du hifz compte aussi chaque écoute complète d'un enregistrement (tilawa sauvegardée ou voix de l'utilisateur) — cause du défaut signalé (17:47) : seules les reprises du récitateur en ligne étaient comptées ; progression « اكتملت k من n » pour les enregistrements ; vitesse de lecture 0,5× à 2× (récitateur et enregistrements, hauteur de voix conservée), dans le dock et dans الإعدادات ; correction d'une variable masquée dans renderCnt.

## v2.13.0 — 13/12/2026
- الختمة لا تعود إلى اليوم 1 تلقائيا كل 30 يوما. اليوم الأول هو تاريخ البدء. بعد 30 يوما تبقى الأيام غير المقروءة تأخرا، ويُعرض «انتهت مدة الختمة منذ N يوما».
- «الدورة» صارت «الختمة» في الواجهة.
- في الإعدادات: يظهر التاريخ الهجري لبداية الختمة، ومعه أزرار «أول الشهر الهجري الحالي/الماضي».
- الختمة المحفوظة في السجل تُسمّى بشهر بدايتها.
- الأذكار الصوتية: كانت الرموز تحمل «3» زائدة (من «.mp3»)، مثلا 753 بدل 75، فأُصلحت 280 رمزا. وأُزيل رمز لم يُتحقق منه (تلقين المحتضر).
- أذكار خاصة يضيفها المستخدم إلى الصباح أو المساء أو كليهما أو الدعاء الجامع: النص، وعدد التكرار، والترتيب. تُحفظ في mk_adk_custom وتُضمّ إلى النسخة الاحتياطية.

## v2.14.0 — 13/12/2026
- ختمات متعددة، تُدار من الإعدادات (قسم «التاريخ والختمة»):
  - لكل ختمة اسم ومدة (1 إلى 365 يوما) وتاريخ بدء؛
  - تُقسَّم الصفحات الـ604 بالتساوي على مدة الختمة؛
  - الختمة الافتراضية (30 يوما) يبقى تقسيمها كما هو: 20 صفحة في اليوم، واليوم الثلاثون من 581 إلى 604.
- التخزين: الختمة النشطة تستعمل المفاتيح القديمة نفسها. الختمات الأخرى في mk_khatmas، ووصف الختمة النشطة في mk_kh_active، والمفتاحان كلاهما في النسخة الاحتياطية.
- تغيير مدة ختمة يحتفظ بالصفحات المقروءة، ويعيد حساب الأوراد المكتملة.
- في الصفحة الرئيسية شريط اختيار صغير، لا يظهر إلا إذا وُجدت أكثر من ختمة.

## v2.15.0 — 13/12/2026
- أوقات الصلاة على الصفحة الرئيسية، مع الصلاة القادمة والعدّ التنازلي. تُحسب بمكتبة adhan-js 4.4.6 (Batoul Apps، رخصة MIT، 15 كيلوبايت) بطريقة رابطة العالم الإسلامي.
  - تطابق التطبيق المرجعي في نواكشوط يوم 13/12/2026: الفجر 06:09، الشروق 07:26، الظهر 12:59، العصر 16:07، المغرب 18:30، العشاء 19:43، منتصف الليل 00:20، الثلث الأخير 02:16، القبلة 77°، والمسافة إلى الكعبة 5823 كم.
- التفاصيل: الليل، والقبلة مع بوصلة، والمعطيات.
  - طريقة الحساب: ست طرق للاختيار.
  - العصر: على قول الجمهور أو على المذهب الحنفي.
  - الموقع: نواكشوط، أو الموقع الحالي للهاتف.
- الأذان عند دخول الوقت، يُختار لكل صلاة. الملف يختاره المستخدم من هاتفه ويُحفظ في IndexedDB على جهازه، ولا يُدرج في التطبيق أي تسجيل للأذان. إن لم يُختر ملف تُسمع نغمة قصيرة.
  - حدّ تقني: لا يُسمع الأذان إلا والتطبيق مفتوح على الشاشة.
- أذكار الصباح والمساء تُبدَّل الآن بوقت العصر المحسوب بالمكتبة نفسها.

## v2.16.0 — 13/12/2026
- جذع النخلة في زخرفة الرأس: أُعيد بناء جزئه السفلي بسماكة الجزء العلوي نفسها (نحو 31 بكسل في صورة النخلة المقصوصة)، وأُخذ نسيجه من الجذع العلوي. حُفظت النسختان السابقتان في الأرشيف.
- أذان مدمج: أذان المسجد النبوي، تسجيل ejaz215 على Freesound، منشور في Wikimedia Commons برخصة CC BY 3.0.
  - يُنزَّل نسخة MP3 من Commons مرة واحدة، ثم يُحفظ في IndexedDB ويعمل دون اتصال.
  - يختار المستخدم صوت الأذان: أذان المسجد النبوي، أو ملف من هاتفه، أو نغمة قصيرة.
- التقويم الهجري:
  - تعديل التاريخ بأزرار من −2 إلى +2.
  - مواعيد قادمة مع عدّ الأيام: أول رمضان، عيد الفطر، يوم عرفة، عيد الأضحى، رأس السنة الهجرية، عاشوراء.
  - يُفتح من بطاقة التاريخ، ومن زر في الإعدادات.
- المصادر (في «عن التطبيق»): أُضيفت مكتبة adhan، وتسجيل الأذان، والتقويم الهجري، والخطوط.
- علامة الصلاة السريعة 📍:
  - لمسة واحدة في القارئ تحفظ الآية التي عند سطر القراءة.
  - زر عائم «↩ الموضع المحفوظ» يعيدك إليها بالموضع نفسه على الشاشة، ويوجد زر مثله في الصفحة الرئيسية.
  - تُحفظ في mk_pin، وتدخل في النسخة الاحتياطية.
