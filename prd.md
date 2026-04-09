# PRD — Personel Takip Yazılımı

## 1. Ürün Adı

**Personel Takip Yazılımı**

## 2. Ürün Özeti

Bu proje, firma sahibinin beyaz yaka çalışanlarına görev atayabildiği, çalışanların yalnızca kendilerine atanmış görevleri görebildiği, tamamlanan görevlerin ise firma sahibi onayı sonrası resmi olarak tamamlanmış sayıldığı **full stack web tabanlı personel takip uygulamasıdır**.

Sistem basit bir görev listesi uygulaması değildir. Rol bazlı yetkilendirme, kullanıcı yönetimi, görev durum akışı, onay süreci, dashboard, raporlama, kayıt geçmişi ve güvenlik bileşenleriyle birlikte profesyonel bir iş yönetim sistemi olacaktır.

---

## 3. Amaç

Sistemin amacı:

* Firma sahibinin çalışanlarına görev atamasını sağlamak
* Tüm görevleri tek merkezden izlemek
* Görevlerin başlangıç ve bitiş tarihlerini yönetmek
* Personelin görev tamamlama bildirimi yapmasını sağlamak
* Firma sahibi onayı olmadan görevlerin tamamlanmış sayılmasını engellemek
* Personel operasyonunu dashboard ve tablolar üzerinden yönetilebilir hale getirmek

---

## 4. Kapsam

Bu proje bir **full stack Next.js web uygulaması** olarak geliştirilecektir.

### Kullanılacak teknolojiler

* **Framework:** Next.js (App Router)
* **Frontend:** React + TypeScript
* **Styling:** Tailwind CSS
* **UI component library:** daisyUI
* **Dashboard / chart library:** Tremor
* **Animasyon / özelleştirilebilir UI efektleri:** React Bits
* **Database:** Supabase Postgres
* **Authentication:** Custom auth (Supabase Auth kullanılmayacak)
* **ORM:** Prisma
* **Validation:** Zod
* **Forms:** React Hook Form
* **Data table:** TanStack Table
* **State / server state:** TanStack Query
* **Şifreleme:** bcrypt

---

## 5. Kritik Teknik Karar

**Supabase Auth kesinlikle kullanılmayacaktır.**

Login sistemi uygulamanın kendi backend yapısı içinde çalışacaktır.

Doğru yaklaşım:

* `users` tablosu
* `sessions` tablosu
* bcrypt ile şifre hashleme
* httpOnly cookie ile session yönetimi
* backend tarafında yetki kontrolü
* rol bazlı route koruması

Supabase bu projede sadece **database sağlayıcısı** olarak kullanılacaktır.

---

## 6. Kullanıcı Rolleri

## 6.1 Firma Sahibi (Owner)

Yetkileri:

* Dashboard görüntüleme
* Tüm görevleri görüntüleme
* Yeni görev oluşturma
* Görev düzenleme
* Görev silme / iptal etme
* Tamamlanan görevleri onaylama / reddetme
* Kullanıcı oluşturma
* Kullanıcı güncelleme
* Kullanıcıyı aktif / pasif yapma
* Rol yönetimi
* Audit log görüntüleme

## 6.2 Personel (Employee)

Yetkileri:

* Sadece kendisine atanmış görevleri görüntüleme
* Görev detaylarını görüntüleme
* Görevi tamamlandı olarak işaretleme
* Tamamlanma zamanı girme
* Kendi profilini görüntüleme
* Şifresini değiştirme

---

## 7. Temel İş Kuralları

1. Sadece **owner** görev oluşturabilir.
2. Sadece **owner** kullanıcı yönetimi yapabilir.
3. Employee yalnızca kendi görevlerini görebilir.
4. Employee görevi tamamladığında görev doğrudan bitmiş sayılmaz.
5. Employee görevi tamamladığında durum **submitted** olur.
6. Owner onay verirse görev **approved** olur.
7. Owner reddederse görev **rejected** olur.
8. Owner onayı olmadan görev, “biten görevler” ekranına geçmez.
9. Pasif kullanıcı sisteme giriş yapamaz.
10. Soft delete uygulanacaktır.
11. Süresi geçen ama tamamlanmamış görevler gecikmiş olarak işaretlenecektir.

---

## 8. Görev Durumları

Görevler aşağıdaki durumlardan geçer:

* `pending` → oluşturuldu
* `in_progress` → üzerinde çalışılıyor
* `submitted` → personel tamamladı, onay bekliyor
* `approved` → owner onayladı, resmi olarak tamamlandı
* `rejected` → owner reddetti
* `cancelled` → görev iptal edildi

Ek iş kuralı:

