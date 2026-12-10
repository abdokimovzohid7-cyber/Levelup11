# LEVEL Academy

LEVEL Academy — zamonaviy onlayn ta'lim platformasi (Next.js, TypeScript, Tailwind CSS, Three.js va Firebase Firestore asosida qurilgan).

## Asosiy imkoniyatlar

- **Kurslar va paketlar katalogi:** 1-yanvar oldindan buyurtma kutiş honasi, interaktiv tayyorgarlik röyxati, öquv dasturi va tölov kalkulyatori.
- **3D Qişki Kuryer öyini:** Three.js 3D öyin, jonli TOP-10 reyting (Firestore), döstga yuboriş bonusi va tölovda 1 bosişda qöllaniladigan çegirma kuponlari.
- **Öquvçi va Ustoz portallari:** Şaxsiy profil, XP / daraja tizimi, sertifikatlar (QR kod + PDF), uy vazifalari va referal tizimi.
- **Admin boşqaruv paneli:** Tölovlarni tasdiqlaş, kurs narxlari, promokodlar, tahlil grafiklari va 1 bosişli Excel/CSV eksport.
- **Bulutli saqlaş (Firebase):** Barça hisoblar, xaridlar, kuponlar, hamyon va reyting malumotlari Firestore bazasida saqlanadi.

## Mahalliy işga tuşiriş

```bash
npm install
cp .env.example .env.local
npm run dev
```

Brauzerda `http://localhost:3000` manzilini oçing.

Produksiya yiğilişi:

```bash
npm run build
npm run start
```

## Muhit özgaruvçilari

Barcha kerakli server kalitlari namuna sifatida `.env.example` faylida körsatilgan. Haqiqiy maxfiy kalitlarni heç qaçon GitHubga yuklamang — faqat `.env.local` yoki hosting (AI Studio Secrets / Vercel / Netlify) sozlamalariga kiriting.

## GitHubdagi yangi tarmoqqa (branch) yuklaş

Uşbu loyiha mahalliy Git repozitoriysida `level-academy-v2` tarmoğiga tayyorlangan. Eski `main` tarmoqqa zarar yetkazmasdan GitHubga uzatişning 2 yöli mavjud:

### 1-usul: Google AI Studio orqali (1 bosişda — tavsiya etiladi)

1. AI Studio yuqori panelidagi **Save to GitHub** tugmasini bosing.
2. Mavjud GitHub repozitoriyingizni tanlang.
3. Tarmoq (Branch) maydoniga `level-academy-v2` (yoki öz tarmoq nomingizni) kiriting va tasdiqlang.
4. GitHubda `level-academy-v2` tarmoğini közdan keçirib, istalgan payt `main` bilan **Pull Request** orqali birlaştirişingiz mumkin.

### 2-usul: Kompyuter terminali orqali

Loyihani yuklab olgandan keyin papka içida quyidagi buyruqlarni bajaring:

```bash
git remote set-url origin https://github.com/abdokimovzohid7-cyber/level.git
git push -u origin level-academy-v2
```
