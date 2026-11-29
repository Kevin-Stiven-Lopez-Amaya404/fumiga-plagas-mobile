// Todas las llamadas van al gateway (fumiga-plagas-infra, ADR-004), nunca a un microservicio directo.
// En un telefono real "localhost" es el telefono: definir EXPO_PUBLIC_API_URL con la IP del PC
// (emulador Android: http://10.0.2.2:8080).
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8080'
