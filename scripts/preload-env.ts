/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Safe Environment Preloader
 * 
 * Must be imported as the first statement in all verification and test scripts
 * to guarantee environment variables are fully loaded into process.env before
 * any dependent modules (such as db.ts, runtime-control.ts, etc.) are imported.
 */

try {
  process.loadEnvFile?.('.env.local')
} catch {
  // If .env.local is missing or running in CI/CD with native env vars, continue
}

try {
  process.loadEnvFile?.('.env')
} catch {
  // If .env is missing, continue
}

// Strictly enforce sandbox notification provider in test environments
process.env.NOTIFICATION_PROVIDER = 'sandbox'
