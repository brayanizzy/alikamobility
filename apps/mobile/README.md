# 📱 Alika Mobility — Mobile App (Phase 2)

> **Status:** Not yet implemented. This directory is reserved for the Flutter mobile application.

## Planned Features

The mobile app will serve taximen collectors and field agents who operate offline:

- **Offline-first payments** — Record daily fees without internet, sync when connected
- **QR code scanning** — Quick taximen identification
- **Receipt generation** — Print or share digital receipts
- **Sync queue management** — Track pending/conflicted sync operations
- **Role-based access** — Collectors see only what they need

## Tech Stack (Planned)

- **Flutter** 3.x (cross-platform: Android + iOS)
- **Riverpod** for state management
- **Drift** (SQLite) for local offline storage
- **Supabase** client for cloud sync
- **flutter_local_notifications** for alerts

## Getting Started (when ready)

```bash
cd apps/mobile
flutter create . --org com.alikamobility
flutter pub add supabase_flutter riverpod drift flutter_local_notifications
flutter run
```

## Architecture

```
mobile/
├── lib/
│   ├── main.dart
│   ├── core/          # Theme, constants, DI
│   ├── features/      # Feature modules (payments, taximen, sync)
│   ├── data/          # Repositories, local DB, API
│   └── presentation/  # Screens, widgets
├── assets/
└── test/
```

---

*Built for the taximen of Bunia, Ituri — RDC 🇨🇩*