* `overdue` ayrı fiziksel status olarak tutulmak zorunda değildir; `due_at` tarihine göre türetilmiş görünüm olarak da hesaplanabilir.

---

## 9. Öncelik Seviyeleri

* `low`
* `medium`
* `high`
* `critical`

Sıralama mantığı:

1. critical
2. high
3. medium
4. low

Aynı öncelikte olan görevlerde:

* Bitiş tarihi daha yakın olan daha üstte görünür
* Gecikenler ayrıca öne çıkarılabilir

---

## 10. Sayfalar

# 10.1 Ortak Sayfa

### Login

Amaç: kullanıcıların sisteme giriş yapması

Alanlar:

* Email veya kullanıcı adı
* Şifre

Kurallar:

* Login backend üzerinden doğrulanır
* Şifreler bcrypt hash üzerinden kontrol edilir
* Başarılı girişte session oluşturulur
* Session güvenli cookie ile tutulur

---

# 10.2 Owner Paneli

## A. Dashboard

Firma sahibinin ana ekranıdır.

Gösterilecek alanlar:

* Toplam açık görev sayısı
* Onay bekleyen görev sayısı
* Geciken görev sayısı
* Kritik öncelikli görev sayısı
* Bugün başlayacak görevler
* Bu hafta bitecek görevler
* Önem sırasına göre açık görev listesi
* Personele göre görev dağılımı grafiği
* Duruma göre görev dağılımı grafiği
* Haftalık tamamlanan görev trendi
* Son aktiviteler

## B. Yapılacak Görevler Sayfası

Tablo görünümünde tüm aktif görevler gösterilir.

Kolonlar:

* Görev ID
* Görev başlığı
* Açıklama
* Atanan personel
* Öncelik
* Durum
* Başlangıç tarihi
* Bitiş tarihi
* Departman
* Oluşturulma tarihi
* Güncellenme tarihi
* İşlemler

İşlemler:

* Detay görüntüle
* Düzenle
* İptal et
* Soft delete
* Filtrele
* Sırala
* Ara

## C. Biten Görevler Sayfası

Sadece owner tarafından onaylanmış görevler görünür.

Kolonlar:

* Görev ID
* Görev başlığı
* Açıklama
* Personel
* Öncelik
* Başlangıç tarihi
* Hedef bitiş tarihi
* Personelin bildirdiği tamamlanma zamanı
* Owner onay zamanı
* Gerçekleşen süre
* Durum
* Not

Önerilen alt sekmeler:

* Onay bekleyenler
* Onaylananlar
* Reddedilenler

## D. Yeni Görev Ekleme Sayfası

Sadece owner erişebilir.

Form alanları:

* Görev başlığı
* Görev açıklaması
* Personel seçimi
* Öncelik
* Başlangıç tarihi / saati
* Bitiş tarihi / saati
* Departman
* Etiketler
* Ek not
* Opsiyonel link veya dosya alanı

Kurallar:

* Başlangıç tarihi bitiş tarihinden büyük olamaz
* Pasif kullanıcıya görev atanamaz
* Oluşturma işlemi audit log’a yazılır

## E. Kullanıcı Yönetimi Sayfası

Sadece owner erişebilir.

Özellikler:

* Yeni kullanıcı oluşturma
* Kullanıcı düzenleme
* Kullanıcıyı aktif / pasif yapma
* Rol atama
* Departman atama
* Şifre sıfırlama
* Son giriş zamanı görüntüleme
* Kullanıcının aktif görev sayısını görüntüleme

Kolonlar:

* Ad soyad
* Email
* Rol
* Departman
* Durum
* Son giriş
* Oluşturulma tarihi
* Aktif görev sayısı
* İşlemler

## F. Audit Log Sayfası

Sadece owner erişebilir.

Gösterilecek olaylar:

* Login / logout
* Kullanıcı oluşturma
* Kullanıcı güncelleme
* Şifre sıfırlama
* Görev oluşturma
* Görev güncelleme
* Görev silme / iptal
* Görev submit
* Görev approve / reject

---

# 10.3 Employee Paneli

## A. Benim Görevlerim

Personel yalnızca kendisine atanmış görevleri görür.

Görünüm:

* Kart görünümü
* Tablo görünümü

Bilgiler:

* Görev başlığı
* Açıklama
* Öncelik
* Durum
* Başlangıç zamanı
* Bitiş zamanı
* Kalan süre
* Etiketler

İşlemler:

* Detay görüntüle
* Tamamlandı olarak işaretle
* Tamamlanma zamanı gir
* Not ekle

## B. Görev Detay Sayfası

Görevle ilgili tüm bilgiler görünür:

* Başlık
* Açıklama
* Öncelik
* Durum
* Başlangıç / bitiş
* Durum geçmişi
* Yorumlar
* Varsa dosya / link
* Tamamla butonu

