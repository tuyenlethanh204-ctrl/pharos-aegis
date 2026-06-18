import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
export default defineConfig({
    plugins: [react()],
    server: {
        proxy: {
            '/rpc': {
                target: 'https://atlantic.dplabs-internal.com',
                changeOrigin: true,
                secure: true,
                rewrite: function () { return '/'; }
            }
        }
    },
    test: {
        environment: 'node',
        globals: true
    }
});
