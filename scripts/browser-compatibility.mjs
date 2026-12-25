import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

export async function checkBrowser(origin, cookie, projects, current) {
  const browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ locale: 'zh-CN', viewport: { width: 1440, height: 940 } });
  page.setDefaultTimeout(15000);
  const button = name => page.getByRole('button', { name, exact: true });
  const settings = page.getByRole('region', { name: '插件更新' });
  const target = process.env.DSH_INSTALL_RELEASE;
  const refusal = process.env.DSH_REJECT_RELEASE;
  const source = 'https://api.github.com/repos/xinyang20/dsh-project-space/releases?per_page=100';
  const library = page.getByRole('region', { name: '项目资源' });
  async function openLibrary() {
    if (!await library.isVisible()) await button('项目资源').click();
    await library.getByLabel('工作区', { exact: true }).selectOption(projects[0].workspaceId);
    await button('预览 report.md').waitFor();
  }
  try {
    const separator = cookie.indexOf('=');
    await page.context().addCookies([{ url: origin, name: cookie.slice(0, separator), value: cookie.slice(separator + 1) }]);
    let checks = 0;
    await page.route(source, route => {
      checks++;
      if (target || refusal) return route.continue();
      if (checks === 1) return route.fulfill({ status: 503, json: {} });
      return route.fulfill({ json: [{ tag_name: 'v9.9.9', assets: [{ name: 'dsh-project-space-9.9.9.tgz', state: 'uploaded' }] }] });
    });
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await button('项目资源').waitFor();
    for (const label of ['继续', '关闭']) {
      const control = page.getByRole('dialog').getByRole('button', { name: label, exact: true }).first();
      await control.waitFor({ timeout: 2000 }).catch(() => {});
      if (await control.isVisible()) await control.click();
    }
    await openLibrary();
    await button('预览 report.md').click();
    await page.getByText(/这里是资源库生成成果测试/).waitFor();
    await button('关闭预览').click();
    await button('预览 tool-image.png').click();
    await page.locator('.dsp-preview img').evaluate(image => image.decode());
    await button('关闭预览').click();
    await library.getByLabel('工作区', { exact: true }).selectOption(projects[1].workspaceId);
    await button('预览 report.md').waitFor({ state: 'detached' });
    await openLibrary();
    await button('预览 report.md').click();
    await page.getByRole('dialog').getByRole('button', { name: '引用到对话' }).click();
    await page.getByRole('textbox').filter({ hasText: 'space_read_resource' }).waitFor();
    await button('项目资源').click();
    await library.getByLabel('工作区', { exact: true }).selectOption(projects[1].workspaceId);
    await button('预览 second.md').click();
    await page.getByRole('dialog').getByRole('button', { name: '引用到对话' }).click();
    const secondDraft = page.getByRole('textbox').filter({ hasText: 'second.md' });
    await secondDraft.waitFor();
    assert.doesNotMatch(await secondDraft.innerText(), /report\.md/);
    await button('账号菜单').click();
    await page.getByRole('menuitem', { name: '设置', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: '项目资源', exact: true }).click();
    await settings.getByText('当前版本 v' + current).waitFor();
    assert.equal(checks, 0);
    await button('检查更新').click();
    if (!target && !refusal) {
      await settings.getByRole('alert').waitFor();
      await button('检查更新').click();
      const select = settings.getByLabel('选择插件版本');
      assert.equal(await select.inputValue(), '9.9.9');
      assert.equal(checks, 2);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForFunction(() => {
        const panel = document.querySelector('.dsp-settings');
        return panel && panel.clientWidth > 0 && panel.scrollWidth <= panel.clientWidth + 1;
      });
      console.log('Verified resource previews, workspace isolation, draft reuse, update lookup, retry and narrow settings.');
      return;
    }
    await settings.getByLabel('选择插件版本').selectOption(target || refusal, { timeout: 22000 });
    await settings.locator('.dsp-install').click();
    await settings.locator('progress').waitFor({ state: 'detached', timeout: 150000 });
    const error = settings.getByRole('alert');
    if (refusal) {
      await error.waitFor();
      assert.match(await error.innerText(), /不兼容/);
      assert.ok(await button('检查更新').isEnabled());
    } else if (await error.isVisible()) throw new Error(await error.innerText());
    await page.reload({ waitUntil: 'domcontentloaded' });
    await openLibrary();
    await button('预览 tool-image.png').waitFor();
    console.log('Verified resource records after ' + (refusal ? 'rejection' : 'installation'));
  } catch (error) {
    console.error((await page.locator('body').innerText()).slice(-1200));
    throw error;
  } finally {
    await browser.close();
  }
}
