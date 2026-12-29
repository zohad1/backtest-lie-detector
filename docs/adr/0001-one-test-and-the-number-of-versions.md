# 1. One test for luck, and Šidák for the number of versions

**Status:** accepted, December 2026

## The question

There are many ways to ask whether a record is more than luck. Trading records are difficult: some have extreme days, some win nearly always and lose a lot once, and in some a good day follows a good day. Which method is fooled least?

## First comparison: one record

Seven methods got 1,500 or more records without any skill, of six kinds. A method that allows 5 percent false alarms should give 5 percent. This is for 250 results:

| | Normal | Extreme days | Calm and storm | Carries over | Rare large losses | Rare large wins |
| --- | --- | --- | --- | --- | --- | --- |
| t-test | 5.1 | 5.6 | 4.5 | **11.5** | 7.0 | 2.9 |
| Newey-West | 4.9 | 5.5 | 4.2 | 7.2 | **9.7** | 3.1 |
| Flip signs | 4.7 | 5.6 | 4.7 | **11.3** | **9.8** | 2.7 |
| Bootstrap | 4.8 | 5.7 | 4.3 | **11.5** | 1.3 | 4.6 |
| Bootstrap in blocks | 4.9 | 5.9 | 5.0 | 7.1 | 2.5 | 5.4 |
| Probabilistic Sharpe Ratio | 4.9 | 5.8 | 4.3 | **11.3** | 3.3 | 4.6 |
| **The same, corrected for carrying over** | 5.1 | 5.5 | 4.2 | 4.8 | 3.3 | 4.6 |

The last one is the best, and it is a formula. 1,500 records took 0.1 seconds. The bootstrap in blocks took 92, too long for a dial that answers while you turn it.

With 30 results, rare large losses fooled it in 22 percent of the records, because most of these records had no loss yet. No method can see a loss that has not happened. So a verdict needs at least 30 results, with five wins and five losses among them.

## Second comparison: the best of many versions

Here, 100 traders without skill were made, and only the best was shown. In a second round, one of them had real skill.

| | False alarms | Skill found |
| --- | --- | --- |
| No correction | 99.8% | 100% |
| Deflated Sharpe Ratio, with the spread between versions | 0.2% | 33% |
| Deflated Sharpe Ratio, with a spread of 1/T | 0.2% | 42% |
| **Šidák** | **5.0%** | **78%** |

The Deflated Sharpe Ratio compares a record with the *average* best of 100. To pass at 95 percent, it must be much better than that. It is a strict test, and that can be what you want. But then "5 percent" does not mean 5 percent false alarms.

## Decision

- The verdict uses the Probabilistic Sharpe Ratio, corrected for carrying over, and Šidák's formula for the number of versions.
- The Deflated Sharpe Ratio is shown, because many people know it. It does not change the verdict.
- If the file has all versions, their days are shuffled together ([White, 2000](https://doi.org/10.1111/1468-0262.00152)). Šidák treats 100 similar versions like 100 different ones. In our test with very similar versions, it gave 0.4 percent false alarms instead of 5, so it was too strict.

## What this costs

Somebody who tells us 100 similar versions as a number gets a verdict that is too strict. The site cannot know how similar they are. Short records that carry over still fool it in up to 10 percent of cases.