## C. Profil Sayfası

* Ad soyad
* Email
* Departman
* Şifre değiştir
* Son giriş zamanı

---

## 11. Görev Onay Süreci

### Employee akışı

1. Personel görevi bitirir
2. “Tamamlandı” butonuna basar
3. Sistem personelden gerçek tamamlanma tarih/saatini ister
4. Görev durumu `submitted` olur
5. Owner panelinde onay bekleyen görev olarak görünür

### Owner akışı

1. Owner submitted görevleri görür
2. Görev detayını inceler
3. İsterse not ekler
4. Onay verirse `approved`
5. Reddederse `rejected`

### Reject kuralı

* Red nedeni kaydedilmelidir
* Personel red nedenini görebilmelidir
* Görev aktif iş listesine geri dönmelidir

---

## 12. Dashboard ve Veri Görselleştirme

Tremor ile aşağıdaki bileşenler kullanılacaktır:

* KPI kartları
* Bar chart
* Donut / pie chart
* Trend chart
* Status summary

Dashboard kartları:

* Toplam açık görev
* Toplam tamamlanan görev
* Onay bekleyen görev
* Geciken görev
* Kritik görev

Grafikler:

* Duruma göre görev dağılımı
* Personele göre görev dağılımı
* Önceliğe göre görev dağılımı
* Haftalık tamamlanan görev trendi
* Geciken görev trendi

---

## 13. UI / UX Gereksinimleri

### Kullanılacak kütüphaneler

* **Tremor** → dashboard ve chart alanları
* **React Bits** → micro interaction, arka plan efektleri, metin geçişleri
* **daisyUI** → buton, kart, badge, modal, input, drawer, navbar

### Tasarım prensipleri

* Kurumsal görünüm
* Temiz spacing
* Masaüstü öncelikli ama responsive yapı
* Light / dark mode desteği
* Aşırı animasyon değil, kontrollü profesyonel animasyon
* Renkler öncelik ve duruma göre anlamlı kullanılmalı

### Ana layout

* Sol sidebar
* Üst navbar
* İçerik alanı
* KPI kartları
* Tablolar
* Detay drawer / modal
* Filtre alanları

---

## 14. Veritabanı Tasarımı

## 14.1 users

* `id` uuid pk
* `full_name`
* `email` unique
* `username` unique nullable
* `password_hash`
* `role` enum (`owner`, `employee`)
* `department` nullable
* `is_active` boolean
* `last_login_at` nullable
* `created_at`
* `updated_at`
* `deleted_at` nullable

## 14.2 sessions

* `id` uuid pk
* `user_id` fk
* `token_hash`
* `ip_address` nullable
* `user_agent` nullable
* `expires_at`
* `created_at`
* `revoked_at` nullable

## 14.3 tasks

* `id` uuid pk
* `title`
* `description`
* `assigned_to_user_id` fk
* `created_by_user_id` fk
* `priority` enum (`low`, `medium`, `high`, `critical`)
* `status` enum (`pending`, `in_progress`, `submitted`, `approved`, `rejected`, `cancelled`)
* `start_at`
* `due_at`
* `submitted_completed_at` nullable
* `approved_completed_at` nullable
* `approval_note` nullable
* `rejection_note` nullable
* `department` nullable
* `attachment_url` nullable
* `is_deleted` boolean default false
* `created_at`
* `updated_at`

## 14.4 task_status_history

* `id` uuid pk
* `task_id` fk
* `old_status` nullable
* `new_status`
* `changed_by_user_id` fk
* `note` nullable
* `created_at`

## 14.5 task_comments

* `id` uuid pk
* `task_id` fk
* `user_id` fk
* `comment`
* `created_at`
* `updated_at`

## 14.6 audit_logs

* `id` uuid pk
* `actor_user_id` fk nullable
* `entity_type`
* `entity_id`
* `action`
* `old_values` json nullable
* `new_values` json nullable
* `ip_address` nullable
* `created_at`

## 14.7 notifications (opsiyonel ama önerilir)

* `id` uuid pk
* `user_id`
* `title`
* `message`
* `type`
* `is_read`
* `related_task_id`
* `created_at`

---

## 15. Authentication ve Güvenlik

### Güvenlik gereksinimleri

* Şifreler düz metin tutulamaz
* bcrypt ile hashlenmelidir
* Session token düz halde saklanmamalıdır
* Token hashlenerek DB’ye yazılmalıdır
* Cookie `httpOnly` olmalıdır
* Production’da `secure` kullanılmalıdır
* Role-based access backend’de de kontrol edilmelidir
* Frontend’de gizlemek tek başına yeterli kabul edilmemelidir

