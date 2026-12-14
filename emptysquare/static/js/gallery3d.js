// The 3D gallery for the gallery3d shortcode. World units are cm; x is east, y is up, z is south.
import * as THREE from "./three-0.187.0/three.module.min.js";

const WALL_NAMES = ["north", "east", "south", "west"];
const ENTRANCE = 40, HEADINGS = 8, MARGIN = 1.35, EYE = 160, CEILING = 340, VFOV = 50, MOVE_MS = 900, NEAREST = 60;
const PRINT_BORDER = 0.05, FRAME_WIDTH = 3, FRAME_DEPTH = 3;
const SHADOW = { blur: 1.5, drop: 0.8, opacity: 0.22, pixelsPerCm: 4 };
const DOOR_WIDTH = 100, DOOR_HEIGHT = 215, HANDLE_HEIGHT = 100, HANDLE_INSET = 10;
// A glass double door is an opening with a transom above its two leaves; windows are openings too.
const GLASS_DOOR = { w: 180, h: 250, leaf: 215 }, WINDOW = { w: 185, bottom: 60, top: 250 };
const MULLION = 5, MULLION_DEPTH = 10, OUTSIDE = 150;
const SIGN = { color: "#c8102e", font: "bold 22px sans-serif", pixelsPerCm: 8 };
const COLORS = { wall: 0xf7f6f3, floor: 0x8e8b86, ceiling: 0xffffff, door: 0x5c544c, handle: 0xc8c8c8, mullion: 0x34322f, sky: 0xcfe5f4, paper: 0xf6f5f1, frame: 0xc4a076, outline: 0x9a9a9a };

