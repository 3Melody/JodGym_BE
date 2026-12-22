import { Hono } from 'hono';
import { createApp } from './app.js';

const app = createApp({}, new Hono());

export default app;