### Yetki kuralları

* Employee başka personelin görevlerini göremez
* Employee kullanıcı yönetimine erişemez
* Employee görev oluşturamaz
* Owner tüm görevleri ve kullanıcıları görebilir

### Teknik yaklaşım

* Middleware ile route koruma
* Server-side session doğrulama
* Hassas işlemler yalnızca backend route handler üzerinden yürütülmeli
* Service role key istemciye sızmamalı

---

## 16. API Gereksinimleri

### Auth

* `POST /api/auth/login`
* `POST /api/auth/logout`
* `GET /api/auth/me`
* `POST /api/auth/change-password`

### Users

* `GET /api/users`
* `POST /api/users`
* `GET /api/users/:id`
* `PATCH /api/users/:id`
* `PATCH /api/users/:id/status`
* `POST /api/users/:id/reset-password`

### Tasks

* `GET /api/tasks`
* `POST /api/tasks`
* `GET /api/tasks/:id`
* `PATCH /api/tasks/:id`
* `DELETE /api/tasks/:id`
* `POST /api/tasks/:id/submit`
* `POST /api/tasks/:id/approve`
* `POST /api/tasks/:id/reject`
* `GET /api/tasks/dashboard/summary`

### Comments

* `GET /api/tasks/:id/comments`
* `POST /api/tasks/:id/comments`

### Notifications

* `GET /api/notifications`
* `PATCH /api/notifications/:id/read`

---

## 17. Filtreleme ve Arama

Tüm görev tablolarında aşağıdaki filtreler desteklenmelidir:

* Personel
* Öncelik
* Durum
* Departman
* Tarih aralığı
* Geciken görevler
* Onay bekleyen görevler

Arama:

* Görev başlığı
* Görev açıklaması
* Personel adı

Tablolar:

* Pagination
* Sort
* Filter
* Server-side query desteği
* Gerekirse CSV export (owner için)

---

## 18. Non-Functional Gereksinimler

* Responsive tasarım
* Performanslı tablo yükleme
* Büyük veride pagination
* Hata yönetimi
* Loading state
* Empty state
* Toast bildirimleri
* Form validation
* Türkiye lokali destekli tarih formatı
* Timezone duyarlı çalışma
* Ölçeklenebilir klasör yapısı
* Production-ready kod organizasyonu

---

## 19. Önerilen Klasör Yapısı

```txt
src/
  app/
    (auth)/
      login/
    owner/
      dashboard/
      tasks/
      completed/
      users/
      audit-logs/
    employee/
      tasks/
      tasks/[id]/
      profile/
    api/
      auth/
      users/
      tasks/
      comments/
      notifications/

  components/
    ui/
    layout/
    charts/
    tables/
    forms/
    feedback/

  lib/
    auth/
    db/
    validations/
    permissions/
    utils/
    constants/

  server/
    services/
    repositories/

  hooks/
  types/
```

---

## 20. MVP Kapsamı

İlk sürümde mutlaka olacaklar:

* Login
* Owner dashboard
* Yapılacak görevler tablosu
* Biten görevler tablosu
* Yeni görev ekleme
* Kullanıcı yönetimi
* Employee görev listesi
* Görev submit etme
* Owner approve / reject
* Temel audit log

Sonraki sürümlerde eklenebilir:

* Email bildirimleri
* Dosya ekleri
* Takvim görünümü
* Excel / PDF export
* Çoklu firma desteği
* Mobil uygulama

---

## 21. Kabul Kriterleri

### Owner

* Sisteme giriş yapabilmeli
* Tüm görevleri görebilmeli
* Görev oluşturabilmeli
* Görev düzenleyebilmeli
* Görev onaylayıp reddedebilmeli
* Kullanıcı oluşturup yönetebilmeli

### Employee

* Sisteme giriş yapabilmeli
* Sadece kendi görevlerini görebilmeli
* Görevi submit edebilmeli
* Tamamlanma zamanını girebilmeli
* Reddedilme nedenini görebilmeli

### Sistem

* Owner onayı olmadan görev tamamlanmış sayılmamalı
* Tüm veriler database’de saklanmalı
* Güvenlik backend merkezli olmalı
* Dashboard anlamlı KPI ve grafikler içermeli
* Tablolar profesyonel, filtrelenebilir ve yönetilebilir olmalı

---

## 22. Nihai Ürün Tanımı

Ortaya çıkacak ürün, firma sahibinin çalışan görevlerini merkezi olarak yönettiği, çalışanların sadece kendi işleri üzerinde işlem yaptığı, tamamlanan işlerin kontrollü onay mekanizmasıyla sonuçlandığı, güvenli ve ölçeklenebilir bir **full stack personel takip sistemi** olacaktır.

---

