<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/drive/1JO5eiPIw-sDGMubss2VKqeSrr-x8CxRT

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`


---

## Desktop EXE (Electron + SQLite)

هذا المشروع صار يقدر يشتغل كتطبيق سطح مكتب (Windows) بدون متصفح، وتخزين البيانات يتم داخل **SQLite** بدل localStorage.

### تشغيل نسخة سطح المكتب أثناء التطوير
```bash
npm install
npm run dev:desktop
```

### إخراج Installer احترافي (Setup.exe)
```bash
npm install
npm run dist
```

ستجد الملف داخل:
`release/`  (مثلاً: `Setup.exe`)

### أين يتم حفظ قاعدة البيانات؟
القاعدة تنحفظ هنا (لكل مستخدم ويندوز):
- Electron `userData` path
- اسم الملف: `volleyball.sqlite`

يمكننا لاحقاً تغيير المسار ليكون **مشتركاً** بين عدة حسابات ويندوز أو جعله على سيرفر LAN.
