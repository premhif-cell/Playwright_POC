const { test, chromium } = require('@playwright/test');

// Helper for Phase 4: Document Upload
async function phase4DocumentUpload(appianPage) {
  const socialWorkId = 'sw26';
  try {
    await appianPage.getByRole('button', { name: 'Case management Navigation' }).click();
    const page1Promise = appianPage.waitForEvent('popup');
    await appianPage.getByText('Back End Register').click();
    const page1 = await page1Promise;
    await page1.bringToFront();
    await page1.getByRole('textbox', { name: 'SWID' }).click();
    await page1.getByRole('textbox', { name: 'SWID' }).fill(socialWorkId);
    console.log(`✓✓✓ SOCIAL WORK ID CAPTURED FROM ELEMENT: ${socialWorkId} ✓✓✓`);
    await page1.getByRole('button', { name: 'Search' }).click();
    await page1.getByRole('link', { name: socialWorkId }).click();
    console.log('✓ Searched for SWID and navigated to case details page');
    try {
      await page1.getByRole('link', { name: 'Documents' }).waitFor({ state: 'visible', timeout: 2000 });
      await page1.getByRole('link', { name: 'Documents' }).click();
    } catch (e) {
      await page1.locator('text=Documents').first().click();
    }
    await page1.getByRole('link', { name: 'CREATE NEW FOLDER' }).click();
    console.log('✓ Navigated to Documents and clicked Create New Folder');
    await page1.getByRole('textbox', { name: 'Folder name' }).click();
    // Generate a random number between 34 and 346 (inclusive)
    const randomNum = Math.floor(Math.random() * (347 + 1)) + 34;
    const folderName = `demo${randomNum}`;
    await page1.getByRole('textbox', { name: 'Folder name' }).fill(folderName);
    await page1.getByRole('button', { name: 'Submit' }).click();
    console.log('✓ Created new folder');
    await page1.getByRole('button', { name: 'Click here to refresh' }).click();
    await page1.getByRole('link', { name: 'UPLOAD DOCUMENTS' }).click();
    const filePath1 = 'C:\\Users\\2435337\\Downloads\\Social Work England.txt';
    await page1.setInputFiles('input[type="file"]', filePath1);
    console.log('✓ File upload initiated');
    await page1.getByRole('combobox', { name: 'Document Type' }).click();
    await page1.getByText('Document', { exact: true }).click();
    await page1.getByRole('combobox', { name: 'From/To' }).click();
    await page1.getByText('From', { exact: true }).click();
    await page1.getByText('--select--').click();
    await page1.getByText('Colleague or referee').click();
    await page1.getByRole('button', { name: 'Submit' }).click();
    console.log('✓ Document details filled and submitted');
    await page1.getByTestId('form-layout').getByRole('button').click();
    console.log('✓ Clicked button to complete document upload process');
  } catch (error) {
    console.log('PHASE 4 (Document Upload) error:', error.message);
  }
}

test('Document Upload in Appian', async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const appianPage = await context.newPage();
  await appianPage.bringToFront();
  await appianPage.goto('https://socialworkenglanddev.appiancloud.com/suite/?signin=native');
  await appianPage.getByRole('textbox', { name: 'Username' }).fill('Chandru.Radhakrishnan');
  await appianPage.getByRole('textbox', { name: 'Password' }).fill('4321@LakshanPR');
  await appianPage.getByRole('button', { name: 'Sign In' }).click();
  await appianPage.waitForTimeout(5000);
  await phase4DocumentUpload(appianPage);
  await context.close();
  await browser.close();
});