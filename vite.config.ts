import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// Middleware to handle local database API endpoints
const localDbPlugin = () => ({
  name: 'local-db-api',
  configureServer(server: any) {
    server.middlewares.use((req: any, res: any, next: any) => {
      if (req.url && req.url.startsWith('/api/')) {
        const url = req.url;
        const method = req.method;
        const dbPath = path.resolve(__dirname, 'data/db.json');

        // Ensure data directory and db file exist
        if (!fs.existsSync(path.dirname(dbPath))) {
          fs.mkdirSync(path.dirname(dbPath), { recursive: true });
        }
        if (!fs.existsSync(dbPath)) {
          fs.writeFileSync(dbPath, JSON.stringify({ transactions: null, categories: null, startingBalances: null }, null, 2));
        }

        // Helper to read database file
        const readDb = () => {
          try {
            return JSON.parse(fs.readFileSync(dbPath, 'utf8'));
          } catch (e) {
            return { transactions: null, categories: null, startingBalances: null };
          }
        };

        // Helper to write database file
        const writeDb = (data: any) => {
          fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
        };

        // Helper to read request body
        const readBody = (callback: (body: any) => void) => {
          let body = '';
          req.on('data', (chunk: any) => {
            body += chunk.toString();
          });
          req.on('end', () => {
            try {
              callback(JSON.parse(body));
            } catch (e) {
              callback({});
            }
          });
        };

        res.setHeader('Content-Type', 'application/json');

        if (url === '/api/data' && method === 'GET') {
          const db = readDb();
          res.end(JSON.stringify(db));
          return;
        }

        if (url === '/api/save' && method === 'POST') {
          readBody((body) => {
            const db = readDb();
            // Merge body params
            if (body.transactions !== undefined) db.transactions = body.transactions;
            if (body.categories !== undefined) db.categories = body.categories;
            if (body.startingBalances !== undefined) db.startingBalances = body.startingBalances;
            writeDb(db);
            res.end(JSON.stringify({ success: true, db }));
          });
          return;
        }

        res.statusCode = 404;
        res.end(JSON.stringify({ error: 'Not Found' }));
        return;
      }
      next();
    });
  }
});

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), localDbPlugin()],
})
