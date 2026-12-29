import { createApp } from './app.ts';

const { PORT = '3001', HOST = '127.0.0.1' } = process.env;

const app = await createApp({ checksPerMinute: 60, logger: true });
await app.listen({ port: Number(PORT), host: HOST });
