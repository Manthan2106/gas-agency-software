import test from 'node:test';
import assert from 'node:assert/strict';
import { getClientMenu } from './client-menu.mjs';

test('each registered deployment reads its own catalog seed', () => {
  const montys = getClientMenu('montys');
  const juniper = getClientMenu('juniper-cafe');
  const starter = getClientMenu('restaurant-template');

  assert.equal(montys.items[0].name, 'Chicken Smash Burger');
  assert.equal(juniper.items[0].name, 'Cardamom Cloud Latte');
  assert.equal(juniper.items[0].verificationStatus, 'DEMO_SYNTHETIC');
  assert.deepEqual(starter.items, []);
  assert.throws(() => getClientMenu('unregistered-cafe'), /Unknown restaurant client/);
});
