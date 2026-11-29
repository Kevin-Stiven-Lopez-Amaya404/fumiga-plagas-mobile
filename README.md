# fumiga-plagas-mobile

App móvil de Fumiga Plagas para **técnicos** y **clientes** (Expo + React Native + TypeScript). Hexagonal por dominio: `src/<dominio>/{domain,application,adapter/in,adapter/out}`.

- Habla con el backend SOLO por el gateway (`EXPO_PUBLIC_API_URL`, por defecto `http://localhost:8080`).
- En un teléfono real usa la IP del PC: `EXPO_PUBLIC_API_URL=http://<IP-de-tu-PC>:8080` (emulador Android: `http://10.0.2.2:8080`).

## Arrancar
```bash
npm install
npx expo start   # Expo Go en el teléfono, o "w" para el navegador (http://localhost:8081)
```

## Pruebas
`npm test` (jest-expo) · `npx tsc --noEmit`. La CI las corre en cada PR.
