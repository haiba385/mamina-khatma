# MAMINA-Khatma — v2.4.0

Application web de khatma du Coran en 30 jours (rawaya Warsh 'an Nafi', mushaf KFGQPC, 604 pages, 20 pages par jour).

Production : https://mamina-khatma.vercel.app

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
