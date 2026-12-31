// Complete Three.js 3D Tabletop World for Cờ Tỷ Phú Vĩnh Phát – Bản Hugo
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { BOARD, BILLS, PLAYER_PALETTE } from './data.js';
import {
  BOARD_UNITS,
  getSquareWorldRect,
  createWoodTexture,
  createDiceFaceTexture,
  createBillTexture,
  createBoxLidTexture,
  createDeckTopTexture,
  createBoardTexture
} from './textures.js';
import { sfxDiceBounce, sfxStep, sfxBuild } from './audio.js';

const BOARD_TOP_Y = 0.24;

export class Monopoly3DScene {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.onSquareClick = callbacks.onSquareClick || (() => {});
    this.onSquareHover = callbacks.onSquareHover || (() => {});
    this.onDeckClick = callbacks.onDeckClick || (() => {});

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x16120f);
    this.scene.fog = new THREE.FogExp2(0x16120f, 0.022);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    const aspect = w / h;
    const isMobile = w <= 768;

    this.camera = new THREE.PerspectiveCamera(aspect < 0.9 ? 52 : 42, aspect, 0.1, 140);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.rotateSpeed = isMobile ? 0.8 : 1.0;
    this.controls.minDistance = 7.5;
    this.controls.maxDistance = 44;
    this.controls.maxPolarAngle = Math.PI * 0.46;
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN
    };

    const initPose = this._getPresetPose('iso', 0);
    this.camera.position.copy(initPose.pos);
    this.controls.target.copy(initPose.target);
    this.controls.update();

    this.clock = new THREE.Clock();
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2(-99, -99);
    this.pointerDownPos = { x: 0, y: 0 };

    // Camera transition state
    this.camPreset = 'iso';
    this.camLerp = null; // { pos, target, t }

    // Interactive registries
    this.hitMeshes = [];
    this.deckMeshes = [];
    this.pawns = []; // [{ group, halo, playerId, pos, anim }]
    this.structureGroups = new Map(); // sqId -> Group
    this.ownerMarkers = new Map(); // sqId -> Mesh
    this.popAnims = []; // [{ mesh, t, targetY }]
    this.cardFlyAnim = null;

    // Dice state
    this.dice = [];
    this.diceAnim = null;

    this._setupLighting(isMobile);
    this._buildRoomAndTable();
    this._buildBoard();
    this._buildTabletopProps();
    this._buildDice();
    this._buildHighlights();
    this._bindEvents();

    this._running = true;
    this._animate();
  }

  _setupLighting(isMobile = false) {
    const hemi = new THREE.HemisphereLight(0xfff4e0, 0x2b1e16, 0.76);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff3db, 1.35);
    key.position.set(8, 18, 9);
    key.castShadow = true;
    const smSize = isMobile ? 1024 : 2048;
    key.shadow.mapSize.width = smSize;
    key.shadow.mapSize.height = smSize;
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 42;
    const d = 14;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0004;
    this.scene.add(key);

    // Subtle cool rim light from opposite side for crisp plastic edges
    const rim = new THREE.DirectionalLight(0xa5c8ff, 0.42);
    rim.position.set(-12, 9, -10);
    this.scene.add(rim);

    // Warm desk lamp accent glow
    const lampLight = new THREE.PointLight(0xffcf77, 16, 18, 1.6);
    lampLight.position.set(8.6, 5.0, -6.2);
    this.scene.add(lampLight);
  }

  _buildRoomAndTable() {
    const woodTex = createWoodTexture();

    // Main wooden tabletop
    const tableTopMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.62,
      metalness: 0.05
    });
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(25, 0.85, 20), tableTopMat);
    tableTop.position.set(0.6, -0.425, 0);
    tableTop.receiveShadow = true;
    this.scene.add(tableTop);

    // Darker walnut edge trim molding
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x3b2313, roughness: 0.55 });
    const trim = new THREE.Mesh(new THREE.BoxGeometry(25.35, 0.42, 20.35), trimMat);
    trim.position.set(0.6, -0.66, 0);
    trim.receiveShadow = true;
    this.scene.add(trim);

    // Four sturdy table legs
    const legGeo = new THREE.BoxGeometry(0.9, 9, 0.9);
    const legCoords = [
      [-10.8, -5.1, -8.5], [12.0, -5.1, -8.5],
      [-10.8, -5.1, 8.5],  [12.0, -5.1, 8.5]
    ];
    for (const [lx, ly, lz] of legCoords) {
      const leg = new THREE.Mesh(legGeo, trimMat);
      leg.position.set(lx, ly, lz);
      this.scene.add(leg);
    }

    // Subtle dark room floor far below
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(90, 90),
      new THREE.MeshStandardMaterial({ color: 0x1e1712, roughness: 0.95 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -9.6;
    this.scene.add(floor);
  }

  _buildBoard() {
    const boardTex = createBoardTexture();
    const sideMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.65 });
    const bottomMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.9 });
    const topMat = new THREE.MeshStandardMaterial({
      map: boardTex,
      roughness: 0.48,
      metalness: 0.02
    });

    const boardMesh = new THREE.Mesh(
      new THREE.BoxGeometry(BOARD_UNITS, BOARD_TOP_Y, BOARD_UNITS),
      [sideMat, sideMat, topMat, bottomMat, sideMat, sideMat]
    );
    boardMesh.position.y = BOARD_TOP_Y / 2;
    boardMesh.receiveShadow = true;
    boardMesh.castShadow = true;
    this.scene.add(boardMesh);

    // Subtle raised bevel trim around board
    const borderMat = new THREE.MeshStandardMaterial({ color: 0x2b241d, roughness: 0.5 });
    const border = new THREE.Mesh(
      new THREE.BoxGeometry(BOARD_UNITS + 0.18, BOARD_TOP_Y * 0.72, BOARD_UNITS + 0.18),
      borderMat
    );
    border.position.y = BOARD_TOP_Y * 0.36;
    border.receiveShadow = true;
    border.castShadow = true;
    this.scene.add(border);

    // Invisible raycast hit tiles for all 40 squares
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    for (const sq of BOARD) {
      const r = getSquareWorldRect(sq.id);
      const hit = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.d), hitMat);
      hit.rotation.x = -Math.PI / 2;
      hit.position.set(r.x, BOARD_TOP_Y + 0.015, r.z);
      hit.userData = { sqId: sq.id };
      this.scene.add(hit);
      this.hitMeshes.push(hit);
    }

    // 3D Card Decks sitting on the two center diagonals
    const chanceTop = createDeckTopTexture(true);
    const chestTop = createDeckTopTexture(false);
    const cardEdgeRed = new THREE.MeshStandardMaterial({ color: 0xfef2f2, roughness: 0.7 });
    const cardEdgeYel = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.7 });

    const deckGeo = new THREE.BoxGeometry(1.75, 0.22, 1.12);

    this.chanceDeckMesh = new THREE.Mesh(deckGeo, [
      cardEdgeRed, cardEdgeRed,
      new THREE.MeshStandardMaterial({ map: chanceTop, roughness: 0.45 }),
      cardEdgeRed, cardEdgeRed, cardEdgeRed
    ]);
    this.chanceDeckMesh.position.set(-1.95, BOARD_TOP_Y + 0.11, 2.05);
    this.chanceDeckMesh.rotation.y = Math.PI / 4;
    this.chanceDeckMesh.castShadow = true;
    this.chanceDeckMesh.receiveShadow = true;
    this.chanceDeckMesh.userData = { deck: 'chance' };
    this.scene.add(this.chanceDeckMesh);
    this.deckMeshes.push(this.chanceDeckMesh);

    this.chestDeckMesh = new THREE.Mesh(deckGeo, [
      cardEdgeYel, cardEdgeYel,
      new THREE.MeshStandardMaterial({ map: chestTop, roughness: 0.45 }),
      cardEdgeYel, cardEdgeYel, cardEdgeYel
    ]);
    this.chestDeckMesh.position.set(1.95, BOARD_TOP_Y + 0.11, -1.95);
    this.chestDeckMesh.rotation.y = Math.PI / 4;
    this.chestDeckMesh.castShadow = true;
    this.chestDeckMesh.receiveShadow = true;
    this.chestDeckMesh.userData = { deck: 'chest' };
    this.scene.add(this.chestDeckMesh);
    this.deckMeshes.push(this.chestDeckMesh);

    // Animated flying card mesh (hidden until a card is drawn)
    this.flyCardMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.72, 0.025, 1.1),
      new THREE.MeshStandardMaterial({ map: chanceTop, roughness: 0.4 })
    );
    this.flyCardMesh.visible = false;
    this.flyCardMesh.castShadow = true;
    this.scene.add(this.flyCardMesh);
  }

  _buildTabletopProps() {
    // 1. Classic Vĩnh Phát Hugo Game Box resting near top-left of the table
    const lidTex = createBoxLidTexture();
    const boxBlue = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 });
    const boxLidMat = new THREE.MeshStandardMaterial({ map: lidTex, roughness: 0.38 });
    const gameBox = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.85, 2.85),
      [boxBlue, boxBlue, boxLidMat, boxBlue, boxBlue, boxBlue]
    );
    gameBox.position.set(-8.6, 0.425, -4.4);
    gameBox.rotation.y = 0.24;
    gameBox.castShadow = true;
    gameBox.receiveShadow = true;
    this.scene.add(gameBox);

    // 2. Banker's 3D Cash Organizer Tray on the right side containing all 9 Vĩnh Phát bill stacks!
    const trayGroup = new THREE.Group();
    trayGroup.position.set(8.65, 0, 1.45);
    trayGroup.rotation.y = -0.06;

    const trayWood = new THREE.MeshStandardMaterial({ color: 0x2f1e14, roughness: 0.6 });
    const trayBase = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.16, 10.6), trayWood);
    trayBase.position.y = 0.08;
    trayBase.castShadow = true;
    trayBase.receiveShadow = true;
    trayGroup.add(trayBase);

    const paperSide = new THREE.MeshStandardMaterial({ color: 0xf5f5f0, roughness: 0.8 });
    const billGeo = new THREE.BoxGeometry(1.45, 0.22, 0.68);
    // Arrange 9 denominations in 2 neat columns inside the tray
    BILLS.forEach((bill, idx) => {
      const col = idx < 5 ? 0 : 1;
      const row = idx < 5 ? idx : idx - 5;
      const topMat = new THREE.MeshStandardMaterial({
        map: createBillTexture(bill),
        roughness: 0.5
      });
      const stack = new THREE.Mesh(billGeo, [
        paperSide, paperSide, topMat, paperSide, paperSide, paperSide
      ]);
      stack.position.set(col === 0 ? -0.82 : 0.82, 0.27, -3.9 + row * 1.92);
      stack.castShadow = true;
      stack.receiveShadow = true;
      trayGroup.add(stack);
    });
    // Spare Title Deeds stack in the 10th slot of the Banker's tray
    const deedStack = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.36, 1.45),
      new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.6 })
    );
    deedStack.position.set(0.82, 0.34, -3.9 + 4 * 1.92);
    deedStack.castShadow = true;
    trayGroup.add(deedStack);
    this.scene.add(trayGroup);

    // 3. Cozy Vintage Brass Desk Lamp at far top-right corner
    const lampGroup = new THREE.Group();
    lampGroup.position.set(9.4, 0, -6.8);
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a34a, roughness: 0.28, metalness: 0.82 });
    const shadeMat = new THREE.MeshStandardMaterial({
      color: 0x166534,
      roughness: 0.35,
      metalness: 0.15,
      emissive: 0x14532d,
      emissiveIntensity: 0.25
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 0.22, 24), brassMat);
    base.position.y = 0.11;
    base.castShadow = true;
    lampGroup.add(base);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 4.6, 16), brassMat);
    stem.position.y = 2.4;
    stem.castShadow = true;
    lampGroup.add(stem);

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 12), brassMat);
    arm.position.set(-0.55, 4.85, 0.4);
    arm.rotation.z = 0.85;
    arm.rotation.y = 0.55;
    lampGroup.add(arm);

    const shade = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.88, 24, 1, true), shadeMat);
    shade.position.set(-0.95, 4.85, 0.65);
    shade.rotation.z = 0.28;
    shade.rotation.x = 0.2;
    shade.material.side = THREE.DoubleSide;
    lampGroup.add(shade);

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff3b0 })
    );
    bulb.position.set(-0.95, 4.65, 0.65);
    lampGroup.add(bulb);
    this.scene.add(lampGroup);

    // 4. Spare Plastic House/Hotel Bowl near left side of board
    const bowlMat = new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.4, metalness: 0.2 });
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.8, 0.42, 24), bowlMat);
    bowl.position.set(-8.3, 0.21, 1.9);
    bowl.castShadow = true;
    bowl.receiveShadow = true;
    this.scene.add(bowl);

    // Scatter a few decorative miniature plastic houses inside the bowl
    for (let i = 0; i < 6; i++) {
      const m = this._createHouseMesh(i < 4);
      const ang = (i / 6) * Math.PI * 2;
      m.position.set(-8.3 + Math.cos(ang) * 0.45, 0.42, 1.9 + Math.sin(ang) * 0.45);
      m.rotation.y = ang * 1.7;
      this.scene.add(m);
    }
  }

  _buildDice() {
    // BoxGeometry face order: +X(0), -X(1), +Y(2), -Y(3), +Z(4), -Z(5)
    // Opposite faces sum to 7: +Y=1 / -Y=6, +X=2 / -X=5, +Z=3 / -Z=4
    const faceOrder = [2, 5, 1, 6, 3, 4];
    const mats = faceOrder.map(val => new THREE.MeshStandardMaterial({
      map: createDiceFaceTexture(val),
      roughness: 0.25,
      metalness: 0.04
    }));

    const geo = new THREE.BoxGeometry(0.56, 0.56, 0.56);
    const restingPos = [
      new THREE.Vector3(-0.45, BOARD_TOP_Y + 0.28, 0.15),
      new THREE.Vector3(0.45, BOARD_TOP_Y + 0.28, -0.15)
    ];

    this.dice = restingPos.map((p, idx) => {
      const mesh = new THREE.Mesh(geo, mats);
      mesh.position.copy(p);
      mesh.rotation.y = idx === 0 ? 0.2 : -0.35;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      return mesh;
    });
  }

  _quaternionForDiceValue(value, yaw) {
    // Bring desired face to +Y, then apply world yaw around +Y
    const e = new THREE.Euler(0, 0, 0);
    if (value === 1) e.set(0, 0, 0);
    else if (value === 6) e.set(Math.PI, 0, 0);
    else if (value === 3) e.set(-Math.PI / 2, 0, 0);
    else if (value === 4) e.set(Math.PI / 2, 0, 0);
    else if (value === 2) e.set(0, 0, Math.PI / 2);
    else if (value === 5) e.set(0, 0, -Math.PI / 2);

    const qFace = new THREE.Quaternion().setFromEuler(e);
    const qYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    return qYaw.multiply(qFace);
  }

  rollDice3D(d1, d2, onComplete) {
    const startPos = [
      new THREE.Vector3(-1.8, BOARD_TOP_Y + 2.8, 1.4),
      new THREE.Vector3(1.8, BOARD_TOP_Y + 3.1, 1.6)
    ];
    const endPos = [
      new THREE.Vector3(-0.55 + (Math.random() - 0.5) * 0.35, BOARD_TOP_Y + 0.28, 0.25 + (Math.random() - 0.5) * 0.45),
      new THREE.Vector3(0.55 + (Math.random() - 0.5) * 0.35, BOARD_TOP_Y + 0.28, -0.2 + (Math.random() - 0.5) * 0.45)
    ];
    const targetQ = [
      this._quaternionForDiceValue(d1, (Math.random() - 0.5) * 1.6),
      this._quaternionForDiceValue(d2, (Math.random() - 0.5) * 1.6)
    ];
    const spinAxis = [
      new THREE.Vector3(1, 1.3, 0.7).normalize(),
      new THREE.Vector3(-0.9, 1.1, 1.2).normalize()
    ];

    this.diceAnim = {
      t: 0,
      dur: 0.92,
      startPos,
      endPos,
      targetQ,
      spinAxis,
      bounced1: false,
      bounced2: false,
      onComplete
    };
    sfxDiceBounce(0);
  }

  animateCardDraw(isChance) {
    const src = isChance ? this.chanceDeckMesh : this.chestDeckMesh;
    this.flyCardMesh.material.map = src.material[2].map;
    this.flyCardMesh.material.needsUpdate = true;
    this.flyCardMesh.visible = true;
    this.flyCardMesh.position.copy(src.position);
    this.flyCardMesh.position.y += 0.14;
    this.flyCardMesh.rotation.set(0, src.rotation.y, 0);
    this.cardFlyAnim = {
      t: 0,
      dur: 0.72,
      startPos: this.flyCardMesh.position.clone()
    };
  }

  _buildHighlights() {
    this.hoverRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.54, 4),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    this.hoverRing.rotation.x = -Math.PI / 2;
    this.hoverRing.rotation.z = Math.PI / 4;
    this.hoverRing.visible = false;
    this.scene.add(this.hoverRing);

    this.activeBox = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 0.08, 1)),
      new THREE.LineBasicMaterial({ color: 0xef4444 })
    );
    this.activeBox.visible = false;
    this.scene.add(this.activeBox);
  }

  // Sculpted cute molded-plastic 3D Pawn (Hugo-inspired ears & rounded figurine silhouette!)
  _createPawnMesh(hexColor) {
    const g = new THREE.Group();
    const plastic = new THREE.MeshStandardMaterial({
      color: hexColor,
      roughness: 0.24,
      metalness: 0.08
    });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.09, 20), plastic);
    base.position.y = 0.045;
    base.castShadow = true;
    g.add(base);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.21, 0.38, 20), plastic);
    body.position.y = 0.28;
    body.castShadow = true;
    g.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 16), plastic);
    head.position.y = 0.56;
    head.castShadow = true;
    g.add(head);

    // Cute tilted Hugo ears!
    const earGeo = new THREE.ConeGeometry(0.05, 0.14, 10);
    const earL = new THREE.Mesh(earGeo, plastic);
    earL.position.set(-0.15, 0.65, 0);
    earL.rotation.z = 0.65;
    g.add(earL);

    const earR = new THREE.Mesh(earGeo, plastic);
    earR.position.set(0.15, 0.65, 0);
    earR.rotation.z = -0.65;
    g.add(earR);

    // Golden turn halo ring at foot
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.35, 24),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.02;
    halo.visible = false;
    g.add(halo);

    return { group: g, halo };
  }

  // Molded plastic 3D House (green) or Hotel (red/magenta two-story!) with real pitched roof
  _createHouseMesh(isHouse = true) {
    const g = new THREE.Group();
    if (isHouse) {
      const mat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.28, metalness: 0.05 });
      const roofMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.32 });
      const walls = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.16, 0.17), mat);
      walls.position.y = 0.08;
      walls.castShadow = true;
      walls.receiveShadow = true;
      g.add(walls);

      const roofShape = new THREE.Shape();
      roofShape.moveTo(-0.11, 0);
      roofShape.lineTo(0.11, 0);
      roofShape.lineTo(0, 0.105);
      roofShape.closePath();
      const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 0.19, bevelEnabled: false });
      roofGeo.translate(0, 0, -0.095);
      const roof = new THREE.Mesh(roofGeo, roofMat);
      roof.position.y = 0.16;
      roof.castShadow = true;
      g.add(roof);
    } else {
      // Hotel: larger bold magenta-red plastic building with golden pinnacle
      const mat = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.25, metalness: 0.08 });
      const roofMat = new THREE.MeshStandardMaterial({ color: 0xbe185d, roughness: 0.3 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.7 });

      const walls = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.24), mat);
      walls.position.y = 0.14;
      walls.castShadow = true;
      walls.receiveShadow = true;
      g.add(walls);

      const roofShape = new THREE.Shape();
      roofShape.moveTo(-0.20, 0);
      roofShape.lineTo(0.20, 0);
      roofShape.lineTo(0, 0.14);
      roofShape.closePath();
      const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 0.26, bevelEnabled: false });
      roofGeo.translate(0, 0, -0.13);
      const roof = new THREE.Mesh(roofGeo, roofMat);
      roof.position.y = 0.28;
      roof.castShadow = true;
      g.add(roof);

      const crown = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.06), goldMat);
      crown.position.y = 0.43;
      g.add(crown);
    }
    return g;
  }

  _getPawnSlotPos(sqId, playerId, allPlayers) {
    const r = getSquareWorldRect(sqId);
    const same = allPlayers.filter(p => !p.bankrupt && p.pos === sqId);
    const idx = Math.max(0, same.findIndex(p => p.id === playerId));
    const offsets = [
      [-0.24, -0.22],
      [0.24, -0.22],
      [-0.24, 0.24],
      [0.24, 0.24]
    ];
    const [ox, oz] = same.length <= 1 ? [0, 0] : offsets[idx % 4];
    // Shift pawns slightly toward outer half of edge tiles so they don't cover houses on color bar
    let bx = r.x;
    let bz = r.z;
    if (r.side === 'left') bx -= 0.16;
    else if (r.side === 'right') bx += 0.16;
    else if (r.side === 'top') bz -= 0.16;
    else if (r.side === 'bottom') bz += 0.16;
    return new THREE.Vector3(bx + ox, BOARD_TOP_Y, bz + oz);
  }

  setupPlayers(players) {
    // Clear existing pawns
    for (const p of this.pawns) {
      this.scene.remove(p.group);
    }
    this.pawns = players.map(pl => {
      const hex = PLAYER_PALETTE[pl.id].hex;
      const { group, halo } = this._createPawnMesh(hex);
      const pos = this._getPawnSlotPos(pl.pos, pl.id, players);
      group.position.copy(pos);
      this.scene.add(group);
      return { group, halo, playerId: pl.id, pos: pl.pos, anim: null };
    });
  }

  syncState(players, props, activeTurnId) {
    // Update pawns visibility, halo, and non-animating positions
    for (const pl of players) {
      const rec = this.pawns[pl.id];
      if (!rec) continue;
      rec.group.visible = !pl.bankrupt;
      rec.halo.visible = (!pl.bankrupt && pl.id === activeTurnId);
      if (!rec.anim && !pl.bankrupt) {
        const target = this._getPawnSlotPos(pl.pos, pl.id, players);
        rec.group.position.copy(target);
        rec.pos = pl.pos;
      }
    }

    // Highlight active player's tile
    const curPl = players[activeTurnId];
    if (curPl && !curPl.bankrupt) {
      const r = getSquareWorldRect(curPl.pos);
      this.activeBox.scale.set(r.w, 1, r.d);
      this.activeBox.position.set(r.x, BOARD_TOP_Y + 0.045, r.z);
      this.activeBox.visible = true;
      if (this.camPreset === 'follow') {
        this._focusOnSquare(curPl.pos);
      }
    } else {
      this.activeBox.visible = false;
    }

    // Sync ownership markers & 3D houses/hotels for all 28 properties
    for (const [idStr, st] of Object.entries(props)) {
      const sqId = Number(idStr);
      this._syncOwnerMarker(sqId, st, players);
      this._syncHousesOnSquare(sqId, st);
    }
  }

  _syncOwnerMarker(sqId, st, players) {
    let marker = this.ownerMarkers.get(sqId);
    if (st.owner === null) {
      if (marker) {
        this.scene.remove(marker);
        this.ownerMarkers.delete(sqId);
      }
      return;
    }
    const r = getSquareWorldRect(sqId);
    const hex = st.mortgaged ? 0x52525b : PLAYER_PALETTE[st.owner].hex;

    if (!marker) {
      const isHoriz = (r.side === 'top' || r.side === 'bottom');
      const geo = isHoriz ? new THREE.BoxGeometry(0.72, 0.06, 0.11) : new THREE.BoxGeometry(0.11, 0.06, 0.72);
      marker = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: hex, roughness: 0.35 }));
      marker.castShadow = true;
      // Place along outer rim of the square
      let mx = r.x;
      let mz = r.z;
      if (r.side === 'left') mx = r.x - r.w / 2 + 0.09;
      else if (r.side === 'right') mx = r.x + r.w / 2 - 0.09;
      else if (r.side === 'top') mz = r.z - r.d / 2 + 0.09;
      else if (r.side === 'bottom') mz = r.z + r.d / 2 - 0.09;
      marker.position.set(mx, BOARD_TOP_Y + 0.03, mz);
      this.scene.add(marker);
      this.ownerMarkers.set(sqId, marker);
    } else {
      marker.material.color.setHex(hex);
    }
  }

  _syncHousesOnSquare(sqId, st) {
    const prevGrp = this.structureGroups.get(sqId);
    const prevCount = prevGrp ? prevGrp.userData.houses : 0;
    if (prevCount === st.houses) return;

    if (prevGrp) {
      this.scene.remove(prevGrp);
      this.structureGroups.delete(sqId);
    }
    if (st.houses <= 0) return;

    const r = getSquareWorldRect(sqId);
    const grp = new THREE.Group();
    grp.userData.houses = st.houses;

    // Orient structures along the inner color bar of each tile
    let bx = r.x;
    let bz = r.z;
    let rotY = 0;
    if (r.side === 'left') { bx = r.x + r.w / 2 - 0.18; rotY = Math.PI / 2; }
    else if (r.side === 'right') { bx = r.x - r.w / 2 + 0.18; rotY = -Math.PI / 2; }
    else if (r.side === 'top') { bz = r.z + r.d / 2 - 0.18; rotY = Math.PI; }
    else if (r.side === 'bottom') { bz = r.z - r.d / 2 + 0.18; rotY = 0; }

    grp.position.set(bx, BOARD_TOP_Y, bz);
    grp.rotation.y = rotY;

    if (st.houses === 5) {
      const hotel = this._createHouseMesh(false);
      hotel.position.set(0, 0, 0);
      grp.add(hotel);
      if (st.houses > prevCount) {
        hotel.position.y = 0.8;
        this.popAnims.push({ mesh: hotel, t: 0, targetY: 0 });
        sfxBuild();
      }
    } else {
      const spacing = 0.22;
      const startX = -((st.houses - 1) * spacing) / 2;
      for (let i = 0; i < st.houses; i++) {
        const house = this._createHouseMesh(true);
        house.position.set(startX + i * spacing, 0, 0);
        grp.add(house);
        if (i >= prevCount) {
          house.position.y = 0.7;
          this.popAnims.push({ mesh: house, t: 0, targetY: 0 });
          sfxBuild();
        }
      }
    }

    this.scene.add(grp);
    this.structureGroups.set(sqId, grp);
  }

  // Smooth step-by-step parabolic hop animation along the 40 squares!
  animatePawnSteps(playerId, fromPos, steps, players, onPassGo, onDone) {
    const rec = this.pawns[playerId];
    if (!rec) { if (onDone) onDone(); return; }
    const total = Math.abs(steps);
    const dir = steps >= 0 ? 1 : -1;
    let cur = fromPos;
    let stepIdx = 0;

    const nextHop = () => {
      if (stepIdx >= total) {
        rec.anim = null;
        if (onDone) onDone();
        return;
      }
      const prev = cur;
      cur = (cur + dir + 40) % 40;
      players[playerId].pos = cur;
      if (dir > 0 && cur === 0 && prev === 39 && onPassGo) {
        onPassGo();
      }
      const start = rec.group.position.clone();
      const end = this._getPawnSlotPos(cur, playerId, players);
      rec.anim = {
        start,
        end,
        t: 0,
        dur: 0.16,
        onFinish: () => {
          sfxStep();
          if (this.camPreset === 'follow') this._focusOnSquare(cur);
          stepIdx += 1;
          nextHop();
        }
      };
    };

    nextHop();
  }

  _getPresetPose(preset, activeSqId = 0) {
    const aspect = this.camera.aspect || 1;
    const isPortrait = aspect < 0.9;
    const pScale = isPortrait ? Math.min(1.42, Math.max(0.95, 0.62 / Math.max(aspect, 0.42))) : 1;

    if (preset === 'iso') {
      if (isPortrait) {
        return {
          pos: new THREE.Vector3(0, 17.0 * pScale, 15.8 * pScale),
          target: new THREE.Vector3(0, 0.2, 1.1)
        };
      }
      return {
        pos: new THREE.Vector3(2.2, 15.4, 15.2),
        target: new THREE.Vector3(2.0, 0.2, 0.3)
      };
    }
    if (preset === 'top') {
      if (isPortrait) {
        return {
          pos: new THREE.Vector3(0, 21.8 * pScale, 1.3),
          target: new THREE.Vector3(0, 0.2, 1.1)
        };
      }
      return {
        pos: new THREE.Vector3(1.5, 21.2, 0.8),
        target: new THREE.Vector3(1.5, 0.2, 0)
      };
    }
    if (preset === 'low') {
      if (isPortrait) {
        return {
          pos: new THREE.Vector3(-8.2 * pScale, 9.5 * pScale, 13.5 * pScale),
          target: new THREE.Vector3(0, 0.3, 0.8)
        };
      }
      return {
        pos: new THREE.Vector3(-9.5, 7.2, 11.8),
        target: new THREE.Vector3(0.4, 0.4, -0.3)
      };
    }
    // follow
    const r = getSquareWorldRect(activeSqId);
    const dir = new THREE.Vector3(r.x, 0, r.z);
    if (dir.lengthSq() < 0.01) dir.set(0, 0, 1);
    dir.normalize();
    const dist = isPortrait ? 7.8 : 5.8;
    const h = isPortrait ? 9.8 : 7.6;
    return {
      pos: new THREE.Vector3(r.x + dir.x * dist, h, r.z + dir.z * dist),
      target: new THREE.Vector3(r.x * 0.65, 0.3, r.z * 0.65)
    };
  }

  setCameraPreset(preset, activeSqId = 0) {
    this.camPreset = preset;
    const pose = this._getPresetPose(preset, activeSqId);
    this._lerpCam(pose.pos, pose.target);
  }

  _focusOnSquare(sqId) {
    const pose = this._getPresetPose('follow', sqId);
    this._lerpCam(pose.pos, pose.target);
  }

  _lerpCam(pos, target) {
    this.camLerp = {
      startPos: this.camera.position.clone(),
      endPos: pos,
      startTarget: this.controls.target.clone(),
      endTarget: target,
      t: 0
    };
  }

  _bindEvents() {
    const dom = this.renderer.domElement;

    this._onResize = () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      const prevPortrait = this.camera.aspect < 0.9;
      const newAspect = w / h;
      const nowPortrait = newAspect < 0.9;
      this.camera.fov = nowPortrait ? 52 : 42;
      this.camera.aspect = newAspect;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      if (prevPortrait !== nowPortrait) {
        const pose = this._getPresetPose(this.camPreset, 0);
        this._lerpCam(pose.pos, pose.target);
      }
    };
    window.addEventListener('resize', this._onResize);
    window.addEventListener('orientationchange', () => setTimeout(this._onResize, 200));

    const updatePointer = (ev) => {
      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    dom.addEventListener('pointermove', (ev) => {
      if (ev.pointerType === 'touch') return; // Avoid sticky hover tooltip on iPhone touch
      updatePointer(ev);
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.hitMeshes, false);
      if (hits.length > 0) {
        const sqId = hits[0].object.userData.sqId;
        const r = getSquareWorldRect(sqId);
        this.hoverRing.position.set(r.x, BOARD_TOP_Y + 0.025, r.z);
        this.hoverRing.scale.set(r.w * 0.88, r.d * 0.88, 1);
        this.hoverRing.visible = true;
        dom.style.cursor = 'pointer';
        this.onSquareHover(sqId, ev.clientX, ev.clientY);
      } else {
        this.hoverRing.visible = false;
        dom.style.cursor = 'grab';
        this.onSquareHover(null, 0, 0);
      }
    });

    dom.addEventListener('pointerdown', (ev) => {
      this.pointerDownPos = { x: ev.clientX, y: ev.clientY };
      this.camLerp = null; // Let user freely orbit immediately
    });

    dom.addEventListener('pointerup', (ev) => {
      const dx = ev.clientX - this.pointerDownPos.x;
      const dy = ev.clientY - this.pointerDownPos.y;
      const tapSlop = ev.pointerType === 'touch' ? 144 : 36; // 12px for finger, 6px for mouse
      if (dx * dx + dy * dy > tapSlop) return; // Was a drag/orbit, not a tap

      updatePointer(ev);
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const deckHits = this.raycaster.intersectObjects(this.deckMeshes, false);
      if (deckHits.length > 0) {
        this.onDeckClick(deckHits[0].object.userData.deck);
        return;
      }
      const tileHits = this.raycaster.intersectObjects(this.hitMeshes, false);
      if (tileHits.length > 0) {
        this.onSquareClick(tileHits[0].object.userData.sqId);
      }
    });
  }

  _animate() {
    if (!this._running) return;
    requestAnimationFrame(() => this._animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.getElapsedTime();

    // Smooth camera preset transition
    if (this.camLerp) {
      this.camLerp.t = Math.min(1, this.camLerp.t + dt * 2.4);
      const ease = 1 - Math.pow(1 - this.camLerp.t, 3);
      this.camera.position.lerpVectors(this.camLerp.startPos, this.camLerp.endPos, ease);
      this.controls.target.lerpVectors(this.camLerp.startTarget, this.camLerp.endTarget, ease);
      if (this.camLerp.t >= 1) this.camLerp = null;
    }

    // Pulse active pawn halo
    for (const p of this.pawns) {
      if (p.halo.visible) {
        const s = 1 + Math.sin(elapsed * 5.2) * 0.12;
        p.halo.scale.set(s, s, 1);
      }
      // Step-by-step parabolic hop animation
      if (p.anim) {
        p.anim.t = Math.min(1, p.anim.t + dt / p.anim.dur);
        const u = p.anim.t;
        p.group.position.lerpVectors(p.anim.start, p.anim.end, u);
        p.group.position.y = BOARD_TOP_Y + Math.sin(u * Math.PI) * 0.62;
        if (u >= 1) {
          const cb = p.anim.onFinish;
          p.anim = null;
          if (cb) cb();
        }
      }
    }

    // 3D tumbling dice physics-like bounce & settle
    if (this.diceAnim) {
      const a = this.diceAnim;
      a.t = Math.min(1, a.t + dt / a.dur);
      const u = a.t;

      // Damped double-bounce vertical arc
      let bounceH = 0;
      if (u < 0.55) {
        bounceH = Math.sin((u / 0.55) * Math.PI) * 2.5;
      } else if (u < 0.82) {
        if (!a.bounced1) { a.bounced1 = true; sfxDiceBounce(1); }
        bounceH = Math.sin(((u - 0.55) / 0.27) * Math.PI) * 0.72;
      } else {
        if (!a.bounced2) { a.bounced2 = true; sfxDiceBounce(2); }
        bounceH = Math.sin(((u - 0.82) / 0.18) * Math.PI) * 0.18;
      }

      const horizEase = 1 - Math.pow(1 - u, 2.2);
      for (let i = 0; i < 2; i++) {
        const dMesh = this.dice[i];
        dMesh.position.lerpVectors(a.startPos[i], a.endPos[i], horizEase);
        dMesh.position.y = BOARD_TOP_Y + 0.28 + bounceH;

        if (u < 0.76) {
          dMesh.rotateOnWorldAxis(a.spinAxis[i], dt * (16 - u * 10));
        } else {
          const slerpT = Math.min(1, (u - 0.76) / 0.24);
          dMesh.quaternion.slerp(a.targetQ[i], slerpT * 0.45 + 0.2);
        }
      }

      if (u >= 1) {
        for (let i = 0; i < 2; i++) {
          this.dice[i].position.copy(a.endPos[i]);
          this.dice[i].quaternion.copy(a.targetQ[i]);
        }
        const cb = a.onComplete;
        this.diceAnim = null;
        if (cb) cb();
      }
    }

    // Card draw fly-up animation
    if (this.cardFlyAnim) {
      const ca = this.cardFlyAnim;
      ca.t = Math.min(1, ca.t + dt / ca.dur);
      const u = ca.t;
      const ease = 1 - Math.pow(1 - u, 3);
      this.flyCardMesh.position.lerpVectors(ca.startPos, new THREE.Vector3(0, BOARD_TOP_Y + 2.4, 0.8), ease);
      this.flyCardMesh.rotation.z = Math.sin(u * Math.PI) * 0.35;
      this.flyCardMesh.rotation.x = ease * 0.45;
      if (u >= 1) {
        this.flyCardMesh.visible = false;
        this.cardFlyAnim = null;
      }
    }

    // House / Hotel drop-in pop animations
    for (let i = this.popAnims.length - 1; i >= 0; i--) {
      const pa = this.popAnims[i];
      pa.t = Math.min(1, pa.t + dt * 3.4);
      const u = pa.t;
      // Elastic settle
      const bounce = u < 0.7 ? (1 - u / 0.7) * 0.75 : Math.sin(((u - 0.7) / 0.3) * Math.PI) * 0.14;
      pa.mesh.position.y = pa.targetY + bounce;
      if (u >= 1) {
        pa.mesh.position.y = pa.targetY;
        this.popAnims.splice(i, 1);
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}
