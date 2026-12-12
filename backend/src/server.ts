// Must stay the first import: everything below reads environment variables
import './loadEnv';
import { createApp } from './app';

const port = Number(process.env.PORT) || 4000;

createApp().listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
