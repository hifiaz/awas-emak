import test from 'node:test';
import assert from 'node:assert/strict';
import { LANES, collision, collisionAlongPath, collectedCoin, formattedDistance, nextLane, speedForDistance } from './rules.js';

test('lane order matches the camera and movement stops at both edges', () => {
  assert.ok(LANES[0] > LANES[1] && LANES[1] > LANES[2]);
  assert.equal(nextLane(0, -1), 0);
  assert.equal(nextLane(2, 1), 2);
  assert.equal(nextLane(1, -1), 0);
});
test('buckets can be jumped but carts cannot', () => {
  assert.equal(collision(1, 1.3, { lane: 1, z: 0, kind: 'bucket' }), false);
  assert.equal(collision(1, 0, { lane: 1, z: 0, kind: 'bucket' }), true);
  assert.equal(collision(1, 1.3, { lane: 1, z: 0, kind: 'cart' }), true);
  assert.equal(collision(1, 3, { lane: 1, z: 0, kind: 'dog' }), true);
  assert.equal(collision(1, 1.5, { lane: 1, z: 0, kind: 'barrier' }), false);
  assert.equal(collision(1, 0, { lane: 0, z: 0, kind: 'cart' }), false);
  assert.equal(collision(1, 0, { lane: 1, z: 2, kind: 'cart' }), false);
  assert.equal(collisionAlongPath(1, 0, { lane: 1, z: -1.4, kind: 'cart' }, 1.4), true);
  assert.equal(collisionAlongPath(1, 0, { lane: 1, z: -2, kind: 'cart' }, -1.5), false);
});
test('speed increases to a fixed cap and distance floors', () => {
  assert.equal(speedForDistance(0), 15);
  assert.equal(speedForDistance(10000), 27);
  assert.equal(formattedDistance(9.9), '9');
});

test('coins collect only in the occupied lane on crossing', () => {
  assert.equal(collectedCoin(1, 1, 2, -2), true);
  assert.equal(collectedCoin(0, 1, 2, -2), false);
  assert.equal(collectedCoin(1, 1, -2, -3), false);
});
