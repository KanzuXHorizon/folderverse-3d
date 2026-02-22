import { test, expect } from '@playwright/test';

test.describe('Folderverse 3D App', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/folderverse');
  });

  test('should display welcome screen', async ({ page }) => {
    await expect(page.getByText('Folderverse 3D')).toBeVisible();
    await expect(page.getByText('Interactive 3D file system visualization')).toBeVisible();
  });

  test('should have source selection tabs', async ({ page }) => {
    await expect(page.getByRole('tab', { name: /Local/i })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Git Repo/i })).toBeVisible();
  });

  test('should switch between tabs', async ({ page }) => {
    await page.getByRole('tab', { name: /Git Repo/i }).click();
    await expect(page.getByPlaceholder(/github.com/i)).toBeVisible();
    
    await page.getByRole('tab', { name: /Local/i }).click();
    await expect(page.getByRole('button', { name: /Select Folder/i })).toBeVisible();
  });

  test('should show keyboard shortcut hint', async ({ page }) => {
    await expect(page.getByText('⌘K')).toBeVisible();
  });
});

test.describe('Search Functionality', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/folderverse');
  });

  test('should open search with keyboard shortcut', async ({ page }) => {
    await page.keyboard.press('Control+k');
    await expect(page.getByPlaceholder(/Search files/i)).toBeVisible();
  });

  test('should close search with escape', async ({ page }) => {
    await page.keyboard.press('Control+k');
    await expect(page.getByPlaceholder(/Search files/i)).toBeVisible();
    
    await page.keyboard.press('Escape');
    await expect(page.getByPlaceholder(/Search files/i)).not.toBeVisible();
  });
});
