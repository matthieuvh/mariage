# La Dolce Vita — Application de mariage

Application web collaborative pour organiser le mariage de Matthieu et Stéphanie.  
Thème : italien / Toscane · Réception en jardin · Belgique

## Stack technique

- **Frontend** : React 18 + TypeScript + Vite + TailwindCSS (PWA)
- **Backend** : Supabase (PostgreSQL, Auth, Storage, Realtime, Edge Functions)
- **Déploiement** : GitHub Pages (auto via GitHub Actions)
- **IA** : OpenAI GPT-4o via Edge Functions sécurisées

**URL de production** : `https://matthieuvh.github.io/mariage/`

---

## Installation et déploiement

### 1. Prérequis

- Node.js 20+
- Supabase CLI : `npm install -g supabase`
- Compte GitHub avec accès au repo `matthieuvh/mariage`

### 2. Créer le projet Supabase

```bash
supabase login
supabase projects create mariage-dolce-vita --region eu-west-3 --org-id <VOTRE_ORG_ID>
```

Notez les valeurs retournées : `Project URL` et `anon key`.

### 3. Variables d'environnement

```bash
cp .env.example .env.local
# Editez .env.local avec vos vraies clés Supabase
```

### 4. Appliquer les migrations

```bash
supabase link --project-ref <PROJECT_REF>
supabase db push
```

### 5. Déployer les Edge Functions

```bash
supabase functions deploy ai-chat
supabase functions deploy analyze-pdf
supabase functions deploy web-search
supabase functions deploy apply-proposal
```

### 6. Configurer les secrets Edge Functions

```bash
supabase secrets set OPENAI_API_KEY=sk-...
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

### 7. Créer les deux comptes utilisateurs

Dans le dashboard Supabase > Authentication > Users > Invite user :
- Matthieu : mvanheer@tsc-experts.com
- Stéphanie : [son adresse email]

> Important : ne pas activer l'inscription ouverte. Dans Authentication > Settings > désactiver "Enable Sign Ups".

### 8. Configurer GitHub Actions

Dans GitHub > Settings > Secrets and variables > Actions > New repository secret :
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Dans GitHub > Settings > Pages > Source: **GitHub Actions**.

### 9. Développement local

```bash
npm install
cp .env.example .env.local   # puis remplir les clés
npm run dev
```

---

## Sécurité

- RLS activée sur toutes les tables — aucune donnée accessible sans membership vérifié
- Clés secrètes jamais dans le build frontend ni dans GitHub
- Storage privé avec URLs signées courtes
- Edge Functions vérifient JWT + membership avant toute opération
- Aucune donnée personnelle (allergies, liste d'invités) transmise à l'IA ou à la recherche web

## Modules

| Module | Description |
|---|---|
| Tableau de bord | Compte à rebours, budget synthèse, invités, tâches prioritaires |
| Budget | CRUD postes + paiements, totaux sans double comptage, export CSV |
| Prestataires | CRUD, devis, comparaison, historique |
| Achats & locations | CRUD, filtres, export CSV |
| Planning | Tâches + sous-tâches, vue calendrier, programme jour J |
| Invités | CRUD, RSVP, import/export CSV, régimes (accès protégé) |
| Plan de table | Affectation invités, 2 tables configurable, vue visuelle |
| Inspirations | Galerie privée, upload photo/PDF, favoris |
| Recherche globale | Full-text multi-modules, liens directs |
| Assistant IA | Chat partagé/privé, analyse devis PDF, recherche web sourcée |

## Architecture

```
src/
├── components/     # Composants réutilisables
│   ├── ui/        # Composants de base (Button, Input, Modal...)
│   ├── layout/    # Layout, Sidebar, Navigation
│   └── [module]/  # Composants par fonctionnalité
├── pages/         # Pages principales
├── hooks/         # Hooks React personnalisés
├── stores/        # État global (Zustand)
├── lib/           # Utilitaires et clients
└── types/         # Types TypeScript

supabase/
├── migrations/    # Migrations SQL versionnées
└── functions/     # Edge Functions Deno (IA, PDF, recherche web)
```
