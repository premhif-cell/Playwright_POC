const { test, chromium } = require('@playwright/test');


// Helper for Phase 5: Send Email
async function phase5SendEmail(appianPage) {
  try {
    await appianPage.bringToFront();
    // Wait for and click "All Cases"
    const allCasesLink = appianPage.getByRole('link', { name: 'All Cases' });
    await allCasesLink.waitFor({ state: 'visible', timeout: 20000 });
    await allCasesLink.click();
    console.log('Clicked All Cases');

    // Wait for any case link with prefix and click the first one
    const casePrefixes = ['CAI-', 'HII-', 'DAI-', 'CCI-', 'CQI-'];
    await appianPage.waitForFunction((prefixes) => {
      const links = Array.from(document.querySelectorAll('a'));
      return links.some(link => prefixes.some(prefix => link.textContent && link.textContent.trim().startsWith(prefix)));
    }, casePrefixes, { timeout: 20000 });

    const allLinks = await appianPage.locator('a').all();
    let foundCase = false;
    for (const link of allLinks) {
      const text = await link.textContent();
      if (text) {
        for (const prefix of casePrefixes) {
          if (text.trim().startsWith(prefix)) {
            await link.click();
            foundCase = true;
            console.log(`Clicked case link: ${text.trim()}`);
            break;
          }
        }
      }
      if (foundCase) break;
    }
    if (!foundCase) {
      throw new Error('No case link found with required prefix');
    }

    // Click Mailbox
    const mailboxLink = appianPage.getByRole('link', { name: 'Mailbox' });
    await mailboxLink.waitFor({ state: 'visible', timeout: 20000 });
    await mailboxLink.click();
    console.log('Clicked Mailbox link');

    // Click NEW EMAIL
    const newEmailBtn = appianPage.getByRole('button', { name: 'NEW EMAIL NEW EMAIL Primary' });
    await newEmailBtn.waitFor({ state: 'visible', timeout: 20000 });
    await newEmailBtn.click();
    console.log('Clicked NEW EMAIL button');

    // Fill To field
    const toTextbox = appianPage.getByTestId('EmbeddedApp_WrapperDiv').getByRole('textbox', { name: 'To' });
    await toTextbox.waitFor({ state: 'visible', timeout: 20000 });
    await toTextbox.fill('abc@socialworkengland.org.uk');
    console.log('Filled To field');

    // Click Add
    const addBtn = appianPage.getByRole('button', { name: 'Add' });
    await addBtn.waitFor({ state: 'visible', timeout: 20000 });
    await addBtn.click();
    console.log('Clicked Add button');

    // Fill Subject
    const subjectBox = appianPage.getByRole('textbox', { name: 'Subject' });
    await subjectBox.waitFor({ state: 'visible', timeout: 20000 });
    await subjectBox.fill('Demo');
    console.log('Filled Subject field');

    // Click the warning checkbox for non-linked contact
    let checkboxClicked = false;
    try {
      const warningLabel = appianPage.locator('label.CheckboxGroup---choice_label.CheckboxGroup---inLightBackground', { hasText: 'You are about to send an email to a non-linked contact' });
      await warningLabel.waitFor({ state: 'visible', timeout: 10000 });
      const forAttr = await warningLabel.getAttribute('for');
      if (forAttr) {
        const warningCheckbox = appianPage.locator(`input[type="checkbox"]#${forAttr}`);
        await warningCheckbox.waitFor({ state: 'visible', timeout: 10000 });
        await warningCheckbox.click();
        if (await warningCheckbox.isChecked()) {
          checkboxClicked = true;
          console.log('Checked warning checkbox for non-linked contact');
        } else {
          console.error('Checkbox for non-linked contact was not checked after click!');
        }
      }
    } catch (e) {
      console.error('Could not find or click the warning checkbox for non-linked contact:', e.message);
    }
    if (!checkboxClicked) {
      try {
        const checkbox = appianPage.locator('.CheckboxGroup---choice_label.CheckboxGroup---inLightBackground');
        await checkbox.waitFor({ state: 'visible', timeout: 10000 });
        await checkbox.click();
        console.log('Checked FYI checkbox (fallback)');
      } catch (e) {
        console.error('Could not find or click the FYI checkbox:', e.message);
      }
    }

    // Fill email body in rich text area
    const wrapper = appianPage.getByTestId('EmbeddedApp_WrapperDiv');
    const iframe1 = wrapper.locator('iframe');
    await iframe1.waitFor({ state: 'attached', timeout: 20000 });
    const frame1 = await iframe1.first().contentFrame();
    const iframe2 = frame1.locator('iframe[title=" Rich Text Area. Press ALT-0 for help."]');
    await iframe2.waitFor({ state: 'attached', timeout: 20000 });
    const frame2 = await iframe2.first().contentFrame();
    const tinymce = frame2.locator('#tinymce');
    await tinymce.waitFor({ state: 'visible', timeout: 20000 });
    await tinymce.click();
    console.log('Clicked into rich text area');
    const para = frame2.getByRole('paragraph').nth(1);
    await para.waitFor({ state: 'visible', timeout: 20000 });
    await para.click();
    await tinymce.fill('\n\n\nFYI\n\n   \n');
    console.log('Filled email body');

    // Click SEND
    const sendBtn = appianPage.getByRole('button', { name: 'SEND' });
    await sendBtn.waitFor({ state: 'visible', timeout: 20000 });
    await sendBtn.click();
    console.log('Clicked SEND button');
    console.log('✓ Email composed and sent');
  } catch (error) {
    console.log('PHASE 5 (Send Email) error:', error.message);
  }
}

test('Send Email in Appian', async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const appianPage = await context.newPage();
  await appianPage.bringToFront();
  await appianPage.goto('https://socialworkenglanddev.appiancloud.com/suite/?signin=native');
  await appianPage.getByRole('textbox', { name: 'Username' }).fill('Chandru.Radhakrishnan');
  await appianPage.getByRole('textbox', { name: 'Password' }).fill('4321@LakshanPR');
  await appianPage.getByRole('button', { name: 'Sign In' }).click();
  await appianPage.waitForTimeout(5000);
  await phase5SendEmail(appianPage);
  await context.close();
  await browser.close();
});
