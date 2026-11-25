# FINORA — ENTERPRISE AUTHENTICATION & ACCESS MANAGEMENT SYSTEM

FINORA — bu korporativ darajadagi zamonaviy, xavfsiz va yuqori unumdorlikka ega Authentication & Access Management (Autentifikatsiya va Kirish Huquqlarini Boshqarish) tizimi.

---

## 1. LOYIHA VA BREND IDENTIFIKATSIYASI

- **Rasmiy nomi**: FINORA
- **Tizim vazifasi**: Enterprise Authentication & Access Management (RBAC)
- **Ishlash muhiti**: Windows Desktop → `CRM` papkasi (`CRM/CRM`)
- **Dizayn tizimi**: FINORA Premium Enterprise Dark UI

---

## 2. TEXNOLOGIYALAR STACKI

### Frontend
- **Framework**: React 19 (ES Modules, JSX)
- **Build tool**: Vite 8+
- **Icons**: Lucide Icons
- **Design System**: FINORA Dark Mode CSS (HEX qat'iy standartlari bilan)
- **API Client**: Fetch asosidagi avtomatik token-rotatsiya va Bearer interceptorga ega xavfsiz klient

### Backend
- **Platforma**: Node.js v24+
- **Server Framework**: Express 5
- **Xavfsizlik**:
  - `bcryptjs` (parollarni xeshlovchi, 10 rounds)
  - `jsonwebtoken` (Access Token: 15 daqiqa)
  - Kriptografik `node:crypto` (Refresh Token: 7 kun, SHA-256 xesh, Token Rotation)
  - Brute-force hujumlariga qarshi login rate-limiting (15 daqiqada 5 ta xato urinish)
  - HTTP Security Headers (X-Content-Type-Options, X-Frame-Options, X-XSS-Protection, HSTS)
  - Har bir autentifikatsiya va avtorizatsiya amali uchun to'liq Security Audit Logging

### Ma'lumotlar Bazasi (Database)
- **Dvigatel**: `node:sqlite` (Node.js 24 tarkibidagi to'g'ridan-to'g'ri o'rnatilgan yuqori tezlikdagi C-engine)
- **Baza fayli**: `database/finora.sqlite`
- **Xavfsizlik & Backup**: Tranzaksiyalar, Foreign Keys ON, avtomatik backup generatori (`database/backups/`)

---

## 3. AMALGA OSHIRILGAN 7 TA FUNKSIYA

### 01 — LOGIN & REGISTER
- Korporativ email va parol orqali xavfsiz kirish.
- Yangi foydalanuvchini ro'yxatdan o'tkazish (boshlang'ich EMPLOYEE roli bilan).
- Form validation va parolni ko'rsatish/yashirish (Eye toggle).
- Aniq va tushunarli xatolik hamda muvaffaqiyat xabarlari.
- Takroriy email kiritilishining oldini olish (409 Conflict).

### 02 — LOGOUT
- Xavfsiz tizimdan chiqish.
- Server ma'lumotlar bazasida Refresh Tokenni bekor qilish (`revoked_at`).
- Frontend session va tokenlarini tozalash hamda Login sahifasiga yo'naltirish.

### 03 — FORGOT PASSWORD
- Email orqali xavfsiz parol tiklash so'rovi.
- 15 daqiqalik yagona (bir martalik) SHA-256 xeshlangan kriptografik token.
- Yangi parolni o'rnatish, token holatini `used` qilish va eski sessiyalarni bekor qilish.

### 04 — JWT AUTHENTICATION
- **Access Token**: Qisqa muddatli (15m), himoyalangan API'larga murojaat uchun.
- **Refresh Token**: Uzoq muddatli (7d), xavfsiz Token Rotation mexanizmiga ega.
- Backend token verification middleware (`requireAuth`).
- Token muddati o'tganda avtomatik yangilash (Auto Token Refresh Interceptor).

### 05 — USER PROFILE
- Foydalanuvchi ma'lumotlarini ko'rish: Ism, Familiya, Email, Rol, Holat, Ro'yxatdan o'tgan sana.
- Profilni tahrirlash (Ism va Familiya).
- Parolni o'zgartirish (Joriy parolni tekshirish, yangi parol murakkabligi).
- Rolga biriktirilgan faol ruxsatlar xulosasini ko'rish.

### 06 — ROLE MANAGEMENT (Faqat 3 ta rol)
- **ADMIN**:
  - Barcha foydalanuvchilar ro'yxatini ko'rish, qidirish va filtrlash.
  - Yangi foydalanuvchi qo'shish (ADMIN, MANAGER, EMPLOYEE).
  - Rollarni o'zgartirish (Dropdown orqali real vaqtda).
  - Foydalanuvchilarni bloklash / faollashtirish.
  - Foydalanuvchini tizimdan butunlay o'chirish (o'z hisobidan tashqari).
- **MANAGER**:
  - Xodimlar (EMPLOYEE) ro'yxatini ko'rish va boshqarish.
  - Yangi xodim qo'shish.
  - Xodim statusini bloklash yoki faollashtirish.
  - Administrator hisoblarini ko'rish yoki tahrirlash qat'iyan taqiqlangan.
- **EMPLOYEE**:
  - Faqat o'z profilini ko'rish va tahrirlash.
  - Boshqa foydalanuvchilar yoki ruxsatlar sahifasiga kirish taqiqlangan (403 Access Denied).

### 07 — ACCESS CONTROL (RBAC)
- Role-Based Access Control matritsasi.
- API darajasida `requireAuth`, `requireRole`, `requirePermission` nazorati.
- Har bir sahifa va amal uchun qat'iy tekshiruv.
- Administrator uchun ruxsatlar holatini (Ruxsat / Taqiqlangan) real vaqtda yoqish/o'chirish imkoniyati.
- Tizimdagi har bir xavfsizlik voqeasini (Login, Register, Role change, Block, Permission change) yozib boruvchi **Security Audit Logs** jurnali.

---

## 4. FINORA PREMIUM DARK DESIGN TIZIMI

Belgilangan korporativ ranglar palitrasi:

| Element | HEX Kod | Vazifasi |
|---|---|---|
| Background | `#0B0F19` | Asosiy orqa fon |
| Cards | `#161E2E` | Konteynerlar va kartalar foni |
| Primary | `#3B82F6` | Asosiy ko'k rang (tugmalar, aktiv holatlar) |
| Main Text | `#F1F5F9` | Asosiy o'qiladigan matn |
| Secondary Text | `#94A3B8` | Yordamchi matn va izohlar |
| Borders | `#1E293B` | Nozik ajratuvchi chegaralar |

---

## 5. SAHIFALAR RO'YXATI

Loyihada faqat belgilangan 6 ta sahifa mavjud:
1. `Login` — Tizimga kirish
2. `Register` — Ro'yxatdan o'tish
3. `ForgotPassword` — Parolni tiklash
4. `UserProfile` — Shaxsiy profil va parol o'zgartirish
5. `RoleManagement` — Rollar va foydalanuvchilarni boshqarish (ADMIN / MANAGER)
6. `AccessControl` — RBAC Matritsasi va Xavfsizlik Auditi (ADMIN / MANAGER)

---

## 6. ISHGA TUSHIRISH BO'YICHA KO'RSATMA

Loyiha ildiz papkasida (`CRM/CRM`):

### 1. Bog'liqliklarni o'rnatish:
```bash
npm install
```

### 2. Ma'lumotlar bazasini initsializatsiya qilish:
```bash
npm run db:init
```

### 3. Backend serverni ishga tushirish (Port 5000):
```bash
npm run server
```

### 4. Frontendni ishga tushirish (Port 5173):
```bash
npm run dev
```

### 5. Avtomatlashtirilgan testlarni ishga tushirish (28/28 test):
```bash
npm test
```

### 6. Production Build yaratish:
```bash
npm run build
```

---

## 7. TEZKOR TEST FOYDALANUVCHILARI (DEMO HISOB)

| Rol | Email | Parol | Vakolati |
|---|---|---|---|
| **ADMIN** | `admin@finora.io` | `FinoraAdmin2026!` | Tizimni to'liq boshqarish, barcha rollar va ruxsatlar |
| **MANAGER** | `manager@finora.io` | `FinoraManager2026!` | Xodimlarni boshqarish, auditni ko'rish |
| **EMPLOYEE** | `employee@finora.io` | `FinoraEmployee2026!` | Faqat o'z shaxsiy profili |
