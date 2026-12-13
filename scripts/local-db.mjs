// Local Postgres-compatible server for development and tests (PGlite over the Postgres wire protocol).
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
const port = Number(process.env.PGPORT || 5433);
const db = await PGlite.create(process.env.PGDATA_DIR || 'memory://');
const server = new PGLiteSocketServer({ db, port, host: '127.0.0.1' });
await server.start();
console.log(`local postgres ready on 127.0.0.1:${port}`);
process.on('SIGINT', async () => { await server.stop(); await db.close(); process.exit(0); });
process.on('SIGTERM', async () => { await server.stop(); await db.close(); process.exit(0); });
