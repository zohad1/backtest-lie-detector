# How it works

## 1. Read the file

The reader finds the separator, decimal commas, dates and names. It knows that TradingView writes two lines for each trade, and turns files round that start with the newest line. If it chooses the wrong column, you can choose another.

There are three kinds of files: results of trades or days, the value of an account, and one column for each version.

## 2. How good is the record?

The Sharpe ratio is the average result, divided by how much the results jump around. A steady small profit can be better than a wild large one. All results are compared as they are in the file, without turning them into years.

## 3. How often does luck do that?

A trader without skill also gets a Sharpe ratio above zero in half of all cases. The longer the record, the smaller these lucky ones are. The formula is the [Probabilistic Sharpe Ratio](https://doi.org/10.3905/jpm.2014.40.5.094), which also looks at the shape:

- **Rare large losses** make a record less certain than it looks.
- **Results that carry over** say less than their number. If a good day is followed by a good day, 100 days may only be worth 50. This is only corrected if it is clearly not a coincidence.

## 4. How many did you try?

If one try gets this lucky in 5 of 1,000 cases, then the best of 200 does so in 60 of 100. That is `1 − (1 − 0.005)^200`. The same formula, turned round, gives the number on the dial where the red part begins.

"Luck is enough" is the verdict if this chance is 5 percent or more. That is the usual level in science. It is a convention, not a law of nature.

## 5. All versions in one file

Then no number has to be told, and two things are measured:

- **Would you have chosen well?** The time is cut into 16 blocks. Half of them are the past, half are the future, and this is done in all 12,870 ways. In each, we choose the winner of the past and look at it in the future. How often it lands in the lower half is the [Probability of Backtest Overfitting](https://doi.org/10.21314/JCF.2016.322).
- **Is the best one more than lucky?** The days are shuffled 1,000 times, for all versions together, after the average of each version is taken away. How often does the best one look as good as yours?

The first number depends a little on where the blocks begin. For the example with 100 versions it is 63 percent. If the time is cut a few days differently, it is 60 to 64.

## 6. Five more questions

They look for things that a single number hides: a few good days that carry everything, a rare large loss, a second half that no longer works, results that are counted twice, and a record that is too short. Only the fourth is part of the verdict, together with the least number of results, wins and losses.

## Limits

- **It believes you.** If you tried 500 versions and say 5, it is wrong. Ideas that you dropped early count too, and so do those that others tried before they told you.
- **It does not know how the test was made.** A test that uses tomorrow's prices has real "skill", and passes.
- **The future can be different.** A real advantage can end.
- **Luck is not the only other explanation.** If the market went up, everybody was good. Add a column named "Benchmark" to take that off.

## Questions that people ask

**The verdict is "Luck is enough". So I have no skill?**
Nobody can tell from this record. A small advantage needs many results before it shows. The last of the five questions says how many.

**I tried one version. Why does the dial matter?**
Then leave it at 1. But think of the indicators that you looked at first, the markets where it did not work, and the dates that you changed.

**Is a passed test enough to trade?**
No. It only says that one explanation, luck, is unlikely. This is not investment advice.

**Is my file sent anywhere?**
No. The site has no server that could receive it, and a test checks that no request leaves the page. The API is separate. It writes down when it was asked, but never the file.
