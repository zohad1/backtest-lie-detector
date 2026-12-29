import { readFile } from 'node:fs/promises';
import { Ajv2020 } from 'ajv/dist/2020.js';
import { expect, test } from 'vitest';
import { createApp } from '../src/app.ts';
import { openapi } from '../src/openapi.ts';

const example = (name: string) =>
  readFile(new URL(`../../web/public/examples/${name}.csv`, import.meta.url), 'utf8');

const ajv = new Ajv2020({ strict: false }).addSchema(openapi, 'api');
const isAnswer = ajv.compile({ $ref: 'api#/components/schemas/Answer' });

const app = await createApp({ checksPerMinute: 1000 });
const post = async (payload: object | string, url = '/v1/check', type = 'text/csv') => {
  const response = await app.inject({
    method: 'POST',
    url,
    payload,
    ...(typeof payload === 'string' && { headers: { 'content-type': type } }),
  });
  return { status: response.statusCode, body: response.json(), headers: response.headers };
};

test('the same record is luck or more, depending on how many versions were tried', async () => {
  const csv = await example('coin');
  const once = await post({ csv });
  expect(once.status).toBe(200);
  expect(isAnswer(once.body), JSON.stringify(isAnswer.errors)).toBe(true);
  expect(once.body).toMatchObject({ kind: 'record', column: 'Profit', verdict: 'more' });
  expect(once.headers['cache-control']).toBe('no-store');
  const often = await post({ csv, versions: 200 });
  expect(often.body.verdict).toBe('luck');
  expect((await post(csv, '/v1/check?versions=200')).body).toEqual(often.body);
});

test('many versions', async () => {
  const { body } = await post(await example('versions'));
  expect(isAnswer(body), JSON.stringify(isAnswer.errors)).toBe(true);
  expect(body.kind).toBe('versions');
  expect(body.overfit.splits).toBe(12870);
  expect(body.overfit.chance).toBeGreaterThan(0.05);
});

test('records that cannot be judged stay valid JSON', async () => {
  const { body } = await post('Profit\n1\n2\n1\n2');
  expect(body).toMatchObject({ verdict: 'unknown', losses: 0 });
  expect(isAnswer(body), JSON.stringify(isAnswer.errors)).toBe(true);
  expect(
    await post('Profit\n1\n-2\n1\n-2').then(({ body }) => [body.verdict, body.needed]),
  ).toEqual(['lost', null]);
});

test.each([
  [{}, 400, /csv/],
  [{ csv: '1\n2', extra: 1 }, 400, /additional/],
  [{ csv: '1\n2', versions: 0 }, 400, /versions/],
  [{ csv: 'hello' }, 422, /No column with numbers/],
  [{ csv: '1\n1\n1\n1\n1' }, 422, /All results are the same/],
])('%j is refused with a sentence', async (payload, status, message) => {
  const response = await post(payload);
  expect(response.status).toBe(status);
  expect(response.body.error.message).toMatch(message);
});

test('files that are too large, other types, and other addresses', async () => {
  expect((await post('1\n'.repeat(3_000_000))).status).toBe(413);
  expect((await post('1', '/v1/check', 'application/xml')).status).toBe(415);
  expect((await post('1', '/nothing')).status).toBe(404);
});

test('health and documents', async () => {
  expect((await app.inject('/health')).json()).toEqual({ status: 'ok' });
  expect((await app.inject('/openapi.json')).json()).toMatchObject({ openapi: '3.1.0' });
});

test('too many questions', async () => {
  const small = await createApp({ checksPerMinute: 2 });
  const statuses = [];
  for (let i = 0; i < 3; i++) statuses.push((await small.inject('/health')).statusCode);
  expect(statuses).toEqual([200, 200, 429]);
});
