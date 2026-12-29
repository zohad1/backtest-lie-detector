import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const open = (page: Page, name: string) => page.getByRole('button', { name }).click();
const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name });
const upload = (page: Page, csv: string, name = 'mine.csv') =>
  page
    .getByLabel('Drop a file')
    .setInputFiles({ name, mimeType: 'text/csv', buffer: Buffer.from(csv) });

test.beforeEach(({ page }) => page.goto('/'));

test('with more people, the best one looks better, but means less', async ({ page }) => {
  const people = page.getByRole('slider', { name: 'People who toss a coin' });
  const picture = page.getByRole('img');
  await expect(picture).toHaveAccessibleName(/200 people .* ends at \+4,400/);
  await people.fill('0');
  await expect(picture).toHaveAccessibleName(/Lines of 1 /);
  await people.press('End');
  await expect(picture).toHaveAccessibleName(/Lines of 1000 /);
  const before = await picture.getAttribute('aria-label');
  await page.getByRole('button', { name: 'Toss again' }).click();
  await expect(picture).not.toHaveAccessibleName(before ?? '');
});

test('the lucky winner is found out by one honest answer', async ({ page }) => {
  await open(page, 'The winner');
  await expect(title(page, 'Luck alone hardly explains this')).toBeVisible();
  const versions = page.getByLabel('How many versions did you try');
  await versions.fill('4');
  await expect(versions).toHaveAttribute('aria-valuetext', '10');
  await expect(title(page, 'Luck alone hardly explains this')).toBeVisible();
  await versions.fill('8');
  await expect(versions).toHaveAttribute('aria-valuetext', '200');
  await expect(title(page, 'Luck is enough to explain this')).toBeVisible();
});

test('the other examples', async ({ page }) => {
  await open(page, 'The patient one');
  await expect(page.getByText('no more than 7,346 versions')).toBeVisible();
  await page.getByLabel('Take off for costs').fill('14');
  await expect(title(page, 'Luck is enough to explain this')).toBeVisible();
  await page.getByLabel('Take off for costs').fill('30');
  await expect(title(page, 'It lost money')).toBeVisible();

  await page.getByRole('button', { name: 'Another record' }).click();
  await open(page, 'The one who never loses');
  await expect(title(page, 'Nobody can know yet')).toBeVisible();

  await page.goBack();
  await open(page, 'The engineer');
  await expect(title(page, 'The best one is just the luckiest')).toBeVisible();
  await expect(page.getByText('“25 and 90 days”')).toBeVisible();
  await expect(page.getByText('63%')).toBeVisible();
});

test('an own file, with another column and another meaning', async ({ page }) => {
  const lines = Array.from(
    { length: 60 },
    (_, i) => `${i % 3 ? 5 : -4},${100 + i},${i % 2 ? 1 : -2}`,
  );
  await upload(page, ['Profit,Balance,Swap', ...lines].join('\n'));
  await expect(page.getByText('mine.csv')).toBeVisible();
  await expect(page.getByText('40 : 20')).toBeVisible();
  await page.getByLabel('Column').selectOption('Swap');
  await expect(title(page, 'It lost money')).toBeVisible();
  await page.getByLabel('Column').selectOption('Balance');
  await expect(page.getByLabel('It shows')).toHaveValue('equity');
  await expect(page.getByText('59 : 0')).toBeVisible();
  // A balance can also be read as results, but a swap cannot be the value of an account.
  await page.getByLabel('Column').selectOption('Swap');
  await expect(title(page, 'It lost money')).toBeVisible();
  await page.getByLabel('It shows').selectOption('equity');
  await expect(page.getByRole('alert')).toContainText('cannot be the value of an account');
  await expect(title(page, 'It lost money')).toBeVisible();
});

test('files that cannot be used are explained', async ({ page }) => {
  const alert = page.getByRole('alert');
  await upload(page, 'hello\nworld');
  await expect(alert).toHaveText('No column with numbers was found in this file.');
  await upload(page, '1\n1\n1\n1\n1');
  await expect(alert).toHaveText('All results are the same.');
  await upload(page, 'x', 'report.xlsx');
  await expect(alert).toContainText('save this as CSV first');
  await upload(page, '1\n-1\n2\n-2\n3');
  await expect(title(page, 'Nobody can know yet')).toBeVisible();
});

test('a long record is quick', async ({ page }) => {
  const lines = Array.from({ length: 100_000 }, (_, i) => ((i * 7919) % 201) - 99);
  await upload(page, lines.join('\n'));
  await expect(page.getByRole('heading', { name: 'Five more questions' })).toBeVisible();
});

test('nothing about a file leaves the device', async ({ page, baseURL }) => {
  const sent: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET' || !request.url().startsWith(baseURL ?? ''))
      sent.push(`${request.method()} ${request.url()}`);
  });
  await upload(page, Array.from({ length: 50 }, (_, i) => (i % 3 ? 7 : -5)).join('\n'));
  await expect(page.getByRole('heading', { name: 'Five more questions' })).toBeVisible();
  expect(sent).toEqual([]);
});

test('no violations, no errors, and nothing hangs over the edge', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', ({ message }) => errors.push(message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  const inspect = async () => {
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThan(1);
  };
  await page.reload();
  await inspect();
  for (const name of ['The winner', 'never loses', 'The engineer']) {
    await open(page, name);
    await expect(page.getByRole('heading', { name: 'What this machine cannot see' })).toBeVisible();
    await inspect();
    await page.goBack();
  }
  expect(errors).toEqual([]);
});
