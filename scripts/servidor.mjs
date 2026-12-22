import { createServer } from 'node:http';
import sirv from 'sirv';
import { priceApi } from './eshop.mjs';

const files = sirv('dist', { dev: true });
const api = priceApi();
const port = Number(process.env.PORT || 4738);
createServer((req, res) => api(req, res, () => files(req, res)))
  .listen(port, '127.0.0.1', () => console.log(`Zexy Games em http://127.0.0.1:${port}/`));
