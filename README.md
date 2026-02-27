# vocal-agent-fr-frontend 🎙️

Premium real-time frontend for the French Vocal Agent.

## Features
- **Configurateur Premium** : Choisissez le genre de la voix, la personnalité et le scénario avec une interface glassmorphic élégante.
- **Conversation Live** : Interaction vocale temps-réel avec visualiseur d'onde pulsé.
- **Low Latency** : Optimisé pour une latence minimale via WebSocket et traitement audio brut (PCM).
- **Design State-of-the-Art** : Mode sombre profond, animations fluides (Framer Motion) et effets de flou sophistiqués.

## Stack Technique
- **Framework** : Next.js 14+ (App Router)
- **Styling** : Tailwind CSS
- **Animations** : Framer Motion
- **Icons** : Lucide React
- **State** : Zustand

## Installation

```bash
# Dans le dossier vocal-agent-fr-frontend
npm install
```

## Utilisation

1. Assurez-vous que le backend est lancé (`docker compose up -d` dans le dossier backend).
2. Lancez le frontend :
   ```bash
   npm run dev
   ```
3. Ouvrez [http://localhost:3000](http://localhost:3000).

## Configuration
Si votre backend n'est pas sur `localhost:8765`, créez un fichier `.env.local` :
```env
NEXT_PUBLIC_BACKEND_URL=http://votre-ip:8765
NEXT_PUBLIC_WS_URL=ws://votre-ip:8765/ws
```
