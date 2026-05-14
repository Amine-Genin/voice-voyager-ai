A grosse mise à jour. Je propose de découper en 4 chantiers et de tout brancher sur Lovable Cloud (Supabase Realtime) pour le multijoueur en temps réel.

## 1. Séparation Parent / Enfant

**Nouvelle page d'accueil `/`** = écran de choix avec 2 grosses cartes :
- "Je suis un enfant" → `/enfant` (le hub ludique actuel, renommé)
- "Espace parents" → `/parents/auth` puis `/parents` (dashboard)

**Démarrage enfant `/enfant`** : reprend l'index actuel (mascotte Foxy, choix prénom, accès aux activités). On y ajoute un bouton "Jouer contre un ami" et "Duel sortilèges".

**Espace parents `/parents/*`** :
- `/parents/auth` : inscription / connexion (email + mot de passe + Google) — vraie auth Supabase, pas un simple localStorage. Profil parent stocké dans `profiles`.
- `/parents` (protégé) : dashboard avec progression de l'enfant (sessions, étoiles, niveau), désormais lue depuis la BDD (plus seulement localStorage), graphique 7 jours, liste des amis ajoutés par code, gestion du prénom enfant.
- Code d'invitation (6 chiffres) généré par l'enfant pour que les parents le rattachent à leur compte.

## 2. Backend (Lovable Cloud)

Nouvelles tables :
- `profiles` (id, role: parent|child, display_name, child_code, parent_id, stars, level)
- `sessions` (id, user_id, type, score, duration_sec, detail, created_at) — remplace localStorage
- `friendships` (id, user_id, friend_id, status: pending|accepted)
- `match_rooms` (id, game_type: pronunciation|spell_duel, host_id, guest_id, status: waiting|playing|finished, current_word, host_score, guest_score, host_hp, guest_hp, winner_id, created_at)
- `match_events` (id, room_id, user_id, type, payload jsonb, created_at) — pour synchroniser les actions en temps réel

RLS strict : chacun voit son profil + celui de son enfant rattaché ; un joueur voit seulement les rooms où il est host ou guest.

Realtime activé sur `match_rooms` et `match_events`.

Trigger `handle_new_user` pour auto-créer un profil parent à l'inscription.

## 3. Jeu 1v1 — Duel de prononciation `/duel`

- Lobby `/duel` : bouton "Match aléatoire" (matchmaking : rejoint la 1ère room en `waiting`, sinon en crée une) + champ "Code ami" (6 chiffres) pour rejoindre directement.
- Salle `/duel/$roomId` : 
  - Décompte 3-2-1
  - Mot affiché en grand identique aux 2 joueurs
  - Chacun appuie sur le micro et essaie de prononcer le plus vite + le plus précis
  - Score = (similarité × 100) bonus -temps. Premier à 5 mots ou meilleur score sur 10 mots gagne.
  - Synchro via canal Supabase Realtime (broadcast + Postgres changes sur `match_events`).
- À la fin : étoiles + session enregistrée, retour lobby.

## 4. Jeu Sortilèges `/sortileges` (style Witcher / Harry Potter)

Même flux de matchmaking que le duel.
- Chaque joueur a 100 PV affichés.
- À tour de rôle (timer 8 s), un sortilège apparaît : *"Lumos"*, *"Abracadabra"*, *"Expelliarmus"*, *"Fulgura"*, *"Petrificus"*, etc. (mots difficiles à articuler, niveau adaptatif).
- Le joueur doit le prononcer correctement (similarité ≥ 0.75) pour infliger des dégâts (10–25 selon longueur du sort). Sort raté = 0 dégât + le joueur subit 5 PV de "retour de magie".
- Animations CSS : éclair, secousse, flash de couleur quand un sort touche.
- Premier à 0 PV perd. Le gagnant gagne des étoiles bonus.

## 5. Détails techniques (section technique)

- Server functions `createServerFn` :
  - `createMatchRoom`, `joinRandomMatch`, `joinByCode`, `submitWordAttempt`, `castSpell`, `endMatch`, `linkChildToParent`, `requestFriend`, `acceptFriend`.
- Toutes protégées par `requireSupabaseAuth` sauf flow enfant (qui peut jouer en anonyme via `signInAnonymously` géré côté Supabase, lié ensuite au parent via `child_code`). Anonymous sign-in autorisé ici uniquement parce que les enfants n'ont pas d'email — exception explicite à la règle "no anonymous signups".
- Matchmaking : SELECT … FOR UPDATE SKIP LOCKED côté server function pour éviter qu'un même `waiting` soit pris 2 fois.
- Reconnaissance vocale : on garde `src/lib/speech.ts` (Web Speech API). Mots du sortilège pré-listés avec phonétique attendue.
- Migration des sessions : double écriture pendant la transition (localStorage + DB) pour ne pas perdre les progrès actuels.
- Auth Google activée via `configure_social_auth`.

## 6. Hors scope (ce que je ne fais PAS)

- Pas de WebRTC vidéo/audio entre joueurs (juste synchro de scores et de mots — chacun parle dans son micro). Ajoutable plus tard si tu veux entendre l'autre.
- Pas de classement global / ligues.
- Pas de modération chat.

Confirme et je lance la migration BDD + l'implémentation. Si tu veux qu'on entende vraiment l'autre joueur en live (WebRTC), dis-le maintenant, c'est un chantier en plus.