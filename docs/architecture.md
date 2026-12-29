# Architecture

```text
             packages/detector
             read · check · overfit
              │              │
      apps/web (worker)   apps/api
      your device         for programs
```

The site does not need the API. Both use the same package, so they always give the same answer.

## Folders

```text
packages/detector/     The statistics and the reader. No dependencies
  src/
    read.ts            A text file becomes results
    shape.ts, luck.ts  From results to a chance
    check.ts           The verdict and the five signs
    overfit.ts         Many versions
  make-examples.ts     Makes the four examples, always the same
apps/api/              Fastify: POST /v1/check, GET /openapi.json, GET /health
apps/web/
  src/lib/worker.ts    Reads and calculates away from the page
  src/kit/             The paper with its pen, and the dial
  src/features/        start, report
  tests/e2e/           Playwright, on desktop and phone sizes
```

## Decisions

**Slow work happens in a worker, the dial does not.** Reading a file and comparing versions can take a second. The verdict for a new number of versions takes less than a millisecond for most files, so it is calculated on the page while you turn the dial.

**Long records are drawn with fewer points.** A screen has about 2,000 points from left to right. The statistics always use every result.

**Errors are sentences.** The reader says what is wrong with a file, and the site and the API show the same words.

**The limits of the API are its documentation.** The schema that checks requests is the one in `/openapi.json`, and the tests check the answers against it.

## Security

The site allows only its own files, and has no address to send anything to. The API takes files up to 4 MB, answers 60 requests a minute for each address, and does not store or log files.
