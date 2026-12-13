# MAMINA-Khatma — v2.1.0

Application web de khatma du Coran en 30 jours (rawaya Warsh 'an Nafi', mushaf KFGQPC, 604 pages, 20 pages par jour).

Production : https://mamina-khatma.vercel.app

## Fonctions
- Wird du jour validé par un seul bouton (« تمّ ورد اليوم »), compatible avec les données de la v1.
- Date hégirienne (calendrier Umm al-Qura, repli arithmétique) avec réglage ±3 jours.
- Lecteur Warsh hors connexion : signets, reprise de lecture, défilement automatique, mode nuit, écran maintenu allumé, index des sourates et des juz', accès direct à une page.
- Archives des khatmas, jours manqués, série de jours, sauvegarde et restauration.

## Données
Stockées dans le navigateur (localStorage), clés de la v1 conservées : `completed_pages`, `cycle_start`, `archived_khatmas`, `hijri_offset`.

## Sources
Texte et police Warsh : King Fahd Glorious Quran Printing Complex (KFGQPC), via thetruetruth/quran-data-kfgqpc (commit 281dbbe), servis par jsDelivr.

## Construction
`npm install && npm run build` (Vite ; fichiers statiques dans `public/`).

## Versions
- `v1-original` : version React d'origine (étiquette git).
- `v2.1.0` : version actuelle.

Pr Ahmed El Heiba Mamina