const TAU = 2 * Math.PI;
const mod = (a, n) => ((a % n) + n) % n;
// A soft shadow for a w × h cm picture, as a texture for a plane w + 2 * pad by h + 2 * pad.
function shadowTexture(w, h, pad) {
  const k = SHADOW.pixelsPerCm, canvas = document.createElement("canvas");
  canvas.width = Math.ceil((w + 2 * pad) * k);
  canvas.height = Math.ceil((h + 2 * pad) * k);
  const ctx = canvas.getContext("2d");
  // Draw the rectangle off the canvas so only its blurred shadow lands on it.
  ctx.shadowColor = `rgba(0, 0, 0, ${SHADOW.opacity})`;
  ctx.shadowBlur = SHADOW.blur * 2 * k;
  ctx.shadowOffsetX = canvas.width;
  ctx.fillRect(pad * k - canvas.width, pad * k, w * k, h * k);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Lettering painted on glass to be read from outside, so it is mirrored as seen from inside.
function signTexture(text, w, h) {
  const k = SIGN.pixelsPerCm, canvas = document.createElement("canvas");
  canvas.width = Math.ceil(w * k);
  canvas.height = Math.ceil(h * k);
  const ctx = canvas.getContext("2d");
  ctx.scale(-k, k);
  ctx.translate(-w, 0);
  ctx.font = SIGN.font;
  ctx.fillStyle = SIGN.color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, w / 2, h / 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Each wall's frame of reference: the origin is its left end at the floor, as seen from inside the room;
// yaw is the camera's (and a picture's) rotation when facing it.
function makeWalls(width, depth) {
  const spec = { north: [0, 0, 1, 0, 0], east: [width, 0, 0, 1, -Math.PI / 2], south: [width, depth, -1, 0, Math.PI], west: [0, depth, 0, -1, Math.PI / 2] };
  const walls = {};
  for (const name of WALL_NAMES) {
    const [x, z, rx, rz, yaw] = spec[name];
    const length = rx ? width : depth;
    walls[name] = {
      name, yaw, length, depth: rx ? depth : width,
      at: (u, v, out = 0) => new THREE.Vector3(x + rx * u - rz * out, v, z + rz * u + rx * out),
    };
  }
  return walls;
}

class Gallery {
  constructor(root) {
    this.root = root;
    const layout = JSON.parse(root.querySelector(".g3d-layout").textContent);
    this.base = root.dataset.base;
    this.room = layout.room;
    this.walls = makeWalls(this.room.width, this.room.depth);
    this.groups = [];
    this.items = [];
    for (const name of WALL_NAMES) {
      const groups = layout.walls[name].map(g => this.makeGroup(this.walls[name], g)).sort((a, b) => a.u - b.u);
      for (const group of groups) {
        group.index = this.groups.length;
        this.groups.push(group);
        for (const item of group.items) {
          item.index = this.items.length;
          this.items.push(item);
        }
      }
    }
    // Visitors start just inside the south wall, looking north, until they first move.
    this.state = { level: 0, facing: 0, group: 0, item: 0, entering: true };
    this.caption = root.querySelector(".g3d-caption");
    this.nav = { left: root.querySelector(".g3d-left"), right: root.querySelector(".g3d-right"), out: root.querySelector(".g3d-out") };
    this.initScene(root.querySelector(".g3d-view"));
    this.initControls();
    this.updateNav();
    this.jump();
  }

  makeGroup(wall, spec) {
    const items = spec.items.map(it => {
      const border = it.mount === "print" ? PRINT_BORDER * it.w : it.mount === "frame" ? FRAME_WIDTH : 0;
      const imageW = it.w - 2 * border, imageH = imageW / it.aspect;
      return { ...it, wall, artist: spec.artist, border, imageW, imageH, h: imageH + 2 * border };
    }).sort((a, b) => a.u - b.u || b.v - a.v);
    const left = Math.min(...items.map(i => i.u - i.w / 2)), right = Math.max(...items.map(i => i.u + i.w / 2));
    const bottom = Math.min(...items.map(i => i.v - i.h / 2)), top = Math.max(...items.map(i => i.v + i.h / 2));
    const group = { wall, items, u: (left + right) / 2, v: (bottom + top) / 2, w: right - left, h: top - bottom };
    for (const item of items) item.group = group;
    return group;
  }

  initScene(view) {
    this.view = view;
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    view.prepend(this.renderer.domElement);
    this.camera = new THREE.PerspectiveCamera(VFOV, 1, 5, 5000);
    this.camera.rotation.order = "YXZ";
    const scene = this.scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0xb0aca5, 4.1));
    const sun = new THREE.DirectionalLight(0xffffff, 0.6);
    sun.position.set(-0.6, 1, 0.3);
    scene.add(sun);

    const { width, depth } = this.room;
    const lambert = color => new THREE.MeshLambertMaterial({ color });
    const plane = (w, h, material, position, yaw, pitch = 0) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
      mesh.position.copy(position);
      mesh.rotation.set(pitch, yaw, 0, "YXZ");
      scene.add(mesh);
      return mesh;
    };
    plane(width, depth, lambert(COLORS.floor), new THREE.Vector3(width / 2, 0, depth / 2), 0, -Math.PI / 2);
    plane(width, depth, new THREE.MeshBasicMaterial({ color: COLORS.ceiling }), new THREE.Vector3(width / 2, CEILING, depth / 2), 0, Math.PI / 2);
    const box = (w, h, d, material, wall, u, v, out) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
      mesh.position.copy(wall.at(u, v, out + d / 2));
      mesh.rotation.y = wall.yaw;
      scene.add(mesh);
      return mesh;
    };
    const mullion = lambert(COLORS.mullion), handle = lambert(COLORS.handle);
    const bar = (wall, u0, u1, v0, v1, out = -MULLION_DEPTH / 2, material = mullion, depth = MULLION_DEPTH) =>
      box(u1 - u0, v1 - v0, depth, material, wall, (u0 + u1) / 2, (v0 + v1) / 2, out);

    // Openings in each wall, as [left, right, bottom, top], each with a frame of mullions inside its edges.
    const openings = Object.fromEntries(WALL_NAMES.map(name => [name, []]));
    const opening = (wall, u0, u1, v0, v1) => {
      openings[wall.name].push([u0, u1, v0, v1]);
      bar(wall, u0, u1, v1 - MULLION, v1);
      if (v0 > 0) bar(wall, u0, u1, v0, v0 + MULLION);
      bar(wall, u0, u0 + MULLION, v0, v1);
      bar(wall, u1 - MULLION, u1, v0, v1);
    };
    for (const { wall: name, u } of this.room.windows || []) {
      opening(this.walls[name], u - WINDOW.w / 2, u + WINDOW.w / 2, WINDOW.bottom, WINDOW.top);
    }
    for (const { wall: name, u, glass, sign } of this.room.doors) {
      const wall = this.walls[name];
      if (glass) {
        const { w, h, leaf } = GLASS_DOOR;
        opening(wall, u - w / 2, u + w / 2, 0, h);
        bar(wall, u - w / 2, u + w / 2, leaf - MULLION / 2, leaf + MULLION / 2);
        bar(wall, u - MULLION / 2, u + MULLION / 2, 0, leaf);
        for (const side of [-1, 1]) bar(wall, u + side * 12 - 1.25, u + side * 12 + 1.25, 80, 125, MULLION_DEPTH / 2 + 3, handle, 2.5);
        if (sign) {
          const sw = w - 2 * MULLION, sh = h - MULLION - (leaf + MULLION / 2);
          plane(sw, sh, new THREE.MeshBasicMaterial({ map: signTexture(sign, sw, sh), transparent: true, depthWrite: false }),
            wall.at(u, h - MULLION - sh / 2, 0), wall.yaw);
        }
      } else {
        const knobU = u + DOOR_WIDTH / 2 - HANDLE_INSET;
        plane(DOOR_WIDTH, DOOR_HEIGHT, lambert(COLORS.door), wall.at(u, DOOR_HEIGHT / 2, 0.5), wall.yaw);
        box(6, 6, 1, handle, wall, knobU, HANDLE_HEIGHT, 0.5);
        box(1.5, 1.5, 5, handle, wall, knobU, HANDLE_HEIGHT, 1.5);
        box(12, 2, 2, handle, wall, knobU - 5, HANDLE_HEIGHT, 6.5);
      }
    }
    // The wall's outline starts below the floor so that openings at floor level are holes inside it.
    const rect = (Kind, [u0, u1, v0, v1]) => new Kind([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([x, y]) => new THREE.Vector2(x, y)));
    this.wallMeshes = WALL_NAMES.map(name => {
      const wall = this.walls[name], shape = rect(THREE.Shape, [0, wall.length, -1, CEILING]);
      shape.holes = openings[name].map(o => rect(THREE.Path, o));
      if (shape.holes.length) {
        plane(wall.length + 2 * OUTSIDE, CEILING + 2 * OUTSIDE, new THREE.MeshBasicMaterial({ color: COLORS.sky }),
          wall.at(wall.length / 2, CEILING / 2, -OUTSIDE), wall.yaw);
      }
      const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), lambert(COLORS.wall));
      mesh.position.copy(wall.at(0, 0));
      mesh.rotation.y = wall.yaw;
      scene.add(mesh);
      return mesh;
    });

    const loader = new THREE.TextureLoader();
    const anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.pickables = [];
    for (const item of this.items) {
      const { wall, u, v } = item;
      const add = mesh => { mesh.userData.item = item; this.pickables.push(mesh); return mesh; };
      const pad = 3 * SHADOW.blur;
      plane(item.w + 2 * pad, item.h + 2 * pad,
        new THREE.MeshBasicMaterial({ map: shadowTexture(item.w, item.h, pad), transparent: true, depthWrite: false }),
        wall.at(u, v - SHADOW.drop, 0.1), wall.yaw);
      if (item.mount === "print") {
        add(plane(item.w, item.h, new THREE.MeshBasicMaterial({ color: COLORS.paper }), wall.at(u, v, 0.2), wall.yaw));
      } else if (item.mount === "frame") {
        add(box(item.w, item.h, FRAME_DEPTH, lambert(COLORS.frame), wall, u, v, 0));
      }
      const material = new THREE.MeshBasicMaterial({ color: 0xcccccc });
      add(plane(item.imageW, item.imageH, material, wall.at(u, v, item.mount === "frame" ? FRAME_DEPTH + 0.1 : 0.4), wall.yaw));
      item.load = () => loader.load(this.base + item.src, texture => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = anisotropy;
        material.map = texture;
        material.color.set(0xffffff);
        material.needsUpdate = true;
        this.render();
      });
    }

    const square = new THREE.BufferGeometry().setFromPoints(
      [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
    this.outline = new THREE.LineLoop(square, new THREE.LineBasicMaterial({ color: COLORS.outline }));
    this.outline.visible = false;
    scene.add(this.outline);

    new ResizeObserver(() => this.resize()).observe(view);
    new IntersectionObserver((entries, observer) => {
      if (entries.some(e => e.isIntersecting)) {
        observer.disconnect();
        for (const item of this.items) item.load();
      }
    }, { rootMargin: "400px" }).observe(view);
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.view;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (!this.tween) this.jump();
  }

  // The camera pose for the current state: the room's center facing one of HEADINGS directions, or squarely in front of a
  // group or an item, near enough that it fills the view with a margin.
  target() {
    const { level, facing } = this.state;
    if (level === 0) {
      const position = this.center();
      if (this.state.entering) position.z = this.room.depth - ENTRANCE;
      return { position, yaw: -facing * TAU / HEADINGS };
    }
    const thing = level === 1 ? this.groups[this.state.group] : this.items[this.state.item];
    const tan = Math.tan(THREE.MathUtils.degToRad(VFOV / 2));
    const fit = Math.max(thing.h / 2, thing.w / 2 / this.camera.aspect) / tan * MARGIN;
    const distance = THREE.MathUtils.clamp(fit, NEAREST, thing.wall.depth - NEAREST);
    return { position: thing.wall.at(thing.u, thing.v, distance), yaw: thing.wall.yaw };
  }

  center() {
    return new THREE.Vector3(this.room.width / 2, EYE, this.room.depth / 2);
  }

  jump() {
    const { position, yaw } = this.target();
    this.camera.position.copy(position);
    this.camera.rotation.y = yaw;
    this.render();
  }

  // Move the camera to the current state's pose. A turn of +1 turns right (clockwise seen from above),
  // -1 turns left, 0 turns whichever way is shorter.
  go(turn = 0) {
    this.state.entering = false;
    const { position, yaw } = this.target();
    const from = this.camera.position.clone(), fromYaw = this.camera.rotation.y;
    let delta = mod(yaw - fromYaw, TAU);
    if (delta < 1e-6 || TAU - delta < 1e-6) delta = 0;
    else if (turn > 0 || (turn === 0 && delta > Math.PI)) delta -= TAU;
    const start = performance.now();
    this.updateNav();
    const tween = this.tween = () => {
      if (this.tween !== tween) return;
      const t = Math.min(1, (performance.now() - start) / MOVE_MS), e = easeInOut(t);
      this.camera.position.lerpVectors(from, position, e);
      this.camera.rotation.y = t < 1 ? fromYaw + delta * e : yaw;
      this.render();
      if (t < 1) requestAnimationFrame(tween);
      else this.tween = null;
    };
    requestAnimationFrame(tween);
  }

  step(dir) {
    const s = this.state;
    if (s.level === 0) s.facing = mod(s.facing + dir, HEADINGS);
    else if (s.level === 1) s.group = mod(s.group + dir, this.groups.length);
    else {
      s.item = mod(s.item + dir, this.items.length);
      s.group = this.items[s.item].group.index;
    }
    this.go(dir);
  }

  // Approach a group from the room's center, or an item from a group. A group with one item is no
  // different from its item, so go straight to the item.
  approach(item) {
    const s = this.state;
    if (s.level === 0) {
      if (!item) {
        // The group nearest the middle of the view.
        const center = this.center(), yaw = -s.facing * TAU / HEADINGS;
        const offAxis = g => {
          const d = g.wall.at(g.u, g.v).sub(center);
          return Math.abs(mod(Math.atan2(-d.x, -d.z) - yaw + Math.PI, TAU) - Math.PI);
        };
        item = this.groups.reduce((a, b) => (offAxis(b) < offAxis(a) ? b : a)).items[0];
      }
      if (item.group.items.length > 1) {
        s.level = 1;
        s.group = item.group.index;
        return this.go();
      }
    } else if (!item) {
      if (s.level === 2) return;
      const items = this.groups[s.group].items;
      item = items[items.length >> 1];
    }
    s.level = 2;
    s.item = item.index;
    s.group = item.group.index;
    this.go();
  }

  retreat() {
    const s = this.state;
    if (s.level === 0) return;
    s.level = s.level === 2 && this.groups[s.group].items.length > 1 ? 1 : 0;
    if (s.level === 0) s.facing = WALL_NAMES.indexOf(this.groups[s.group].wall.name) * HEADINGS / 4;
    this.go();
  }

  updateNav() {
    const s = this.state, turning = s.level === 0;
    this.nav.left.title = this.nav.left.ariaLabel = turning ? "Turn left" : "Move left";
    this.nav.right.title = this.nav.right.ariaLabel = turning ? "Turn right" : "Move right";
    this.nav.out.hidden = turning;
    this.caption.textContent = s.level === 2 ? this.items[s.item].artist : "";
    this.hover(null);
  }

  // What clicking the picture under the pointer would approach: a group from the room's center, else an item.
  hoverTarget(item) {
    if (!item) return null;
    if (this.state.level === 0) return item.group;
    return this.state.level === 2 && item.index === this.state.item ? null : item;
  }

  hover(item) {
    const target = this.hoverTarget(item);
    const canvas = this.renderer.domElement;
    canvas.style.cursor = target ? "zoom-in" : this.state.level ? "zoom-out" : "default";
    if (!target && !this.outline.visible) return;
    this.outline.visible = !!target;
    if (target) {
      const pad = 4;
      this.outline.position.copy(target.wall.at(target.u, target.v, 0.6));
      this.outline.rotation.y = target.wall.yaw;
      this.outline.scale.set(target.w + 2 * pad, target.h + 2 * pad, 1);
    }
    this.render();
  }

  pick(event) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const pointer = new THREE.Vector2((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(pointer, this.camera);
    const hit = raycaster.intersectObjects([...this.pickables, ...this.wallMeshes])[0];
    return hit && hit.object.userData.item;
  }

  initControls() {
    const canvas = this.renderer.domElement;
    let down = null;
    canvas.addEventListener("pointermove", e => { if (e.pointerType === "mouse" && !this.tween) this.hover(this.pick(e)); });
    canvas.addEventListener("pointerleave", () => this.hover(null));
    canvas.addEventListener("pointerdown", e => { down = { x: e.clientX, y: e.clientY }; });
    canvas.addEventListener("pointerup", e => {
      if (!down) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      down = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) return this.step(dx < 0 ? 1 : -1);
      if (Math.hypot(dx, dy) > 8) return;
      const item = this.pick(e);
      if (this.hoverTarget(item)) this.approach(item);
      else if (!item) this.retreat();
    });
    this.nav.left.addEventListener("click", () => this.step(-1));
    this.nav.right.addEventListener("click", () => this.step(1));
    this.nav.out.addEventListener("click", () => this.retreat());
    const keys = {
      ArrowLeft: () => this.step(-1), ArrowRight: () => this.step(1),
      ArrowUp: () => this.approach(), Enter: () => this.approach(),
      ArrowDown: () => this.retreat(), Escape: () => this.retreat(),
    };
    this.root.addEventListener("keydown", e => {
      if (e.target !== this.root || !keys[e.key]) return;
      e.preventDefault();
      keys[e.key]();
    });
    fullscreenToggle(this.root, this.root.querySelector(".g3d-fs"), "g3d-pseudo-fs");
  }

  render() { this.renderer.render(this.scene, this.camera); }
}

for (const root of document.querySelectorAll(".g3d-root")) new Gallery(root);
