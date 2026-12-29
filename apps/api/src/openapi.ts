/** Limits are also in here, so that the documents and the checks can never disagree. */
export const question = {
  type: 'object',
  required: ['csv'],
  additionalProperties: false,
  properties: {
    csv: {
      type: 'string',
      minLength: 1,
      description:
        'The whole file: results of trades or days, the value of an account, or a column for each version that was tried.',
    },
    versions: {
      type: 'integer',
      minimum: 1,
      maximum: 1_000_000,
      default: 1,
      description: 'How many versions were tried before this one was chosen.',
    },
    cost: {
      type: 'number',
      minimum: 0,
      default: 0,
      description: 'What one trade costs, in the unit of the results.',
    },
    column: {
      type: 'string',
      maxLength: 200,
      description: 'The column to use, if the guess is wrong.',
    },
    meaning: { type: 'string', enum: ['results', 'equity'] },
  },
} as const;

const number = (description: string) => ({ type: 'number', description });

export const openapi = {
  openapi: '3.1.0',
  info: {
    title: 'Backtest Lie Detector',
    version: '1.0.0',
    description:
      'Tells whether luck is enough to explain a trading record. It looks at the past only, and is not investment advice. Files are not stored.',
    license: { name: 'MIT', identifier: 'MIT' },
  },
  paths: {
    '/v1/check': {
      post: {
        operationId: 'check',
        summary: 'Check a record',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: question },
            'text/csv': { schema: { type: 'string' } },
          },
        },
        parameters: [
          {
            name: 'versions',
            in: 'query',
            description: 'For text/csv, where there is no other place for it.',
            schema: question.properties.versions,
          },
          { name: 'cost', in: 'query', schema: question.properties.cost },
        ],
        responses: {
          200: {
            description: 'The result.',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Answer' } } },
          },
          400: { $ref: '#/components/responses/Problem' },
          413: { $ref: '#/components/responses/Problem' },
          422: { $ref: '#/components/responses/Problem' },
          429: { $ref: '#/components/responses/Problem' },
        },
      },
    },
  },
  components: {
    schemas: {
      Answer: {
        oneOf: [
          {
            allOf: [
              { type: 'object', required: ['kind'], properties: { kind: { const: 'record' } } },
              { $ref: '#/components/schemas/Report' },
            ],
          },
          {
            type: 'object',
            required: ['kind', 'best', 'overfit', 'report'],
            properties: {
              kind: { const: 'versions' },
              best: { type: 'string', description: 'Name of the version that did best.' },
              overfit: {
                type: 'object',
                properties: {
                  probability: number(
                    'How often the winner of one half was in the lower half afterwards. 0.5 is a random choice.',
                  ),
                  loss: number('How often the winner of one half lost money afterwards.'),
                  chance: number('Chance that the best version looks this good by luck alone.'),
                  splits: { type: 'integer' },
                },
              },
              report: { $ref: '#/components/schemas/Report' },
            },
          },
        ],
      },
      Report: {
        type: 'object',
        required: ['verdict', 'chance', 'chanceOfBest', 'mostVersions'],
        properties: {
          verdict: {
            type: 'string',
            enum: ['lost', 'unknown', 'luck', 'more'],
            description:
              'lost: made no money. unknown: too few results or losses. luck: luck is enough to explain it. more: luck alone hardly explains it.',
          },
          chance: number('Chance that luck does this well in one try.'),
          chanceOfBest: number('The same, for the best of all versions.'),
          mostVersions: {
            type: 'integer',
            description: 'Luck is enough if more versions than this were tried.',
          },
          deflatedSharpe: number('Deflated Sharpe Ratio (Bailey and Lopez de Prado, 2014).'),
          needed: {
            type: ['integer', 'null'],
            description: 'Results needed at this pace to rule out luck.',
          },
        },
      },
      Problem: {
        type: 'object',
        required: ['error'],
        properties: {
          error: {
            type: 'object',
            required: ['message'],
            properties: { message: { type: 'string' } },
          },
        },
      },
    },
    responses: {
      Problem: {
        description: 'What is wrong, in one sentence.',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Problem' } } },
      },
    },
  },
} as const;
