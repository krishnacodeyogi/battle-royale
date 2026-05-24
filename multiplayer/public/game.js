/**
 * 1v1 Battle Royale Shooter — Three.js Client
 * Screen flow: mainMenu → matchmakingScreen → in-game (canvas + hud) → overlay → mainMenu
 */

import * as THREE from 'three';

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const SEND_INTERVAL_MS = 45;
const LERP_FACTOR      = 0.2;
const BULLET_SPEED     = 30;
const BULLET_LIFETIME  = 2.0;
const BULLET_DAMAGE    = 20;
const MAX_HEALTH       = 100;
const HIT_RADIUS       = 0.7;

// ---------------------------------------------------------------------------
// Networking state
// ---------------------------------------------------------------------------

const socket = io();

let currentRoom   = null;
let myId          = null;
let opponentId    = null;
let myHealth      = MAX_HEALTH;
let oppHealth     = MAX_HEALTH;
let gameRunning   = false;
let animationId   = null;
let lastSendTime  = 0;
let bulletCounter = 0;

const opponentTarget = { x: 0, y: 0, z: 0, ry: 0 };

// ---------------------------------------------------------------------------
// Three.js refs
// ---------------------------------------------------------------------------

let scene, camera, renderer, clock;
let player, opponentMesh;

const myBullets       = [];
const opponentBullets = [];

// ---------------------------------------------------------------------------
// DOM refs
// ---------------------------------------------------------------------------

const canvasEl       = document.getElementById('game');
const mainMenuEl     = document.getElementById('mainMenu');
const matchmakingEl  = document.getElementById('matchmakingScreen');
const hudEl          = document.getElementById('hud');
const statusEl       = document.getElementById('status');
const controlsEl     = document.getElementById('controls');
const overlayEl      = document.getElementById('overlay');
const overlayTitleEl = document.getElementById('overlayTitle');

const customMatchBtn = document.getElementById('customMatchBtn');
const cancelMatchBtn = document.getElementById('cancelMatchBtn');
const backToMenuBtn  = document.getElementById('backToMenuBtn');

const myHealthEl  = document.getElementById('myHealth');
const oppHealthEl = document.getElementById('oppHealth');
const myBarEl     = document.getElementById('myBar');
const oppBarEl    = document.getElementById('oppBar');

// ---------------------------------------------------------------------------
// Screen / UI state machine
// ---------------------------------------------------------------------------

// All screens managed in one place — every transition routes through these.
const SCREENS = ['mainMenu', 'matchmaking', 'inGame', 'gameOver'];

function showScreen(name) {
  // Hide everything first
  mainMenuEl.hidden    = true;
  matchmakingEl.hidden = true;
  canvasEl.hidden      = true;
  hudEl.hidden         = true;
  statusEl.hidden      = true;
  controlsEl.hidden    = true;
  overlayEl.hidden     = true;

  switch (name) {
    case 'mainMenu':
      mainMenuEl.hidden = false;
      break;
    case 'matchmaking':
      matchmakingEl.hidden = false;
      break;
    case 'inGame':
      canvasEl.hidden   = false;
      hudEl.hidden      = false;
      statusEl.hidden   = false;
      controlsEl.hidden = false;
      break;
    case 'gameOver':
      overlayEl.hidden = false;
      break;
  }
}

function setStatus(t) { statusEl.textContent = t; }

function setHealthUI() {
  myHealthEl.textContent  = myHealth;
  oppHealthEl.textContent = oppHealth;
  myBarEl.style.width  = `${(myHealth  / MAX_HEALTH) * 100}%`;
  oppBarEl.style.width = `${(oppHealth / MAX_HEALTH) * 100}%`;
}

// ---------------------------------------------------------------------------
// Button wiring
// ---------------------------------------------------------------------------

customMatchBtn.addEventListener('click', () => {
  showScreen('matchmaking');
  socket.emit('findMatch');
});

cancelMatchBtn.addEventListener('click', () => {
  // Tell server to drop us from the queue, then return home.
  socket.emit('leaveMatch');
  resetNetworkState();
  showScreen('mainMenu');
});

backToMenuBtn.addEventListener('click', () => {
  resetNetworkState();
  showScreen('mainMenu');
});

// Initial screen
showScreen('mainMenu');

// ---------------------------------------------------------------------------
// Socket events
// ---------------------------------------------------------------------------

socket.on('connect',    () => { myId = socket.id; });
socket.on('disconnect', () => { setStatus('Disconnected.'); });

socket.on('waitingForOpponent', () => {
  // Already on the matchmaking screen — just stay here.
});

socket.on('matchFound', ({ roomName, playerId, opponentId: oppId }) => {
  currentRoom = roomName;
  myId        = playerId;
  opponentId  = oppId;
  myHealth    = MAX_HEALTH;
  oppHealth   = MAX_HEALTH;
  setHealthUI();
  setStatus('Fight!');
  showScreen('inGame');
  init3DGame();
});

