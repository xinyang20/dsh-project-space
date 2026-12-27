import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

export async function checkBrowser(origin, cookie, projects, current, registry) {
  const browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ locale: 'zh-CN', viewport: { width: 1440, height: 940 } });
  page.setDefaultTimeout(15000);
  const button = name => page.getByRole('button', { name, exact: true });
  const settings = page.getByRole('region', { name: '插件更新' });
  const target = process.env.DSH_FIXTURE_TARGET;
  const library = page.getByRole('region', { name: '项目资源' });
  async function openLibrary() {
    if (!await library.isVisible()) await button('项目资源').click();
    await library.getByLabel('工作区', { exact: true }).selectOption(projects[0].workspaceId);
    await button('预览 report.md').waitFor();
  }
  try {
    const separator = cookie.indexOf('=');
    await page.context().addCookies([{ url: origin, name: cookie.slice(0, separator), value: cookie.slice(separator + 1) }]);
    const github = [];
    page.on('request', req => { if (req.url().startsWith('https://api.github.com/repos/xinyang20/dsh-project-space/')) github.push(req.url()); });
    async function dismissWelcome() {
      await button('项目资源').waitFor();
      for (const label of ['继续', '关闭']) {
        const control = page.getByRole('dialog').getByRole('button', { name: label, exact: true }).first();
        await control.waitFor({ timeout: 3000 }).catch(() => {});
        if (await control.isVisible()) await control.click();
      }
    }
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await dismissWelcome();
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
    const detail = page.locator('[data-plugin-detail="dsh-project-space"]');
    if (target) {
      await page.keyboard.press('Escape');
      await button('插件').first().click();
      await page.locator('[data-plugin-package="dsh-project-space"]').first().click();
      await detail.getByRole('button', { name: '升级到 ' + target }).click({ timeout: 30000 });
      await page.getByRole('dialog').getByRole('button', { name: '更新', exact: true }).click();
      await page.locator('[data-plugin-update="done"]').waitFor({ timeout: 90000 });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await dismissWelcome();
      await openLibrary();
      await button('预览 tool-image.png').waitFor();
      await button('账号菜单').click();
      await page.getByRole('menuitem', { name: '设置', exact: true }).click();
      await page.getByRole('dialog').getByRole('button', { name: '项目资源', exact: true }).click();
      await settings.getByText('当前版本 v' + target).waitFor();
      console.log('Verified native update and retained resources:', current, '->', target);
    }
    await page.locator(registry ? '[data-update-source="registry"]' : '[data-update-source="manual"],[data-update-source="git"]').waitFor();
    await button('管理插件').waitFor();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForFunction(() => {
      const panel = document.querySelector('.dsp-settings');
      return panel && panel.clientWidth > 0 && panel.scrollWidth <= panel.clientWidth + 1;
    });
    await page.setViewportSize({ width: 1440, height: 940 });
    await button('管理插件').click();
    await detail.waitFor();
    await settings.waitFor({ state: 'hidden' });
    assert.deepEqual(github, []);
    console.log('Verified previews, isolation, drafts, narrow settings and native plugin navigation.');
  } catch (error) {
    console.error((await page.locator('body').innerText()).slice(-1200));
    throw error;
  } finally {
    await browser.close();
  }
}
