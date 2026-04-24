import { useState, useEffect } from 'react';
import type { Environment } from '../types/AccountManagement.types';

// Define endpoint configurations as constants
const ENDPOINTS = {
  development: {
    dashboard: 'https://dev.safe.app',
    users: 'https://user-svc-worker.safeapp.workers.dev',
    providerAuth: 'https://provider-auth-service.safeapp.workers.dev',
  },
  production: {
    dashboard: 'https://app.safe.app',
    users: 'https://user-svc-prod.aj-f85.workers.dev',
    providerAuth: 'https://provider-auth-service-prod.aj-f85.workers.dev',
  },
} as const;

export const useEndpoints = (environment: Environment) => {
  // Default to development if environment is unrecognized
  const envKey = environment === 'development' || environment === 'development' ? environment : 'production';

  const [dashboardEndpoint, setDashboardEndpoint] = useState<string>(ENDPOINTS[envKey].dashboard);
  const [usersEndpoint, setUsersEndpoint] = useState<string>(ENDPOINTS[envKey].users);
  const [providerAuthEndpoint, setProviderAuthEndpoint] = useState<string>(ENDPOINTS[envKey].providerAuth);

  // Update endpoints when environment changes
  useEffect(() => {
    const selectedEnv = environment === 'development' || environment === 'development' ? environment : 'production';
    setDashboardEndpoint(ENDPOINTS[selectedEnv].dashboard);
    setUsersEndpoint(ENDPOINTS[selectedEnv].users);
    setProviderAuthEndpoint(ENDPOINTS[selectedEnv].providerAuth);
  }, [environment]);

  return {
    dashboardEndpoint,
    usersEndpoint,
    providerAuthEndpoint,
  };
};
