import { test } from 'node:test';
import assert from 'node:assert/strict';
import { briefHash } from './gemini.mjs';

test('briefHash is stable for identical inputs', () => {
  assert.equal(briefHash('brief', 'vision', '16:9'), briefHash('brief', 'vision', '16:9'));
});

test('briefHash varies by aspect ratio', () => {
  assert.notEqual(briefHash('brief', 'vision', '16:9'), briefHash('brief', 'vision', '4:5'));
});

test('briefHash defaults aspect ratio to 4:5', () => {
  assert.equal(briefHash('brief', 'vision'), briefHash('brief', 'vision', '4:5'));
});

test('briefHash varies by model', () => {
  assert.notEqual(
    briefHash('brief', 'vision', '16:9', 'gemini-3.1-flash-image-preview'),
    briefHash('brief', 'vision', '16:9', 'gemini-3-pro-image-preview')
  );
});
