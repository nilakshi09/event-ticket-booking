import request from 'supertest';
import { createApp } from '../src/app';

/**
 * In production the frontend (Vercel) and API (Render) live on different domains, so the
 * browser needs CORS headers. Only the frontend's own origin may call the API.
 */
describe('CORS', () => {
  const frontend = 'https://ticketwise.vercel.app';
  const app = createApp({ corsOrigins: [frontend] });

  it('allows requests from the configured frontend origin', async () => {
    const response = await request(app).get('/api/health').set('Origin', frontend);

    expect(response.status).toBe(200);
    expect(response.headers['access-control-allow-origin']).toBe(frontend);
  });

  it('answers the browser preflight for authenticated JSON requests', async () => {
    const response = await request(app)
      .options('/api/events')
      .set('Origin', frontend)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'authorization,content-type');

    expect(response.status).toBe(204);
    expect(response.headers['access-control-allow-origin']).toBe(frontend);
    expect(response.headers['access-control-allow-methods']).toEqual(expect.stringContaining('POST'));
    expect(response.headers['access-control-allow-headers']?.toLowerCase()).toEqual(
      expect.stringContaining('authorization'),
    );
  });

  it('gives no CORS permission to other origins', async () => {
    const response = await request(app).get('/api/health').set('Origin', 'https://evil.example.com');

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('still serves requests that send no Origin, like curl or server-to-server calls', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
  });

  it('allows no cross-origin calls when no origins are configured', async () => {
    const response = await request(createApp({ corsOrigins: [] }))
      .get('/api/health')
      .set('Origin', frontend);

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });
});
