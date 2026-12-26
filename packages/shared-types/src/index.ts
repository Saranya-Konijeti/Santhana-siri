export type UserRole = 'ADMIN' | 'DOCTOR' | 'COUNSELLOR' | 'COUPLE';

export interface HealthResponse {
  status: 'ok' | 'degraded';
  database: 'connected' | 'disconnected';
  timestamp: string;
}
