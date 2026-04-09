# Personel Takip Yazılımı

Next.js 14 App Router + Prisma + Supabase Postgres tabanlı, daisyUI + Tremor ile hazırlanmış full-stack personel görev takip uygulaması.

## Özellikler

- **Rol tabanlı erişim:** Owner (yönetici) ve Employee (personel) rolleri
- **Görev akışı:** `pending → in_progress → submitted → approved / rejected`
- **Dashboard:** Tremor ile KPI kartları, grafikler, trend analizi
- **Gerçek zamanlı bildirimler:** Topbar'da otomatik yenilenen bildirim merkezi
- **Denetim kaydı:** Tüm kritik işlemler otomatik loglanır
- **Karanlık/açık tema:** daisyUI (corporate / dark)

---

## Kurulum

### 1. Repoyu klonlayın

```bash
git clone <repo-url>
cd personel-takip
```

### 2. Bağımlılıkları yükleyin

```bash
npm install
```

### 3. Ortam değişkenlerini ayarlayın

`.env.example` dosyasını kopyalayın:

```bash
cp .env.example .env.local
```

`.env.local` içindeki değerleri doldurun:

```env
# Supabase > Settings > Database > Connection string
DATABASE_URL="postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres"

# next-auth veya cookie secret (herhangi bir rastgele string)
NEXTAUTH_SECRET="<en-az-32-karakter-rastgele-string>"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### 4. Prisma client oluşturun ve veritabanını migrate edin

```bash
npx prisma generate
npx prisma migrate dev --name init
```

### 5. Örnek veri yükleyin

```bash
npm run db:seed
```

Seed verisi şunları oluşturur:
- 1 yönetici hesabı
- 3 personel hesabı
- 7 örnek görev (farklı durum ve önceliklerde)
- Durum geçmişleri, yorumlar, denetim kayıtları, bildirimler

### 6. Geliştirme sunucusunu başlatın

```bash
npm run dev
```

Uygulama [http://localhost:3000](http://localhost:3000) adresinde çalışır.

---

## Test Kullanıcıları

| Rol | Email | Şifre |
|-----|-------|-------|
| Yönetici | owner@firma.com | owner123 |
| Personel | mehmet@firma.com | employee123 |
| Personel | ayse@firma.com | employee123 |
| Personel | fatma@firma.com | employee123 |

---

## Komutlar

| Komut | Açıklama |
|-------|----------|
| `npm run dev` | Geliştirme sunucusu |
| `npm run build` | Production build |
| `npm run db:migrate` | Yeni migration oluştur |
| `npm run db:seed` | Örnek veri yükle |
| `npm run db:studio` | Prisma Studio aç |

---

## Proje Yapısı

```
src/
├── app/
│   ├── (auth)/login/        # Giriş sayfası
│   ├── api/                 # API route'ları
│   │   ├── auth/            # login, logout, me, change-password
│   │   ├── tasks/           # CRUD + submit/approve/reject
│   │   ├── users/           # Kullanıcı yönetimi
│   │   ├── notifications/   # Bildirimler
│   │   └── audit-logs/      # Denetim kayıtları
│   ├── owner/               # Yönetici sayfaları
│   │   ├── dashboard/       # Tremor dashboard
│   │   ├── tasks/           # Görev listesi, detay, yeni, düzenle
│   │   ├── completed/       # Onay bekleyen / onaylanan / reddedilen
│   │   ├── users/           # Kullanıcı yönetimi
│   │   └── audit-logs/      # İşlem kayıtları
│   └── employee/            # Personel sayfaları
│       ├── tasks/           # Görev listesi + detay
│       └── profile/         # Profil + şifre değiştir
├── components/
│   ├── layout/              # Sidebar, Topbar
│   ├── ui/                  # Badge, Modal, Loading, EmptyState
│   └── providers.tsx        # QueryClient + ThemeProvider + Toast
├── lib/
│   ├── auth/                # session, password, getCurrentUser
│   ├── api/                 # API helpers, audit log, notifications
│   ├── db/                  # Prisma client singleton
│   └── utils/               # cn, formatDate, isOverdue, vb.
└── types/                   # TypeScript tip tanımları
```

---

## Teknoloji Yığını

| Katman | Teknoloji |
|--------|-----------|
| Framework | Next.js 14 App Router |
| Dil | TypeScript |
| Veritabanı | Supabase PostgreSQL |
| ORM | Prisma 5 |
| Auth | Özel (bcryptjs + crypto + httpOnly cookie) |
| Stil | Tailwind CSS + daisyUI |
| Grafikler | @tremor/react |
| Tablo | @tanstack/react-table |
| Server State | @tanstack/react-query |
| Form | react-hook-form + zod |
| Tema | next-themes |