socket.on('opponentUpdate', (data) => {
  opponentTarget.x  = data.x;
  opponentTarget.y  = data.y;
  opponentTarget.z  = data.z;
  opponentTarget.ry = data.ry;
});

socket.on('opponentShoot', ({ originX, originY, originZ, dirX, dirY, dirZ, bulletId }) => {
  if (!scene) return;
  const mesh = makeBulletMesh(0xffd166);
  mesh.position.set(originX, originY, originZ);
  scene.add(mesh);
  opponentBullets.push({
    mesh,
    dir: new THREE.Vector3(dirX, dirY, dirZ).normalize(),
    life: BULLET_LIFETIME,
    id: bulletId,
  });
});

socket.on('healthUpdate', ({ socketId, newHealth }) => {
  if (socketId === myId)            myHealth  = newHealth;
  else if (socketId === opponentId) oppHealth = newHealth;
  setHealthUI();
});

socket.on('opponentDisconnected', () => setStatus('Opponent left.'));

socket.on('gameOver', ({ winnerId }) => {
  endGame(winnerId === myId);
});

// ---------------------------------------------------------------------------
// State reset
// ---------------------------------------------------------------------------

function resetNetworkState() {
  // Stop the loop and clean the scene if we're mid-match.
  gameRunning = false;
  if (animationId) cancelAnimationFrame(animationId);
  animationId = null;

  if (scene) {
    clearBullets();
    if (player)       { scene.remove(player);       player = null; }
    if (opponentMesh) { scene.remove(opponentMesh); opponentMesh = null; }
    if (renderer && camera) renderer.render(scene, camera);
  }

  currentRoom = null;
  opponentId  = null;
  myHealth    = MAX_HEALTH;
  oppHealth   = MAX_HEALTH;
  setHealthUI();
}

// ---------------------------------------------------------------------------
// Scene setup
// ---------------------------------------------------------------------------

function init3DGame() {
  if (renderer) {
    resetSceneForRematch();
  } else {
    buildScene();
    setupInput();
    window.addEventListener('resize', onResize);
  }
  gameRunning = true;
  animate();
}

function buildScene() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a1a2e);
  scene.fog = new THREE.Fog(0x1a1a2e, 20, 60);

  camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(0, 8, 14);
  camera.lookAt(0, 0, 0);

  renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(window.devicePixelRatio);

  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const dir = new THREE.DirectionalLight(0xffffff, 0.8);
  dir.position.set(5, 10, 7);
  scene.add(dir);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(50, 50, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0x2d3142 })
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  scene.add(new THREE.GridHelper(50, 25, 0x555577, 0x333355));

  spawnPlayerMeshes();
  clock = new THREE.Clock();
}

function spawnPlayerMeshes() {
  player = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0x4cc9f0 })
  );
  player.position.set(-4, 0.5, 0);
  scene.add(player);

  const arrow = new THREE.Mesh(
    new THREE.ConeGeometry(0.2, 0.5, 8),
    new THREE.MeshStandardMaterial({ color: 0xffffff })
  );
  arrow.position.set(0, 0.6, -0.4);
  arrow.rotation.x = -Math.PI / 2;
  player.add(arrow);

  opponentMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0xef476f })
  );
  opponentMesh.position.set(4, 0.5, 0);
  scene.add(opponentMesh);

  opponentTarget.x  = opponentMesh.position.x;
  opponentTarget.y  = opponentMesh.position.y;
  opponentTarget.z  = opponentMesh.position.z;
  opponentTarget.ry = opponentMesh.rotation.y;
}

function resetSceneForRematch() {
  clearBullets();
  if (player)       { scene.remove(player);       player = null; }
  if (opponentMesh) { scene.remove(opponentMesh); opponentMesh = null; }
  spawnPlayerMeshes();
}

function onResize() {
  if (!camera || !renderer) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// ---------------------------------------------------------------------------
// Input
// ---------------------------------------------------------------------------

const keys = {};
function setupInput() {
  window.addEventListener('keydown', (e) => {
    if (keys[e.code]) return;
    keys[e.code] = true;
    if (e.code === 'Space' && gameRunning) { e.preventDefault(); fireBullet(); }
  });
  window.addEventListener('keyup', (e) => (keys[e.code] = false));

  renderer.domElement.addEventListener('mousedown', (e) => {
    if (e.button === 0 && gameRunning) fireBullet();
  });
}

function updateLocalPlayer(dt) {
  const speed = 6;
  const rotSpeed = 2.8;
  if (keys['KeyW']) player.position.z -= speed * dt;
  if (keys['KeyS']) player.position.z += speed * dt;
  if (keys['KeyA']) player.position.x -= speed * dt;
  if (keys['KeyD']) player.position.x += speed * dt;
  if (keys['KeyQ']) player.rotation.y += rotSpeed * dt;
  if (keys['KeyE']) player.rotation.y -= rotSpeed * dt;

  player.position.x = Math.max(-24, Math.min(24, player.position.x));
  player.position.z = Math.max(-24, Math.min(24, player.position.z));
}

// ---------------------------------------------------------------------------
// Bullets
// ---------------------------------------------------------------------------

function makeBulletMesh(color) {
  return new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 10, 10),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.8 })
  );
}

