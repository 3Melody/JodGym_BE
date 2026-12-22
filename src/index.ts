import { Hono } from 'hono';
import { createApp } from './create-app.js';

const app = createApp({}, new Hono());

export default app;
