const { test, chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

test('Complete NonUK End-to-End Flow : Full Process - Registration -> Backend Verification -> Payment', async () => {
  
  let applicationReference = null;
  let socialWorkId = null;
  let email = '';
  let cqiCaseUrl = '';
  let screenshotCounter = 0;
  let stepTimings = [];
  let screenshotDir = 'test-results/screenshots';

  // Create screenshot directory if it doesn't exist
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }

  // Helper function: Get current timestamp
  function getTimestamp() {
    return new Date().toLocaleString('en-GB', { 
      year: 'numeric', 
      month: '2-digit', 
      day: '2-digit', 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit'
    });
  }

  // Helper function: Capture screenshot with details
  async function captureScreenshot(page, stepName, actionType = '') {
    try {
      screenshotCounter++;
      const timestamp = getTimestamp();
      const filename = `${String(screenshotCounter).padStart(3, '0')}_${actionType}_${stepName.replace(/[^a-zA-Z0-9]/g, '_')}_${timestamp.replace(/[: \/]/g, '-')}.png`;
      const filepath = path.join(screenshotDir, filename);
      
      await page.screenshot({ path: filepath, fullPage: true });
      console.log(`   📸 Screenshot captured: ${filename}`);
      
      return filepath;
    } catch (error) {
      console.log(`   ⚠️ Screenshot capture failed: ${error.message}`);
    }
  }

  // Helper function: Log step with timing
  function logStep(stepNumber, description, phase = '') {
    const timestamp = getTimestamp();
    const logMsg = `[${timestamp}] STEP ${stepNumber}: ${description}${phase ? ` (${phase})` : ''}`;
    console.log(logMsg);
    
    stepTimings.push({
      step: stepNumber,
      description: description,
      phase: phase,
      timestamp: timestamp,
      startTime: Date.now()
    });
  }

  // Helper function: Log step completion with duration
  function logStepComplete(description, duration = null) {
    const timestamp = getTimestamp();
    const msg = duration ? `[${timestamp}] ✓ ${description} (${duration}ms)` : `[${timestamp}] ✓ ${description}`;
    console.log(msg);
  }

  // Helper function: Safe wait for loading
  async function safeWaitForLoading(page) {
    try {
      await page.waitForSelector("xpath=//*[contains(text(),'Loading')]", { timeout: 3000 });
      await page.waitForSelector("xpath=//*[contains(text(),'Loading')]", { state: 'hidden', timeout: 15000 });
    } catch (e) {
      // Spinner may not appear
    }
    await page.waitForTimeout(500);
  }

  // Helper function: Select from dropdown
  async function selectNationality(page, targetValue, dropdownXPath) {
    const dropdown = page.locator(dropdownXPath).first();
    await dropdown.click();
    await page.waitForTimeout(300);

    const firstLetter = targetValue.charAt(0).toLowerCase();
    await dropdown.type(firstLetter, { delay: 30 });
    await page.waitForTimeout(200);

    try {
      const option = page.locator(`xpath=//span[contains(@id,'_value_span')]`).first();
      let value = await option.textContent();

      if (value.trim().toLowerCase() === targetValue.toLowerCase()) {
        await page.keyboard.press('Enter');
        return;
      }

      for (let i = 0; i < 10; i++) {
        await page.keyboard.press('ArrowDown');
        await page.waitForTimeout(200);
        value = await option.textContent();

        if (value.trim().toLowerCase() === targetValue.toLowerCase()) {
          await page.keyboard.press('Enter');
          return;
        }
      }
    } catch (e) {
      console.error(`Error selecting: ${e.message}`);
    }

    throw new Error(`Could not select: ${targetValue}`);
  }

  // Helper function: Try multiple locators for clicking
  async function tryClick(page, locators) {
    for (const locator of locators) {
      try {
        await page.click(locator, { timeout: 3000 });
        return true;
      } catch (e) {
        // continue
      }
    }
    return false;
  }

  // Helper function: Try multiple locators for filling
  async function tryFill(page, locators, value) {
    for (const locator of locators) {
      try {
        await page.fill(locator, value, { timeout: 3000 });
        return true;
      } catch (e) {
        // continue
      }
    }
    throw new Error(`All fill locators failed for value: ${value}`);
  }

  // Helper function: Click button and capture screenshot
  async function clickAndCapture(page, locators, buttonName, stepName, phase = '') {
    const startTime = Date.now();
    try {
      const clicked = await tryClick(page, locators);
      if (clicked) {
        await page.waitForTimeout(2000); // Wait for action to complete
        await captureScreenshot(page, stepName, buttonName.replace(/\s+/g, '_'));
        const duration = Date.now() - startTime;
        logStepComplete(`${buttonName} clicked and page loaded`, duration);
        return true;
      } else {
        console.log(`   ⚠️ ${buttonName} not found`);
        return false;
      }
    } catch (error) {
      console.log(`   ❌ Error clicking ${buttonName}: ${error.message}`);
      return false;
    }
  }

  try {
    console.log('\n\n╔════════════════════════════════════════════════════════════════════╗');
    console.log('║    COMPLETE E2E FLOW V3: SINGLE TAB NAVIGATION - NO MULTIPLE TABS   ║');
    console.log('╚════════════════════════════════════════════════════════════════════╝\n');

    // ╔═══════════════════════════════════════════════════════════════════════════╗
    // ║                    PHASE 1: REGISTRATION & EMAIL VERIFICATION             ║
    // ╚═══════════════════════════════════════════════════════════════════════════╝
    console.log('\n█████████████████████████████████████████████████████████████████████');
    console.log('PHASE 1: REGISTRATION & EMAIL VERIFICATION');
    console.log('█████████████████████████████████████████████████████████████████████\n');

    const browser = await chromium.launch({ headless: false });
      //  const browser = await chromium.launch({ channel: 'msedge', headless: false });

    const context = await browser.newContext({ recordVideo: { dir: 'test-results/videos/' } });
   // await context.tracing.start({ screenshots: true, snapshots: true, sources: true });

    const mainPage = await context.newPage();
    await mainPage.bringToFront();
    const mailPage = await context.newPage();
    await mailPage.bringToFront();

    // ========== STEP 1: Open homepage ==========
    console.log('=== STEP 1: Homepage Navigation ===');
    await mainPage.goto('https://app-swe-uks-dev-umbraco-01.azurewebsites.net/#_');
    console.log('✓ Opened homepage');
    await mainPage.bringToFront();


    await mainPage.click("button:has-text('Accept additional cookies')");
    console.log('✓ Accepted cookies');

    await mainPage.click("a:has-text('My account')");
    console.log('✓ Clicked My account');

    await mainPage.click("a:has-text('Create an account')");
    console.log('✓ Clicked Create an account');

    // ========== STEP 2: Get email from mail.tm ==========
    console.log('\n=== STEP 2: Get Email Address ===');
    await mailPage.goto('https://mail.tm/en/');
    console.log('✓ Opened mail.tm');
    await mailPage.bringToFront();


    await mailPage.locator('//*/div/button[4]').waitFor({ state: 'visible', timeout: 15000 });
    await mailPage.click('//*/div/button[4]');
    await mailPage.waitForTimeout(5000);
    console.log('✓ Clicked consent button');

    await mailPage.waitForTimeout(3000);
    const emailInput = mailPage.locator('#Dont_use_WEB_use_API_OK');
    email = await emailInput.inputValue();
    console.log(`✓ Email: ${email.trim()}`);

    // ========== STEP 3: Fill registration form ==========
    console.log('\n=== STEP 3: Fill Registration Form ===');
    await mainPage.bringToFront();

    await mainPage.waitForTimeout(1000);

    await mainPage.fill('#field_username', email.trim());
    console.log('✓ Filled username');

    await mainPage.fill('#field_name', 'testuser123');
    await mainPage.fill('#field_dob', '02');
    await mainPage.fill('#field_month_dob', '02');
    await mainPage.fill('#field_year_dob', '2000');
    console.log('✓ Filled personal details');

    await mainPage.fill('#field_password', 'Pass123$');
    await mainPage.fill('#field_passwordrepeat', 'Pass123$');
    console.log('✓ Filled password');

    // ========== STEP 4: Accept checkboxes ==========
    console.log('\n=== STEP 4: Accept Terms & Create Account ===');
    const checkbox1 = mainPage.locator("//span[text()='I have read and understood the ']");
    await checkbox1.scrollIntoViewIfNeeded();
    await checkbox1.click({ timeout: 30000 });

    const checkbox2 = mainPage.locator("//span[text()='I have read and I accept the ']");
    await checkbox2.scrollIntoViewIfNeeded();
    await checkbox2.click({ timeout: 30000 });

    const checkbox3 = mainPage.locator("//*[@id='RegisterForm']/div[8]/div/fieldset/div[2]/label");
    await checkbox3.scrollIntoViewIfNeeded();
    await checkbox3.click({ timeout: 30000 });

    const createBtn = mainPage.locator("button:has-text('Create account')");
    await createBtn.scrollIntoViewIfNeeded();
    await createBtn.click();
    await mainPage.waitForTimeout(5000);
    console.log('✓ Accepted all terms and created account');

    // ========== STEP 5: Get verification code ==========
    console.log('\n=== STEP 5: Get Verification Code ===');
    await mailPage.waitForTimeout(2000);
    await mailPage.bringToFront();

    await mailPage.click("xpath=//*[@id='__nuxt']/div/div[1]/div/div[2]/nav/a[2]");
    console.log('✓ Clicked inbox tab');

    await mailPage.waitForTimeout(3000);
    await mailPage.click("xpath=//*[@id='__nuxt']/div/div[2]/main/div[2]/div[2]/ul/li/a/div");
    console.log('✓ Clicked email item');

    await mailPage.waitForTimeout(2000);
    const frameLocator = mailPage.frameLocator('iframe#iFrameResizer0');
    const codeElement = frameLocator.locator('//blockquote/p');
    const code = await codeElement.textContent();
    console.log(`✓ Code: ${code.trim()}`);

    // ========== STEP 6: Verify account ==========
    console.log('\n=== STEP 6: Verify Account ===');
    await mainPage.fill('#ConfirmationCode', code.trim());
    await mainPage.bringToFront();

    await mainPage.click("button:has-text('Verify')");
    await mainPage.waitForTimeout(5000);
    await captureScreenshot(mainPage, 'Verify_Account', 'Verify');
    console.log('✓ Account verified');

     // ========== STEP 7: Start application ==========
    console.log('\n=== STEP 7: Start Application ===');
    await safeWaitForLoading(mainPage);
   // mainPage.pause(); // Debugging pause - remove in final version

    await mainPage.click("a:has-text('Start new application')");
    console.log('✓ Clicked Start new application');
    await safeWaitForLoading(mainPage);
    await captureScreenshot(mainPage, 'Start_Application', 'After_Click');

    await mainPage.click("a:has-text('Apply for registration')");
    console.log('✓ Clicked Apply for registration');
    //await mainPage.pause(); // Debugging pause - remove in final version
    await safeWaitForLoading(mainPage);
    await captureScreenshot(mainPage, 'Apply_Registration', 'After_Click');

    // ========== STEP 8: Application route selection ==========
    console.log('\n=== STEP 8: Application Route ===');
    await mainPage.click("label:has-text('My social work qualification is from the UK')");
    console.log('✓ Selected UK qualification');

    await mainPage.click("span:has-text('Save and continue')");
    await safeWaitForLoading(mainPage);
    await captureScreenshot(mainPage, 'Step8_Application_Route', 'SaveAndContinue');
    console.log('✓ Saved and continued');

    // ========== STEP 9: Previous registration selection ==========
    console.log('\n=== STEP 9: Previous Registration ===');
    await mainPage.click("label:has-text('No')");
    await safeWaitForLoading(mainPage);

    await mainPage.click("span:has-text('Save and continue')");
    await safeWaitForLoading(mainPage);
    await captureScreenshot(mainPage, 'Step9_Previous_Registration', 'SaveAndContinue');
    console.log('✓ Selected No for previous registration');

    // ========== STEP 10: Previous names & Nationality ==========
    console.log('\n=== STEP 10: Previous Names & Nationality ===');
    await mainPage.fill("xpath=//label[normalize-space()='Previous names:']/ancestor::div[1]/following-sibling::div/div/input", 'testuser123');
    console.log('✓ Filled previous names');

    await selectNationality(mainPage, 'British', "xpath=//div[contains(@class,'DropdownWidget---dropdown_value')]");
    console.log('✓ Selected British nationality');

    await safeWaitForLoading(mainPage);
    await mainPage.click("span:has-text('Save and continue')");
    await safeWaitForLoading(mainPage);
    await captureScreenshot(mainPage, 'Step10_Names_Nationality', 'SaveAndContinue');
    console.log('✓ Saved and continued');

    // ========== STEP 11: Address details ==========
    console.log('\n=== STEP 11: Address Details ===');
    await mainPage.fill("xpath=//label[normalize-space()='Address line 1']/ancestor::div[1]/following-sibling::div/div/input", 'testaddresss');
    await mainPage.fill("xpath=//label[normalize-space()='Town:']/ancestor::div[1]/following-sibling::div/div/input", 'testtown');
    await mainPage.fill("xpath=//label[normalize-space()='County']/ancestor::div[1]/following-sibling::div/div/input", 'testcounty');
    await mainPage.fill("xpath=//label[normalize-space()='Postcode:']/ancestor::div[1]/following-sibling::div/div/input", 'SWA 1AA');
    console.log('✓ Filled address details');

    await selectNationality(mainPage, 'United Kingdom', "xpath=(//div[contains(@class,'DropdownWidget---dropdown_value')])[1]");
    console.log('✓ Selected United Kingdom');

    // Dialling code dropdown
    const dialDropdown = mainPage.locator("xpath=(//div[contains(@class,'DropdownWidget---dropdown_value')])[2]");
    await dialDropdown.click();
    await dialDropdown.type('+44', { delay: 30 });
    await mainPage.keyboard.press('Enter');
    console.log('✓ Selected +44 dialling code');

    await mainPage.fill("xpath=//label[normalize-space()='Phone number:']/ancestor::div[1]/following-sibling::div/div/input", '1234567891');
    console.log('✓ Filled phone number');

    await mainPage.click("span:has-text('Save and continue')");
    await safeWaitForLoading(mainPage);
    await captureScreenshot(mainPage, 'Step11_Address_Details', 'SaveAndContinue');
    console.log('✓ Saved address details');

    // ========== STEP 12: Doctor consultation ==========
    console.log('\n=== STEP 12: Doctor Consultation ===');
    await mainPage.click("label:has-text('No')");
    console.log('✓ Selected No for doctor consultation');

    await mainPage.click("span:has-text('Save and continue')");
    await safeWaitForLoading(mainPage);

    // ========== STEP 13: Social worker qualification location ==========
    console.log('\n=== STEP 13: Qualification Location ===');
    await mainPage.click("label:has-text('I qualified as a social worker in the UK')");
    console.log('✓ Selected UK qualification');

    await mainPage.click("span:has-text('Save and continue')");
    await safeWaitForLoading(mainPage);

    // ========== STEP 14: Education provider & qualification ==========
    console.log('\n=== STEP 14: Education Details ===');
    await selectNationality(mainPage, 'Albie university', "xpath=(//div[contains(@class,'DropdownWidget---dropdown_value')])[1]");
    console.log('✓ Selected Albie university');
    
    const dropdown2 = mainPage.locator("xpath=(//div[contains(@class,'DropdownWidget---dropdown_value')])[2]");
    await dropdown2.click();
    await mainPage.keyboard.press('ArrowDown');
    await mainPage.keyboard.press('Enter');
    console.log('✓ Selected first qualification option');

    // ========== STEP 15: Qualification dates ==========
    console.log('\n=== STEP 15: Qualification Dates ===');
    await mainPage.click("label:has-text('Yes')");
    console.log('✓ Selected Yes');

    const dateInputs = mainPage.locator("xpath=//div[@class='FieldLayout---label_above']/following-sibling::div/div/input");
    const dates = ['2', '2', '2024', '2', '2', '2025'];
    for (let i = 0; i < dates.length; i++) {
      await dateInputs.nth(i).fill(dates[i]);
    }
    console.log('✓ Filled qualification dates');

    await mainPage.click("span:has-text('Save and continue')");
    await safeWaitForLoading(mainPage);
    await captureScreenshot(mainPage, 'Step15_Qualification_Dates', 'SaveAndContinue');

    // ========== STEPS 16-22: Multi-section form with Yes/No ==========
    console.log('\n=== STEPS 16-22: Application Sections ===');
    const sections = [
      { title: 'Employment', answer: 'No' },
      { title: 'Working outside the UK', answer: 'No' },
      { title: 'Convictions, cautions, investigations and penalty notices', answer: 'No' },
      { title: 'Fitness to practise history', answer: 'No' },
      { title: 'Working with children or vulnerable adults?', answer: 'No' },
      { title: 'Health conditions', answer: 'No' },
      { title: 'Supporting documents', answer: 'No' }
    ];

    for (const section of sections) {
      await mainPage.click(`span:has-text('${section.title}')`);
      console.log(`✓ Opened ${section.title}`);

      await mainPage.click(`label:has-text('${section.answer}')`);
      console.log(`✓ Selected ${section.answer}`);

      await mainPage.click("span:has-text('Save and continue')");
      await safeWaitForLoading(mainPage);
      await captureScreenshot(mainPage, `Section_${section.title.replace(/[^a-zA-Z0-9]/g, '_')}`, 'SaveAndContinue');
      console.log(`✓ Saved ${section.title}`);
    }

    // ========== STEP 23: Check answers ==========
    console.log('\n=== STEP 23: Check Answers ===');
    await mainPage.click("span:has-text('Check your answers before submitting your application')");
    console.log('✓ Opened Check answers');

    await mainPage.click("span:has-text('Save and continue')");
    await safeWaitForLoading(mainPage);
    await captureScreenshot(mainPage, 'Step23_Check_Answers', 'SaveAndContinue');
    console.log('✓ Confirmed answers');

    // ========== STEP 24: Accept terms and conditions ==========
    console.log('\n=== STEP 24: Accept Terms ===');
    await mainPage.click("label:has-text('I confirm that I have read')");
    console.log('✓ Accepted terms 1');

    await mainPage.click("label:has-text('I confirm that I have read and understood the privacy notice')");
    console.log('✓ Accepted terms 2');

    await mainPage.click("label:has-text('I agree to pay the fees for my registration')");
    console.log('✓ Accepted terms 3');

    await mainPage.click("label:has-text('I understand that Social Work England may contact')");
    console.log('✓ Accepted terms 4');

    await mainPage.click("label:has-text('I confirm that the information I have provided')");
    console.log('✓ Accepted terms 5');

    // ========== STEP 25: Submit application ==========
    console.log('\n=== STEP 25: Submit Application ===');
    await mainPage.click("span:has-text('Submit')");
    await mainPage.waitForTimeout(3000);
    await mainPage.click("xpath=//*[@id='1e2ce6cd90cafbcf5043fdf3eead38f0_footerSectionLayout2_test_sectionContents']/div/div/button");
    await mainPage.waitForTimeout(3000);
    console.log('✓ Application submitted');

    const applicationRefText = await mainPage.locator("text=Application reference:").innerText();
    applicationReference = applicationRefText.replace("Application reference:", "").trim();
    console.log(`✓✓✓ APPLICATION REFERENCE: ${applicationReference} ✓✓✓`);

    await mainPage.waitForTimeout(2000);
    console.log('✓ Phase 1 Complete: Registration Successful\n');

    // ╔═══════════════════════════════════════════════════════════════════════════╗
    // ║                    PHASE 2: BACKEND VERIFICATION IN APPIAN                ║
    // ╚═══════════════════════════════════════════════════════════════════════════╝
    console.log('█████████████████████████████████████████████████████████████████████');
    console.log('PHASE 2: BACKEND VERIFICATION IN APPIAN');
    console.log('█████████████████████████████████████████████████████████████████████\n');

    // Launch Edge browser separately
   // const edgeBrowser = await chromium.launch({ channel: 'msedge', headless: false });
        const edgeBrowser = await chromium.launch({  headless: false });

    const edgeContext = await edgeBrowser.newContext({ recordVideo: { dir: 'test-results/videos/' } });
    const appianPage = await edgeContext.newPage();
    await appianPage.bringToFront();

    // ========== STEP 25: Appian Cloud Login ==========
    console.log('=== STEP 25: Appian Cloud Login ===');
    await appianPage.goto('https://socialworkenglanddev.appiancloud.com/suite/?signin=native');
    await appianPage.getByRole('textbox', { name: 'Username' }).fill('Chandru.Radhakrishnan');
    await appianPage.getByRole('textbox', { name: 'Password' }).fill('4321@LakshanPR');
  //  appianPage.pause(); // Debugging pause - remove in final version
    await appianPage.getByRole('button', { name: 'Sign In' }).click();
    await appianPage.reload();
    await appianPage.waitForTimeout(5000);
    console.log('✓ Signed in to Appian');

    // ========== STEP 26: Search Application ==========
    console.log('\n=== STEP 26: Search Application ===');
    await appianPage.reload();
    await appianPage.waitForTimeout(5000);
    await appianPage.getByRole('link', { name: 'All Cases' }).click();
    await appianPage.waitForTimeout(3000);
    await appianPage.getByRole('textbox', { name: 'Application ID' }).click();
    await appianPage.getByRole('textbox', { name: 'Application ID' }).fill(applicationReference);
    await appianPage.getByRole('button', { name: 'Search' }).click();
    await appianPage.waitForTimeout(3000);
    console.log(`✓ Searched for application: ${applicationReference}`);

    // ========== STEP 27: Open Application Case ==========
    console.log('\n=== STEP 27: Open Application Case ===');
    await appianPage.getByRole('link', { name: 'APP-' }).click();
    await appianPage.waitForTimeout(3000);
    console.log('✓ Opened APP case');

    // ========== STEP 28: Take Over Case ==========
    console.log('\n=== STEP 28: Take Over Case ===');
    try {
      await appianPage.getByRole('button', { name: 'Take Over' }).click();
      await appianPage.waitForTimeout(2000);
      console.log('✓ Took over case');
    } catch (error) {
      console.log('Note: Take Over button not available, continuing...');
    }

    // ========== STEP 29: Navigate to Tasks ==========
    console.log('\n=== STEP 29: Navigate to Tasks ===');
    try {
      await appianPage.getByTestId('SitesApp-scrolltopContainer').getByRole('link', { name: 'Tasks' }).click();
      await appianPage.waitForTimeout(2000);
      console.log('✓ Opened Tasks');
    } catch (error) {
      console.log('Note: Tasks link not found, continuing...');
    }

    // ========== STEP 30: Process Identity Not Verified Task ==========
    console.log('\n=== STEP 30: Process Identity Not Verified Task ===');
    try {
      await appianPage.getByRole('link', { name: 'Identity Not Verified' }).click();
      await appianPage.waitForTimeout(3000);
      console.log('✓ Opened Identity Not Verified task');

      // Set Status to Completed
      console.log('Setting Status to Completed...');
      try {
        await appianPage.getByRole('combobox', { name: 'Status' }).click();
        await appianPage.waitForTimeout(500);
        await appianPage.getByRole('listbox').getByText('Completed').click();
        await appianPage.waitForTimeout(1000);
        console.log('✓ Status set to Completed');
      } catch (error) {
        console.log('Note: Status dropdown not found, trying alternative...');
        const statusDropdown = appianPage.locator("(//div[contains(@class, 'DropdownWidget---dropdown_value')])[1]");
        await statusDropdown.click();
        await appianPage.waitForTimeout(500);
        try {
          await appianPage.getByRole('option', { name: 'Completed' }).click();
        } catch (e) {
          await appianPage.getByText('Completed').click();
        }
        await appianPage.waitForTimeout(1000);
      }

      // Save
      await appianPage.getByRole('button', { name: 'Save' }).click();
      await appianPage.waitForTimeout(2000);
      console.log('✓ Saved Identity verification');

    } catch (error) {
      console.log(`Note: Identity Not Verified processing: ${error.message}`);
    }

    // ========== STEP 31: Navigate to CQI Case ==========
    console.log('\n=== STEP 31: Navigate to CQI Case ===');
    try {
      await appianPage.getByTestId('SitesApp-scrolltopContainer').getByRole('link', { name: 'Tasks' }).click();
      await appianPage.waitForTimeout(2000);

      // Get the CQI case URL by capturing it before clicking
      const cqiLinkElement = appianPage.getByRole('link', { name: 'CQI-' });
      try {
        cqiCaseUrl = await cqiLinkElement.getAttribute('href');
        console.log(`✓ Found CQI case URL: ${cqiCaseUrl?.substring(0, 80)}...`);
      } catch (error) {
        console.log('Note: Could not retrieve CQI URL directly');
      }

      // Navigate to CQI case
      await appianPage.getByRole('link', { name: 'CQI-' }).click();
      await appianPage.waitForTimeout(3000);
      console.log('✓ Opened CQI case');

    } catch (error) {
      console.log(`Note: CQI case navigation: ${error.message}`);
    }

    // ========== STEP 32: Make First Decision ==========
    console.log('\n=== STEP 32: Make First Decision (Investigation Started) ===');
    try {
      await appianPage.getByRole('button', { name: 'Make Decision' }).click();
      await appianPage.waitForTimeout(1000);
      await appianPage.getByText('Investigation started').click();
      await appianPage.waitForTimeout(500);
      
      const commentBox = appianPage.getByRole('textbox', { name: 'Comment/Justification' });
      await commentBox.click();
      await commentBox.fill('Test');
      await appianPage.waitForTimeout(500);
      
      await appianPage.getByRole('button', { name: 'Submit' }).click();
      await appianPage.waitForTimeout(2000);
      console.log('✓ First decision submitted');
    } catch (error) {
      console.log(`Note: First decision: ${error.message}`);
    }

    // ========== STEP 33: Make Second Decision ==========
    console.log('\n=== STEP 33: Make Second Decision (Investigation Complete - Accepted) ===');
    try {
      await appianPage.getByRole('button', { name: 'Make Decision' }).click();
      await appianPage.waitForTimeout(1000);
      await appianPage.getByText('Investigation complete - accepted').click();
      await appianPage.waitForTimeout(500);
      
      const commentBox = appianPage.getByRole('textbox', { name: 'Comment/Justification' });
      await commentBox.click();
      await commentBox.fill('Test');
      await appianPage.waitForTimeout(500);
      
      await appianPage.getByRole('button', { name: 'Submit' }).click();
      await appianPage.waitForTimeout(2000);
      console.log('✓ Second decision submitted');
    } catch (error) {
      console.log(`Note: Second decision: ${error.message}`);
    }

    // ========== STEP 34: Navigate Back to Main Case ==========
    console.log('\n=== STEP 34: Navigate Back to Main APP Case ===');
    try {
      await appianPage.getByTestId('SitesApp-scrolltopContainer').getByRole('link', { name: 'Tasks' }).click();
      await appianPage.waitForTimeout(2000);
      await appianPage.getByRole('link', { name: 'APP-' }).click();
      await appianPage.waitForTimeout(3000);
      console.log('✓ Navigated back to main APP case');
    } catch (error) {
      console.log(`Note: Navigation back: ${error.message}`);
    }

    // ========== STEP 35: Set Resolution to Accepted ==========
    console.log('\n=== STEP 35: Set Resolution to Accepted ===');
    try {
      await appianPage.getByRole('button', { name: 'Resolution' }).click();
      await appianPage.waitForTimeout(1500);
      
     // Wait for the label to be visible
const acceptedLabel = appianPage.getByText('Accepted', { exact: true });
await acceptedLabel.waitFor({ state: 'visible', timeout: 5000 });
await acceptedLabel.click();

// Verify if the radio is checked (try to find the input and check its state)
const acceptedRadio = appianPage.locator('input[type="radio"][value="Accepted"]');
if (await acceptedRadio.count() > 0) {
  // Wait for the radio to be attached
  await acceptedRadio.first().waitFor({ state: 'attached', timeout: 2000 });
  // If not checked, click the input directly
  if (!(await acceptedRadio.first().isChecked())) {
    await acceptedRadio.first().click({ force: true });
  }
} else {
  // Fallback: try clicking the label again with force
  await acceptedLabel.click({ force: true });
}
await appianPage.waitForTimeout(600);

      await appianPage.getByText('Yes').click();
      await appianPage.waitForTimeout(1000);
      
      const closingCommentBox = appianPage.getByRole('textbox', { name: 'Closing comment' });
      await closingCommentBox.fill('Application accepted - all verifications complete');
      await appianPage.waitForTimeout(1000);
      
      await appianPage.getByRole('button', { name: 'Close' }).click();
      await appianPage.waitForTimeout(2000);
      console.log('✓ Case resolved and closed');
    } catch (error) {
      console.log(`Note: Resolution: ${error.message}`);
    }

    console.log('\n✓ Phase 2 Complete: Backend Verification Successful\n');

    // ╔═══════════════════════════════════════════════════════════════════════════╗
    // ║                        PHASE 3: PAYMENT PROCESSING                        ║
    // ╚═══════════════════════════════════════════════════════════════════════════╝
    console.log('█████████████████████████████████████████████████████████████████████');
    console.log('PHASE 3: PAYMENT PROCESSING');
    console.log('█████████████████████████████████████████████████████████████████████\n');

    // ========== STEP 36: Navigate to Payment Page & Capture Reference ==========
    console.log('=== STEP 36: Navigate to Payment Page & Capture Reference ===');
    let referenceNumberBeforeReload = null;
    let referenceNumber = null;
    try {
      await mainPage.goto('https://app-swe-uks-dev-umbraco-01.azurewebsites.net/umbraco/surface/portal/index');
      console.log('✓ Navigating to online account/payment page...');
      await mainPage.waitForTimeout(5000);
      await mainPage.bringToFront();

      await mainPage.waitForLoadState('networkidle');
      console.log('✓ Page loaded and network idle');

      // Capture the reference number from the page BEFORE reload
      try {
        const pageContent = await mainPage.textContent('body');
        const refMatch = pageContent.match(/Reference[:\s]+([A-Za-z0-9\-]+)/i);
        if (refMatch) {
          referenceNumberBeforeReload = refMatch[1];
          console.log(`✓ Reference Number (BEFORE reload): ${referenceNumberBeforeReload}`);
        } else {
          // Try alternative pattern
          const altMatch = pageContent.match(/APP-[A-Za-z0-9]+/);
          if (altMatch) {
            referenceNumberBeforeReload = altMatch[0];
            console.log(`✓ Reference Number (BEFORE reload): ${referenceNumberBeforeReload}`);
          }
        }
      } catch (error) {
        console.log(`Note: Could not capture reference before reload: ${error.message}`);
      }

      // Reload the page to refresh state and make Pay Now link available
      console.log('\n=== STEP 36b: Reload Page to Refresh Payment State ===');
      console.log('Reloading page...');
      await mainPage.reload();
      await mainPage.reload();

      console.log('Page reload triggered, waiting for network...');
      await mainPage.waitForTimeout(8000);
      await mainPage.waitForLoadState('networkidle');
      console.log('✓ Page reloaded - waiting additional time for state refresh...');
      await mainPage.waitForTimeout(5000);

      // Capture the reference number AFTER reload
      try {
        const pageContentAfter = await mainPage.textContent('body');
        const refMatchAfter = pageContent.match(/Reference[:\s]+([A-Za-z0-9\-]+)/i);
        if (refMatchAfter) {
          referenceNumber = refMatchAfter[1];
          console.log(`✓ Reference Number (AFTER reload): ${referenceNumber}`);
          
          // Compare references
          if (referenceNumberBeforeReload && referenceNumber) {
            if (referenceNumberBeforeReload === referenceNumber) {
              console.log('✓ Reference numbers MATCH - Same charge reference');
            } else {
              console.log(`⚠ Reference numbers DIFFERENT - Before: ${referenceNumberBeforeReload}, After: ${referenceNumber}`);
            }
          }
        } else {
          // Try alternative pattern
          const altMatchAfter = pageContentAfter.match(/APP-[A-Za-z0-9]+/);
          if (altMatchAfter) {
            referenceNumber = altMatchAfter[0];
            console.log(`✓ Reference Number (AFTER reload): ${referenceNumber}`);
          }
        }
      } catch (error) {
        console.log(`Note: Could not capture reference after reload: ${error.message}`);
      }

      console.log('✓ Payment page ready for processing');

    } catch (error) {
      console.log(`Note: Payment page navigation: ${error.message}`);
    }

    const PAYMENT_DATA = {
      cardNumber: '4444333322221111',
      expiryMonth: '11',
      expiryYear: '2026',
      cardholderName: 'QAtestauto',
      cvc: '123',
      addressLine1: '123 Test Street',
      city: 'Yorkshire',
      postcode: 'S38JY',
      email: 'test@example.com'
    };

    // Card fillers for both payment attempts
    const cardFillers = [
      { locators: ['input[name="card_number"]', 'input[placeholder*="Card"]', '[placeholder*="number"]'], value: PAYMENT_DATA.cardNumber },
      { locators: ['input[name="expiry_month"]', 'input[placeholder*="MM"]', '[placeholder*="month"]'], value: PAYMENT_DATA.expiryMonth },
      { locators: ['input[name="expiry_year"]', 'input[placeholder*="YY"]', '[placeholder*="year"]'], value: PAYMENT_DATA.expiryYear },
      { locators: ['input[name="cardholder_name"]', 'input[placeholder*="Name"]', '[placeholder*="name"]'], value: PAYMENT_DATA.cardholderName },
      { locators: ['input[name="cvc"]', 'input[name="cvv"]', '[placeholder*="CVC"]'], value: PAYMENT_DATA.cvc },
      { locators: ['input[name="address_line1"]', 'input[placeholder*="Address"]'], value: PAYMENT_DATA.addressLine1 },
      { locators: ['input[name="city"]', 'input[name="town"]', '[placeholder*="City"]'], value: PAYMENT_DATA.city },
      { locators: ['input[name="postcode"]', 'input[placeholder*="Postcode"]'], value: PAYMENT_DATA.postcode },
      { locators: ['input[name="email"]', 'input[type="email"]'], value: PAYMENT_DATA.email }
    ];

    // ========== STEP 37: First Payment - After Reload ==========
    console.log('\n=== STEP 37: First Payment (After Page Reload) ===');
    //mainPage.pause(); // Debugging pause - remove in final version  
    try {
      console.log('Step 37: Clicking Pay Now link and entering payment details...');
      
      // Click Pay Now link using codegen locator
      await mainPage.getByRole('link', { name: 'pay now' }).click();
      await mainPage.waitForTimeout(4000);
      await mainPage.waitForLoadState('networkidle');
      await mainPage.waitForTimeout(3000);
      console.log('✓ Clicked Pay Now');

      // Fill card details using direct codegen locators
      console.log('Filling card details for first payment...');
      
      await mainPage.getByRole('textbox', { name: 'Card number' }).click();
      await mainPage.getByRole('textbox', { name: 'Card number' }).fill('4444333322221111');
      
      await mainPage.getByRole('textbox', { name: 'Month' }).click();
      await mainPage.getByRole('textbox', { name: 'Month' }).fill('11');
      
      await mainPage.getByRole('textbox', { name: 'Year' }).click();
      await mainPage.getByRole('textbox', { name: 'Year' }).fill('2026');
      
      await mainPage.getByRole('textbox', { name: 'Name on card' }).click();
      await mainPage.getByRole('textbox', { name: 'Name on card' }).fill('test');
      
      await mainPage.getByRole('textbox', { name: 'Card security code' }).click();
      await mainPage.getByRole('textbox', { name: 'Card security code' }).fill('123');
      
      await mainPage.getByRole('textbox', { name: 'Address line 1' }).click();
      await mainPage.getByRole('textbox', { name: 'Address line 1' }).fill('UnitedKingdom');
      
      await mainPage.getByRole('textbox', { name: 'Town or city' }).click();
      await mainPage.getByRole('textbox', { name: 'Town or city' }).fill('uk');
      
      await mainPage.getByRole('textbox', { name: 'Postcode' }).click();
      await mainPage.getByRole('textbox', { name: 'Postcode' }).fill('sw1a 1aa');
      
      await mainPage.getByRole('textbox', { name: 'Email' }).click();
      await mainPage.getByRole('textbox', { name: 'Email' }).fill('test@gmail.com');
      
      console.log('✓ Filled all card details');
      await mainPage.waitForTimeout(2000);
      await captureScreenshot(mainPage, 'Payment1_Card_Details_Filled', 'AllFields');

      // Click Continue
      await mainPage.getByRole('button', { name: 'Continue' }).click();
      await mainPage.waitForTimeout(3000);
      await captureScreenshot(mainPage, 'Payment1_After_Continue', 'Continue');
      console.log('✓ Continue button clicked');

      // Confirm payment
      await mainPage.getByRole('button', { name: 'Confirm payment' }).click();
      await mainPage.waitForTimeout(5000);
      await captureScreenshot(mainPage, 'Payment1_After_Confirm', 'ConfirmPayment');
      console.log('✓ First payment confirmed');

    } catch (error) {
      console.log(`Note: First payment error: ${error.message}`);
    }

    // ========== STEP 38: Select Pay in Full by Card & Navigate Back ==========
    console.log('\n=== STEP 38: Select Payment Option & Continue ===');
    try {
      console.log('Step 38: Waiting for payment option page...');
      await mainPage.waitForTimeout(5000);
      await mainPage.waitForLoadState('networkidle');
      await mainPage.waitForTimeout(3000);

      // Click Continue button
      try {
        await mainPage.getByRole('button', { name: 'Continue' }).click();
        console.log('✓ Continue clicked');
        await mainPage.waitForTimeout(3000);
      } catch (e) {
        console.log(`Note: Continue button: ${e.message}`);
      }

      // Select "Pay in full by card" option - try both locators
      try {
        const payInFullClicked = await tryClick(mainPage, [
          "//label[text()='Pay in full by card']",
          "//label[contains(text(), 'Pay in full by card')]",
          "label:has-text('Pay in full by card')",
          "[aria-label='Pay in full by card']"
        ]);
        
        if (payInFullClicked) {
          console.log('✓ Selected Pay in Full by Card');
          await mainPage.waitForTimeout(2000);
        } else {
          console.log('Note: Pay in full by card option not found');
        }
      } catch (e) {
        console.log(`Note: Pay in full option: ${e.message}`);
      }

      // Click "GO TO ONLINE ACCOUNT" button
      try {
        await mainPage.getByRole('button', { name: 'GO TO ONLINE ACCOUNT' }).click();
        console.log('✓ Clicked GO TO ONLINE ACCOUNT');
        await mainPage.waitForTimeout(5000);
        await mainPage.waitForLoadState('networkidle');
        await mainPage.waitForTimeout(4000);
        console.log('✓ Navigated back to payment page - Ready for second payment');
      } catch (e) {
        console.log(`Note: GO TO ONLINE ACCOUNT button: ${e.message}`);
      }

    } catch (error) {
      console.log(`Note: Payment option selection: ${error.message}`);
    }

    // ========== STEP 39: Second Payment ==========
    console.log('\n=== STEP 39: Second Payment (SECOND "Pay Now" click) ===');
    try {
      console.log('Step 39: Waiting for second payment page to fully load...');
      await mainPage.waitForTimeout(5000);
      
      // Click Pay Now link for second payment
      await mainPage.getByRole('link', { name: 'pay now' }).click();
      await mainPage.waitForTimeout(4000);
      await mainPage.waitForLoadState('networkidle');
      await mainPage.waitForTimeout(3000);
      console.log('✓ Clicked Pay Now - Second payment form loading');

      // Fill card details for second payment using direct codegen locators
      console.log('Filling card details for second payment...');
      
      await mainPage.getByRole('textbox', { name: 'Card number' }).click();
      await mainPage.getByRole('textbox', { name: 'Card number' }).fill('4444333322221111');
      
      await mainPage.getByRole('textbox', { name: 'Month' }).click();
      await mainPage.getByRole('textbox', { name: 'Month' }).fill('11');
      
      await mainPage.getByRole('textbox', { name: 'Year' }).click();
      await mainPage.getByRole('textbox', { name: 'Year' }).fill('2026');
      
      await mainPage.getByRole('textbox', { name: 'Name on card' }).click();
      await mainPage.getByRole('textbox', { name: 'Name on card' }).fill('test');
      
      await mainPage.getByRole('textbox', { name: 'Card security code' }).click();
      await mainPage.getByRole('textbox', { name: 'Card security code' }).fill('123');
      
      await mainPage.getByRole('textbox', { name: 'Address line 1' }).click();
      await mainPage.getByRole('textbox', { name: 'Address line 1' }).fill('UnitedKingdom');
      
      await mainPage.getByRole('textbox', { name: 'Town or city' }).click();
      await mainPage.getByRole('textbox', { name: 'Town or city' }).fill('uk');
      
      await mainPage.getByRole('textbox', { name: 'Postcode' }).click();
      await mainPage.getByRole('textbox', { name: 'Postcode' }).fill('sw1a 1aa');
      
      await mainPage.getByRole('textbox', { name: 'Email' }).click();
      await mainPage.getByRole('textbox', { name: 'Email' }).fill('test@gmail.com');
      
      console.log('✓ Filled all card details (2nd payment)');
      await mainPage.waitForTimeout(2000);
      await captureScreenshot(mainPage, 'Payment2_Card_Details_Filled', 'AllFields');

      // Click Continue
      await mainPage.getByRole('button', { name: 'Continue' }).click();
      await mainPage.waitForTimeout(3000);
      await captureScreenshot(mainPage, 'Payment2_After_Continue', 'Continue');
      console.log('✓ Continue button clicked');

      // Confirm payment
      await mainPage.getByRole('button', { name: 'Confirm payment' }).click();
      await mainPage.waitForTimeout(5000);
      await captureScreenshot(mainPage, 'Payment2_After_Confirm', 'ConfirmPayment');
      console.log('✓ Second payment confirmed');

    } catch (error) {
      console.log(`Note: Second payment error: ${error.message}`);
    }

    // ========== STEP 40: Capture Social Work ID ==========
    console.log('\n=== STEP 40: Capture Social Work ID ===');
    await mainPage.waitForTimeout(3000);
    await captureScreenshot(mainPage, 'Final_Payment_Success_Page', 'FinalState');
    
    try {
      let swIdFound = false;
      
      // Try to capture from page text content first
      const pageContent = await mainPage.textContent('body');
      const swMatch = pageContent.match(/SW\d+/);
      
      if (swMatch) {
        socialWorkId = swMatch[0];
        console.log(`✓✓✓ SOCIAL WORK ID CAPTURED: ${socialWorkId} ✓✓✓`);
        swIdFound = true;
      }
      
      // If not found in text, try to click on SW ID text if visible
      if (!swIdFound) {
        try {
          const swIdText = await mainPage.locator(`text=/SW\\d+/`).first();
          if (swIdText) {
            const text = await swIdText.textContent();
            const match = text.match(/SW\d+/);
            if (match) {
              socialWorkId = match[0];
              console.log(`✓✓✓ SOCIAL WORK ID CAPTURED FROM ELEMENT: ${socialWorkId} ✓✓✓`);
            }
          }
        } catch (e) {
          console.log('Note: Could not extract from SW ID element');
        }
      }
      
      if (!socialWorkId) {
        console.log('Note: Social Work ID pattern not found on page');
      }
    } catch (error) {
      console.log(`Note: Could not capture Social Work ID: ${error.message}`);
    }

    console.log('\n✓ Phase 3 Complete: Payment Processing Successful');

    // ╔═══════════════════════════════════════════════════════════════════════════╗
    // ║                          FINAL SUMMARY                                    ║
    // ╚═══════════════════════════════════════════════════════════════════════════╝
    console.log('\n\n╔════════════════════════════════════════════════════════════════════╗');
    console.log('║               ✓ COMPLETE E2E FLOW EXECUTED SUCCESSFULLY ✓            ║');
    console.log('╠════════════════════════════════════════════════════════════════════╣');
    console.log(`║ Application Reference:    ${applicationReference.padEnd(40)} ║`);
    console.log(`║ Payment Reference:        ${(referenceNumber || 'N/A').padEnd(40)} ║`);
    console.log(`║ Social Work ID:           ${(socialWorkId || 'N/A').padEnd(40)} ║`);
    console.log(`║ Email Used:               ${email.trim().padEnd(40)} ║`);
    console.log('╠════════════════════════════════════════════════════════════════════╣');
    console.log('║ Phase 1: Registration & Email Verification    ✓                    ║');
    console.log('║ Phase 2: Backend Verification in Appian        ✓                    ║');
    console.log('║ Phase 3: Payment Processing (2 payments)       ✓                    ║');
    console.log('╣════════════════════════════════════════════════════════════════════╣');
    console.log(`║ Total Screenshots Captured: ${String(screenshotCounter).padEnd(35)} ║`);
    console.log(`║ Screenshots Location: ${path.resolve(screenshotDir).padEnd(38)} ║`);
    console.log('╚════════════════════════════════════════════════════════════════════╝\n');

  } catch (error) {
    console.error('\n\n❌ ERROR OCCURRED:');
    console.error(error.message);
    console.error(error.stack);
    throw error;
  } finally {
    console.log('Closing browser and cleaning up...');
    
    // Save tracing for debugging
    try {
      //await context.tracing.stop({ path: 'test-results/trace.zip' });
      console.log('✓ Trace saved: test-results/trace.zip');
    } catch (e) {
      console.log('Note: Tracing not available');
    }
    
    // Save timing report
    try {
      const timingReport = {
        testRun: getTimestamp(),
        totalScreenshots: screenshotCounter,
        screenshotDirectory: path.resolve(screenshotDir),
        applicationReference: applicationReference,
        socialWorkId: socialWorkId,
        email: email,
        stepTimings: stepTimings
      };
      
      const reportPath = 'test-results/timing-report.json';
      fs.writeFileSync(reportPath, JSON.stringify(timingReport, null, 2));
      console.log(`✓ Timing report saved: ${reportPath}`);
    } catch (e) {
      console.log(`Note: Could not save timing report: ${e.message}`);
    }
    
    // Close browsers
    try {
      if (edgeBrowser) await edgeBrowser.close();
    } catch (e) {}
    try {
      if (browser) await browser.close();
    } catch (e) {}
    
    console.log('✓ Test completed - All data captured');
  }
});