function fireBullet() {
  if (!currentRoom) return;

  const dir = new THREE.Vector3(0, 0, -1).applyEuler(player.rotation).normalize();
  const origin = player.position.clone().add(dir.clone().multiplyScalar(0.9));

  const bulletId = `${myId}-${bulletCounter++}`;
  const mesh = makeBulletMesh(0x4cc9f0);
  mesh.position.copy(origin);
  scene.add(mesh);

  myBullets.push({ mesh, dir, life: BULLET_LIFETIME, id: bulletId, hasHit: false });

  socket.emit('playerShoot', {
    originX: origin.x, originY: origin.y, originZ: origin.z,
    dirX: dir.x, dirY: dir.y, dirZ: dir.z,
    bulletId,
  });
}

function updateBullets(dt) {
  for (let i = myBullets.length - 1; i >= 0; i--) {
    const b = myBullets[i];
    b.mesh.position.addScaledVector(b.dir, BULLET_SPEED * dt);
    b.life -= dt;

    if (!b.hasHit && opponentMesh &&
        b.mesh.position.distanceTo(opponentMesh.position) < HIT_RADIUS) {
      b.hasHit = true;
      socket.emit('registerHit', { targetId: opponentId, damage: BULLET_DAMAGE });
      removeBullet(myBullets, i);
      continue;
    }
    if (b.life <= 0) removeBullet(myBullets, i);
  }

  for (let i = opponentBullets.length - 1; i >= 0; i--) {
    const b = opponentBullets[i];
    b.mesh.position.addScaledVector(b.dir, BULLET_SPEED * dt);
    b.life -= dt;
    if (b.life <= 0) removeBullet(opponentBullets, i);
  }
}

function removeBullet(arr, idx) {
  const b = arr[idx];
  scene.remove(b.mesh);
  b.mesh.geometry.dispose();
  b.mesh.material.dispose();
  arr.splice(idx, 1);
}

function clearBullets() {
  while (myBullets.length)       removeBullet(myBullets, myBullets.length - 1);
  while (opponentBullets.length) removeBullet(opponentBullets, opponentBullets.length - 1);
}

// ---------------------------------------------------------------------------
// Lerp
// ---------------------------------------------------------------------------

const lerp = (a, b, t) => a + (b - a) * t;
function lerpAngle(a, b, t) {
  let d = b - a;
  while (d >  Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

// ---------------------------------------------------------------------------
// Main loop
// ---------------------------------------------------------------------------

function animate() {
  if (!gameRunning) return;
  animationId = requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.1);

  updateLocalPlayer(dt);

  if (opponentMesh) {
    opponentMesh.position.x = lerp(opponentMesh.position.x, opponentTarget.x, LERP_FACTOR);
    opponentMesh.position.y = lerp(opponentMesh.position.y, opponentTarget.y, LERP_FACTOR);
    opponentMesh.position.z = lerp(opponentMesh.position.z, opponentTarget.z, LERP_FACTOR);
    opponentMesh.rotation.y = lerpAngle(opponentMesh.rotation.y, opponentTarget.ry, LERP_FACTOR);
  }

  updateBullets(dt);

  const now = performance.now();
  if (currentRoom && now - lastSendTime >= SEND_INTERVAL_MS) {
    socket.emit('playerUpdate', {
      x: player.position.x, y: player.position.y, z: player.position.z,
      ry: player.rotation.y,
    });
    lastSendTime = now;
  }

  renderer.render(scene, camera);
}

// ---------------------------------------------------------------------------
// End of match
// ---------------------------------------------------------------------------

function endGame(victory) {
  gameRunning = false;
  if (animationId) cancelAnimationFrame(animationId);
  animationId = null;

  clearBullets();
  if (player)       { scene.remove(player);       player = null; }
  if (opponentMesh) { scene.remove(opponentMesh); opponentMesh = null; }
  if (renderer && scene && camera) renderer.render(scene, camera);

  currentRoom = null;
  opponentId  = null;

  overlayTitleEl.textContent = victory ? 'VICTORY' : 'DEFEAT';
  overlayTitleEl.className   = victory ? 'victory' : 'defeat';
  showScreen('gameOver');
}
