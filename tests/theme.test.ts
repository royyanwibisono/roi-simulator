import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isThemePreference, parseStoredTheme, resolveTheme } from '../src/utils/theme.ts';

test('resolveTheme follows the OS preference only in system mode', () => {
  assert.equal(resolveTheme('system', true), 'dark');
  assert.equal(resolveTheme('system', false), 'light');
  assert.equal(resolveTheme('dark', false), 'dark');
  assert.equal(resolveTheme('light', true), 'light');
});

test('parseStoredTheme reads the Zustand persist envelope', () => {
  assert.equal(parseStoredTheme('{"state":{"theme":"dark"},"version":0}'), 'dark');
  assert.equal(parseStoredTheme('{"state":{"theme":"light"},"version":0}'), 'light');
  assert.equal(parseStoredTheme('{"state":{"theme":"system"},"version":0}'), 'system');
});

test('parseStoredTheme tolerates bare values and corrupt storage', () => {
  assert.equal(parseStoredTheme('dark'), 'dark');
  assert.equal(parseStoredTheme(null), 'system');
  assert.equal(parseStoredTheme(''), 'system');
  assert.equal(parseStoredTheme('{not json'), 'system');
  assert.equal(parseStoredTheme('{"state":{"theme":"sepia"}}'), 'system');
});

test('isThemePreference accepts only the three supported values', () => {
  assert.equal(isThemePreference('light'), true);
  assert.equal(isThemePreference('dark'), true);
  assert.equal(isThemePreference('system'), true);
  assert.equal(isThemePreference('auto'), false);
  assert.equal(isThemePreference(undefined), false);
});
