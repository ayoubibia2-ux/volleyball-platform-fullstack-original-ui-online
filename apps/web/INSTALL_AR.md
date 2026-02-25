# تشغيل نسخة سطح المكتب (Electron + SQLite)

## تثبيت من الصفر (Windows)
افتح CMD داخل مجلد `vb` ثم نفّذ:

```bat
rmdir /s /q node_modules
del /f package-lock.json
npm install
```

## تشغيل كبرنامج Desktop
```bat
npm run dev:desktop
```

## حل خطأ NODE_MODULE_VERSION (إذا ظهر)
```bat
npm run rebuild:native
```

## إنشاء Setup.exe
```bat
npm run dist
```

### إذا ظهر خطأ "Cannot create symbolic link" أثناء `npm run dist`
هذا من Windows (صلاحية إنشاء Symlinks). الحل الأسرع:

1) فعّل **Developer Mode** في Windows 11:
   Settings → Privacy & security → For developers → **Developer Mode = On**

أو

2) افتح CMD/PowerShell كـ **Administrator** ثم أعد تشغيل `npm run dist`.

مكان الملف:
`vb\release\`
