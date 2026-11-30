import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  // '' loads every variable, not only VITE_*. Real environment variables win over .env files.
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };

  // The first one that is set (and not empty) wins.
  const apiBaseUrl =
    env.VITE_API_BASE_URL ||
    env.REACT_APP_API_BASE_URL ||
    env.API_BASE_URL ||
    'http://127.0.0.1:8000';

  return {
    plugins: [react()],
    // Replaced by the literal value when the code is compiled.
    define: { __API_BASE_URL__: JSON.stringify(apiBaseUrl.replace(/\/+$/, '')) },
    server: {
      host: env.HOST || '127.0.0.1',
      port: Number(env.PORT || 5173),
      // Fail if the port is taken. Silently using another one would break the tests.
      strictPort: true,
    },
  };
});
