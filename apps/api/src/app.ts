import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import { ReadingError } from '@lie-detector/detector';
import Fastify, { type FastifyInstance } from 'fastify';
import { type Answer, answer, type Question } from './answer.ts';
import { openapi, question } from './openapi.ts';

interface Options {
  checksPerMinute: number;
  logger?: boolean;
}

/** Four megabytes. */
const MOST = 4 * 1024 * 1024;

export async function createApp({
  checksPerMinute,
  logger = false,
}: Options): Promise<FastifyInstance> {
  const app = Fastify({
    // A trading record is private. Only the way and the time are written down, never the file.
    logger: logger ? { serializers: { req: ({ method, url }) => ({ method, url }) } } : false,
    bodyLimit: MOST,
    ajv: { customOptions: { removeAdditional: false } },
  });
  await app.register(cors, { origin: true, methods: ['GET', 'POST'] });
  await app.register(rateLimit, { max: checksPerMinute, timeWindow: '1 minute' });

  app.addContentTypeParser(
    'text/csv',
    { parseAs: 'string', bodyLimit: MOST },
    (_request, body, done) => {
      done(null, { csv: body });
    },
  );

  app.setErrorHandler((error: Error & { statusCode?: number }, request, reply) => {
    const isFile = error instanceof ReadingError || error instanceof RangeError;
    const status = error.statusCode ?? (isFile ? 422 : 500);
    if (status >= 500) request.log.error(error);
    const message = status >= 500 ? 'Something went wrong here.' : error.message;
    return reply.code(status).send({ error: { message } });
  });
  app.setNotFoundHandler((_request, reply) =>
    reply.code(404).send({ error: { message: 'There is nothing here. See /openapi.json' } }),
  );

  app.get('/health', () => ({ status: 'ok' }));
  app.get('/openapi.json', () => openapi);

  const { versions, cost, column, meaning } = question.properties;
  const querystring = {
    type: 'object',
    additionalProperties: false,
    properties: { versions, cost, column, meaning },
  };
  app.post<{ Body: Question; Querystring: Partial<Question> }>(
    '/v1/check',
    { schema: { body: question, querystring } },
    async (request, reply): Promise<Answer> => {
      reply.header('cache-control', 'no-store');
      const isFile = request.headers['content-type']?.startsWith('text/csv');
      return answer(isFile ? { ...request.query, csv: request.body.csv } : request.body);
    },
  );
  return app;
}
