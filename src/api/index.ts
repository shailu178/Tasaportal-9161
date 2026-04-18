import { Hono } from 'hono';
import { cors } from "hono/cors";
import { drizzle } from "drizzle-orm/d1";
import { submissions } from "./database/schema";

const app = new Hono<{ Bindings: Env }>().basePath('api');

app.use(cors({ origin: "*" }));

app.get('/ping', (c) => c.json({ message: `Pong! ${Date.now()}` }));

// Submit discount request with invoice upload
app.post('/submit', async (c) => {
  try {
    const formData = await c.req.formData();

    const name = formData.get('name') as string;
    const email = formData.get('email') as string;
    const phone = formData.get('phone') as string;
    const company = formData.get('company') as string;
    const serviceType = formData.get('serviceType') as string;
    const message = formData.get('message') as string | null;
    const invoiceFile = formData.get('invoice') as File | null;

    if (!name || !email || !phone || !company || !serviceType) {
      return c.json({ error: 'Missing required fields' }, 400);
    }

    let invoiceFileName: string | null = null;
    let invoiceFileKey: string | null = null;
    let invoiceFileUrl: string | null = null;

    if (invoiceFile && invoiceFile.size > 0) {
      const ext = invoiceFile.name.split('.').pop() || 'pdf';
      const key = `invoices/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const arrayBuffer = await invoiceFile.arrayBuffer();

      await c.env.BUCKET.put(key, arrayBuffer, {
        httpMetadata: { contentType: invoiceFile.type || 'application/octet-stream' },
      });

      invoiceFileName = invoiceFile.name;
      invoiceFileKey = key;
      invoiceFileUrl = `/api/invoice/${key}`;
    }

    const db = drizzle(c.env.DB);
    const result = await db.insert(submissions).values({
      name,
      email,
      phone,
      company,
      serviceType,
      message: message || null,
      invoiceFileName,
      invoiceFileKey,
      invoiceFileUrl,
      status: 'pending',
      createdAt: new Date().toISOString(),
    }).returning();

    return c.json({ success: true, id: result[0].id });
  } catch (err) {
    console.error('Submit error:', err);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Get all submissions (admin)
app.get('/submissions', async (c) => {
  try {
    const db = drizzle(c.env.DB);
    const all = await db.select().from(submissions).all();
    return c.json(all);
  } catch (err) {
    return c.json({ error: 'Failed to fetch submissions' }, 500);
  }
});

export default app;
