export const LANES = [-3.1, 0, 3.1];
export const STORAGE_KEY = 'awas-emak-best-v1';
export const INITIAL_SPEED = 15;
export const MAX_SPEED = 27;

export function speedForDistance(distance) {
  return Math.min(MAX_SPEED, INITIAL_SPEED + distance / 130);
}

export function collision(playerLane, playerHeight, obstacle) {
  if (obstacle.lane !== playerLane || Math.abs(obstacle.z) > 1.15) return false;
  if (obstacle.kind === 'bucket') return playerHeight < 1.15;
  if (obstacle.kind === 'barrier') return playerHeight < 1.45;
  return true;
}

export function nextLane(current, direction) {
  return Math.max(0, Math.min(LANES.length - 1, current + direction));
}

export function formattedDistance(distance) {
  return Math.floor(Math.max(0, distance)).toLocaleString('id-ID');
}
