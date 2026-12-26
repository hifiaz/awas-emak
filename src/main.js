import './style.css';
import { createWorld } from './world.js';
import { collisionAlongPath, collectedCoin, formattedDistance, nextLane, speedForDistance, STORAGE_KEY } from './rules.js';

const $ = (id) => document.getElementById(id);
const screens = { menu: $('menu'), paused: $('pause-screen'), over: $('gameover-screen') };
const world = createWorld($('scene'));
const state = { phase: 'menu', lane: 1, height: 0, velocity: 0, distance: 0, best: 0, obstacles: [], coins: [], coinCount: 0, nextSpawn: 42, elapsed: 0, muted: false };
$('app').classList.add('menu-active');
try { state.best = Number(localStorage.getItem(STORAGE_KEY)) || 0; } catch { /* Private browsing can disable storage. */ }
$('menu-best').textContent = `${formattedDistance(state.best)} m`;
$('hud-best').textContent = `${formattedDistance(state.best)} m`;
let audio;
function sound(frequency, duration = 0.1, type = 'sine') {
  if (state.muted) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    const oscillator = audio.createOscillator(), gain = audio.createGain();
    oscillator.type = type; oscillator.frequency.setValueAtTime(frequency, audio.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(frequency * 0.6, 1), audio.currentTime + duration);
    gain.gain.setValueAtTime(0.075, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(); oscillator.stop(audio.currentTime + duration);
  } catch { /* Sound is optional. */ }
}
function show(phase) {
  state.phase = phase;
  $('app').classList.toggle('menu-active', phase === 'menu');
  screens.menu.classList.toggle('hidden', phase !== 'menu');
  screens.paused.classList.toggle('hidden', phase !== 'paused');
  screens.over.classList.toggle('hidden', phase !== 'over');
  $('hud').classList.toggle('hidden', phase === 'menu');
  $('mobile-controls').classList.toggle('hidden', phase !== 'running');
  $('hint').classList.toggle('hidden', phase !== 'running' || state.distance > 35);
  $('pause-btn').classList.toggle('hidden', phase !== 'running');
}
function reset() {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  state.lane = 1; state.height = 0; state.velocity = 0;
  state.distance = 0; state.nextSpawn = 42; state.elapsed = 0;
  for (const obstacle of state.obstacles) world.removeObstacle(obstacle.mesh);
  world.clearCoins();
  state.obstacles = []; state.coins = []; state.coinCount = 0;
  $('coin-count').textContent = '0';
  $('distance').textContent = '0';
  show('running'); sound(660, 0.15);
}
function home() {
  world.clearObstacles(); world.clearCoins(); state.obstacles = []; state.coins = [];
  $('menu-best').textContent = `${formattedDistance(state.best)} m`;
  show('menu');
}
function move(direction) {
  if (state.phase !== 'running') return;
  const target = nextLane(state.lane, direction);
  if (target !== state.lane) { state.lane = target; sound(420, 0.07); }
}
function jump() {
  if (state.phase !== 'running' || state.height > 0.02) return;
  state.velocity = 8.6; sound(760, 0.17);
}
function pause() { if (state.phase === 'running') { show('paused'); sound(320, 0.08); } }
function resume() { if (state.phase === 'paused') { show('running'); sound(550, 0.08); } }
function gameOver() {
  show('over'); sound(190, 0.38, 'sawtooth');
  const isRecord = state.distance > state.best;
  if (isRecord) {
    state.best = Math.floor(state.distance);
    try { localStorage.setItem(STORAGE_KEY, String(state.best)); } catch { /* Storage is optional. */ }
  }
  $('final-coins').textContent = String(state.coinCount);
  $('final-distance').textContent = `${formattedDistance(state.distance)} m`;
  $('final-best').textContent = `${formattedDistance(state.best)} m`;
  $('hud-best').textContent = `${formattedDistance(state.best)} m`;
  $('gameover-kicker').textContent = isRecord ? 'REKOR BARU, MAK!' : 'ADUH, MAK!';
  $('gameover-line').textContent = isRecord ? 'Hebat! Pecahkan lagi rekor ini, yuk!' : 'Nggak apa-apa. Coba lagi, yuk!';
}
function spawn() {
  const lane = Math.floor(Math.random() * 3);
  const roll = Math.random();
  const kind = roll < 0.35 ? 'bucket' : roll < 0.65 ? 'cart' : roll < 0.83 ? 'barrier' : 'dog';
  const z = 83;
  const mesh = world.addObstacle(kind, lane, z);
  state.obstacles.push({ mesh, kind, lane, z });
  const blockedLanes = new Set([lane]);
  if (state.distance > 160 && Math.random() < 0.36) {
    const otherLane = (lane + 1 + Math.floor(Math.random() * 2)) % 3;
    const otherKind = 'bucket';
    blockedLanes.add(otherLane);
    const other = world.addObstacle(otherKind, otherLane, z);
    state.obstacles.push({ mesh: other, kind: otherKind, lane: otherLane, z });
  }
  const freeLanes = [0, 1, 2].filter(candidate => !blockedLanes.has(candidate));
  const coinLane = freeLanes[Math.floor(Math.random() * freeLanes.length)];
  for (let i = 0; i < 3; i++) {
    const coinZ = z - 7 + i * 3.5;
    state.coins.push({ mesh: world.addCoin(coinLane, coinZ), lane: coinLane, z: coinZ });
  }
  state.nextSpawn += 30 + Math.random() * 12;
}
$('start-btn').addEventListener('click', reset);
$('retry-btn').addEventListener('click', reset);
$('pause-btn').addEventListener('click', pause);
$('resume-btn').addEventListener('click', resume);
$('pause-home-btn').addEventListener('click', home);
$('gameover-home-btn').addEventListener('click', home);
$('left-btn').addEventListener('pointerdown', (event) => { event.preventDefault(); move(-1); });
$('right-btn').addEventListener('pointerdown', (event) => { event.preventDefault(); move(1); });
$('jump-btn').addEventListener('pointerdown', (event) => { event.preventDefault(); jump(); });
$('sound-btn').addEventListener('click', () => {
  state.muted = !state.muted;
  $('sound-btn').textContent = state.muted ? '♪̸' : '♪';
  $('sound-btn').setAttribute('aria-label', state.muted ? 'Nyalakan suara' : 'Matikan suara');
  if (!state.muted) sound(600);
});
window.addEventListener('keydown', (event) => {
  if (event.code === 'Space' && document.activeElement?.matches('button')) return;
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space', 'KeyA', 'KeyD', 'KeyW', 'Escape', 'KeyP'].includes(event.code)) event.preventDefault();
  if (event.repeat) return;
  if (event.code === 'ArrowLeft' || event.code === 'KeyA') move(-1);
  if (event.code === 'ArrowRight' || event.code === 'KeyD') move(1);
  if (['ArrowUp', 'Space', 'KeyW'].includes(event.code)) jump();
  if (['Escape', 'KeyP'].includes(event.code)) state.phase === 'running' ? pause() : resume();
});
let touchStart;
$('scene').addEventListener('touchstart', (event) => {
  touchStart = { x: event.changedTouches[0].clientX, y: event.changedTouches[0].clientY };
}, { passive: true });
$('scene').addEventListener('touchend', (event) => {
  if (!touchStart || state.phase !== 'running') return;
  const dx = event.changedTouches[0].clientX - touchStart.x;
  const dy = event.changedTouches[0].clientY - touchStart.y;
  if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : -1);
  else if (dy < -28 || (Math.abs(dx) < 20 && Math.abs(dy) < 20)) jump();
  touchStart = null;
}, { passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

let previous = performance.now();
function frame(now) {
  const dt = Math.min((now - previous) / 1000, 0.12); previous = now;
  state.elapsed += dt;
  let travel = 0;
  if (state.phase === 'running') {
    travel = speedForDistance(state.distance) * dt;
    state.distance += travel;
    if (state.distance >= state.nextSpawn) spawn();
    if (state.velocity !== 0 || state.height > 0) {
      state.height = Math.max(0, state.height + state.velocity * dt);
      state.velocity = state.height === 0 ? 0 : state.velocity - 22 * dt;
    }
    for (let i = state.obstacles.length - 1; i >= 0; i--) {
      const obstacle = state.obstacles[i];
      const previousZ = obstacle.z;
      obstacle.z -= travel; obstacle.mesh.position.z = obstacle.z;
      if (collisionAlongPath(state.lane, state.height, obstacle, previousZ)) { gameOver(); break; }
      if (obstacle.z < -14) { world.removeObstacle(obstacle.mesh); state.obstacles.splice(i, 1); }
    }
    if (state.phase === 'running') {
      for (let i = state.coins.length - 1; i >= 0; i--) {
        const coin = state.coins[i];
        const previousZ = coin.z;
        coin.z -= travel;
        coin.mesh.position.z = coin.z;
        coin.mesh.rotation.y += dt * 3.6;
        if (collectedCoin(state.lane, coin.lane, previousZ, coin.z)) {
          state.coinCount++;
          $('coin-count').textContent = String(state.coinCount);
          sound(920, 0.06);
          world.removeCoin(coin.mesh); state.coins.splice(i, 1);
        } else if (coin.z < -14) {
          world.removeCoin(coin.mesh); state.coins.splice(i, 1);
        }
      }
    }
    $('distance').textContent = formattedDistance(state.distance);
    if (state.distance > 35) $('hint').classList.add('hidden');
  }
  world.update(dt, state.elapsed, travel, state.lane, state.height, state.phase === 'running');
  if (state.phase === 'running') world.render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
