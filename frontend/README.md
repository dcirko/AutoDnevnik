# AutoDnevnik frontend

An Angular 22 and TypeScript project generated with Angular CLI 22.2.4. It uses strict TypeScript, standalone components, and CSS. Use `/registracija` to create an account, `/prijava` to sign in, and `/profil` to manage your profile and password or sign out.

Install Node.js 24 LTS (24.15.0 or later) and npm. From this directory:

```powershell
npm ci
npm start
```

The development server is available at http://localhost:4200.

```powershell
npm run build
```

The production build is written to `dist/autodnevnik/browser/`. Start the PHP backend and MySQL by following the [main README](../README.md). During `npm start`, `proxy.conf.json` forwards `/api/v1/**` to `http://127.0.0.1:8080`. Serve the production frontend and API on the same origin.
