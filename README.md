# Backtest Lie Detector

**Skill, or a lucky coin?** Upload a trading record or a backtest, and find out whether luck is enough to explain it.

**[Open backtest-lie-detector.vercel.app](https://backtest-lie-detector.vercel.app)**

[![CI](https://github.com/zohad1/backtest-lie-detector/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/zohad1/backtest-lie-detector/actions/workflows/ci.yml)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-c8201a)](LICENSE)

![More and more people toss a coin, and the best of them looks better and better. Then the best one is tested, and turning a dial to 200 versions changes the verdict to "Luck is enough to explain this"](docs/images/demo.webp)

## Why

Let 200 people toss a coin for 250 trades. The best of them will have a beautiful curve, and only 3 in 1,000 get one like that by luck. That sounds like proof, until you ask how many people tossed.

A backtest is the same. Try 200 settings, keep the best, and you have found the luckiest one. When [888 strategies were followed after their backtest](https://doi.org/10.3905/joi.2016.25.3.069), the backtest said very little about what came next. And of the people in Brazil who kept day trading for at least 300 days, [97 percent lost money](https://ideas.repec.org/p/fgv/eesptd/525.html).

So this machine asks the question that is usually left out: **how many versions did you try?**

## What you can do

- **Toss coins** on the start page, and watch a genius appear.
- **Test your own record.** It reads CSV files from TradingView, MetaTrader, brokers and your own code. The file stays on your device.
- **Turn the dial.** You see how many tries it takes until luck is enough.
- **Compare all versions**, if your file has a column for each. Then it measures how often the winner of one half fails in the other half.
- **Question four suspects.** We made them, so we know the truth about each.

| Coins | Questions | 100 versions | On a phone |
| --- | --- | --- | --- |
| ![A red curve rises above 200 thin lines](docs/images/start.webp) | ![Five questions with small drawings. One shows two large losses](docs/images/questions.webp) | ![The best of 100 settings, and what it does afterwards](docs/images/versions.webp) | <img src="docs/images/phone.webp" alt="The start page on a phone" width="200"> |

## Is it any good?

A detector must not see skill where there is none. So the tests make thousands of records without any skill, and count how often it is fooled. The aim is 5 percent. These are the results of 10,000 records each:

| Record without skill | 30 results | 100 | 250 | 1,000 |
| --- | --- | --- | --- | --- |
| Normal | 5.2% | 4.9% | 4.8% | 5.0% |
| With extreme days | 6.3% | 5.7% | 5.5% | 5.0% |
| Calm and stormy times | 4.7% | 4.8% | 4.7% | 5.0% |
| One result carries over to the next | **9.7%** | 6.3% | 5.4% | 5.3% |
| Many small wins, rare large losses | 0% | 0% | 2.3% | 4.2% |
| Many small losses, rare large wins | 1.6% | 6.3% | 4.6% | 5.2% |

The bold number is a weakness: short records that carry over fool it twice as often as they should. The tests also repeat the example from the paper on the Deflated Sharpe Ratio, and separate code in Python gives the same results for the example files.

What it cannot see: versions that you do not mention, a test that knew the future, and prices at which nobody would have traded. It looks at the past only. **It is not investment advice**, and a record that passes can still lose everything.

## Use it from a program

```bash
npm run start:api
curl "http://localhost:3001/v1/check?versions=200" \
  -H "Content-Type: text/csv" --data-binary @apps/web/public/examples/coin.csv
```

```json
{
  "verdict": "luck",
  "chance": 0.0046,
  "chanceOfBest": 0.598,
  "mostVersions": 11,
  "...": "and more, see /openapi.json"
}
```

## How it works

- [Step by step, with the research and the limits](docs/how-it-works.md)
- [Architecture](docs/architecture.md)
- [Which test to trust: seven methods, compared on records without skill](docs/adr/0001-one-test-and-the-number-of-versions.md)
- [Design notes and references](docs/design.md)

Built with TypeScript, React and Fastify. The statistics have no dependencies.

## Run it

You need Node 22.18 or newer.

```bash
git clone https://github.com/zohad1/backtest-lie-detector.git
cd backtest-lie-detector
npm install
npm run dev        # http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `npm test` | Tests the statistics, the reader and the API |
| `npm run build && npm run test:e2e` | Tests the site on desktop and phone sizes. Needs Chrome |
| `npm run start:api` | Starts the API on port 3001 |

## Licence

[MIT](LICENSE)
