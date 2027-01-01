import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FISH_CATALOG, getFishSpeciesById } from '../src/fish-catalog.js';
import { buildFishModel } from '../src/assets/fish-geometry.js';
import { buildFishCreel } from '../src/assets/creel-geometry.js';
import { createBambooWeaveTexture } from '../src/textures/procedural-textures.js';

/**
 * Interactive 3D Fish Creel Viewer (`鱼篓查看器`).
 * Displays caught species collection (X/4), catch records, and a draggable 360° 3D turntable
 * showcasing either the woven bamboo creel (`fish-creel.glb`) or any caught fish `.glb` with live tail animation!
 */
export class FishCreelViewer {
  constructor(options = {}) {
    this.modalEl = options.modalEl;
    this.stageEl = options.stageEl;
    this.titleEl = options.titleEl;
    this.metaEl = options.metaEl;
    this.flavorEl = options.flavorEl;
    this.speciesGridEl = options.speciesGridEl;
    this.historyListEl = options.historyListEl;
    this.countBadgeEl = options.countBadgeEl;
    this.assetsBaseUrl = (options.assetsBaseUrl || '../assets/').replace(/\/?$/, '/');
    this.onClose = options.onClose || null;

    this.isOpen = false;
    this.catchHistory = [];
    this.selectedKey = 'creel'; // 'creel' or species id

    // Lazy 3D turntable renderer (renders ONLY while modal is open)
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.turntable = null;
    this.loadedModels = new Map();
    this.currentModel = null;
    this.weaveTexture = null;
    this.rafId = null;

    this.yaw = 0.55;
    this.pitch = 0.16;
    this.autoSpin = true;
    this._dragging = false;
    this._lastX = 0;
    this._lastY = 0;
    this._prevMs = 0;
    this._time = 0;

    this._bindModalEvents();
  }

  _ensureRenderer() {
    if (this.renderer) return;
    const rect = this.stageEl.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width || 320));
    const h = Math.max(180, Math.round(rect.height || 220));

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.stageEl.innerHTML = '';
    this.stageEl.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, w / h, 0.05, 20);
    this.camera.position.set(0, 0.36, 1.42);
    this.camera.lookAt(0, 0.06, 0);

    this.scene.add(new THREE.HemisphereLight(0xeef8ff, 0x628067, 1.25));
    const keyLight = new THREE.DirectionalLight(0xfff4da, 1.9);
    keyLight.position.set(2.4, 3.2, 2.5);
    this.scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x7ac8f4, 0.75);
    rimLight.position.set(-2.5, 1.2, -2.0);
    this.scene.add(rimLight);

    // Subtle sunlit display disc underneath inspected 3D model
    const baseDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.45, 0.03, 28),
      new THREE.MeshStandardMaterial({ color: 0xe6dcc5, roughness: 0.72 })
    );
    baseDisc.position.y = -0.26;
    this.scene.add(baseDisc);

    this.turntable = new THREE.Group();
    this.scene.add(this.turntable);

    // Interactive 360° pointer drag on turntable canvas
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this._dragging = true;
      this.autoSpin = false;
      this._lastX = e.clientX;
      this._lastY = e.clientY;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (_err) {
        // ignore
      }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!this._dragging) return;
      const dx = e.clientX - this._lastX;
      const dy = e.clientY - this._lastY;
      this._lastX = e.clientX;
      this._lastY = e.clientY;
      this.yaw += dx * 0.012;
      this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.008, -0.55, 0.65);
    });
    const endDrag = () => {
      this._dragging = false;
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
  }

  async _getModel(key) {
    if (this.loadedModels.has(key)) return this.loadedModels.get(key);
    const loader = new GLTFLoader();
    let model = null;

    if (key === 'creel') {
      try {
        const gltf = await loader.loadAsync(`${this.assetsBaseUrl}fish-creel.glb`);
        model = gltf.scene;
      } catch (_err) {
        model = buildFishCreel();
      }
      if (!this.weaveTexture) this.weaveTexture = createBambooWeaveTexture(4, 3);
      model.traverse((obj) => {
        if (obj.isMesh && (obj.name === 'CreelWovenBody' || obj.name === 'CreelLidCap')) {
          obj.material.map = this.weaveTexture;
          obj.material.color.setHex(0xffffff);
          obj.material.needsUpdate = true;
        }
      });
      model.scale.setScalar(1.18);
      model.position.set(0, -0.23, 0);
      const lid = model.getObjectByName('CreelLidPivot');
      if (lid) lid.rotation.x = -0.45;
    } else {
      const sp = getFishSpeciesById(key);
      try {
        const gltf = await loader.loadAsync(`${this.assetsBaseUrl}${sp.glbFile}`);
        model = gltf.scene;
      } catch (_err) {
        model = buildFishModel(sp);
      }
      model.scale.setScalar(1.28);
      model.position.set(0, 0.05, 0);
    }

    this.loadedModels.set(key, model);
    return model;
  }

  async selectItem(key, recordOverride = null) {
    this.selectedKey = key;
    this.autoSpin = true;
    this.yaw = key === 'creel' ? 0.45 : Math.PI * 0.42;
    this.pitch = 0.14;

    this._ensureRenderer();
    const model = await this._getModel(key);
    if (this.currentModel) {
      this.turntable.remove(this.currentModel);
    }
    this.currentModel = model;
    this.turntable.add(model);

    if (key === 'creel') {
      this.titleEl.textContent = '柳岸竹编鱼篓';
      this.metaEl.textContent =
        this.catchHistory.length > 0
          ? `当前已收录 ${this.catchHistory.length} 条渔获 · 拖拽可 360° 检视`
          : '空篓待丰收 · 拖拽可 360° 检视编织细节';
      this.flavorEl.textContent =
        '手工编织的葫芦形竹篓，配有麻绳背带、可掀盖木扣与铜鱼吊牌；钓起大鱼时会自动掀盖收入篓中。';
    } else {
      const sp = getFishSpeciesById(key);
      const catches = this.catchHistory.filter((c) => c.species.id === key);
      const maxCm = catches.reduce((m, c) => Math.max(m, c.sizeCm), 0);
      this.titleEl.textContent = `${sp.name} · ${sp.englishName}`;
      this.metaEl.textContent = recordOverride
        ? `${sp.rarityLabel} · 第 ${recordOverride.castId} 竿 · ${recordOverride.sizeCm.toFixed(1)} cm`
        : catches.length > 0
          ? `${sp.rarityLabel} · 已钓 ${catches.length} 条 · 最大 ${maxCm.toFixed(1)} cm`
          : `${sp.rarityLabel} · 尚未钓获`;
      this.flavorEl.textContent = sp.flavor;
    }

    this._renderLists();
  }

  open(catchHistory = []) {
    this.catchHistory = [...catchHistory];
    this.isOpen = true;
    this.modalEl.hidden = false;

    this._ensureRenderer();
    this._resizeStage();

    // Auto-select latest caught fish if available, else showcase the 3D woven creel!
    if (this.catchHistory.length > 0) {
      const latest = this.catchHistory[this.catchHistory.length - 1];
      this.selectItem(latest.species.id, latest);
    } else {
      this.selectItem('creel');
    }

    this._prevMs = performance.now();
    this._startLoop();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.modalEl.hidden = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.onClose?.();
  }

  _resizeStage() {
    if (!this.renderer || !this.camera) return;
    const rect = this.stageEl.getBoundingClientRect();
    const w = Math.max(220, Math.round(rect.width || 320));
    const h = Math.max(170, Math.round(rect.height || 210));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  _startLoop() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    const frame = (now) => {
      if (!this.isOpen) return;
      this.rafId = requestAnimationFrame(frame);
      const dt = Math.min(0.05, Math.max(0, (now - this._prevMs) / 1000));
      this._prevMs = now;
      this._time += dt;

      if (this.autoSpin && !this._dragging) {
        this.yaw += dt * 0.55;
      }

      if (this.turntable) {
        this.turntable.rotation.y = this.yaw;
        this.turntable.rotation.x = this.pitch;
      }

      if (this.currentModel && this.selectedKey !== 'creel') {
        this.currentModel.position.y = 0.05 + Math.sin(this._time * 2.8) * 0.03;
        const tail = this.currentModel.getObjectByName('TailPivot');
        if (tail) tail.rotation.y = Math.sin(this._time * 8.5) * 0.34;
        const lf = this.currentModel.getObjectByName('LeftFinPivot');
        const rf = this.currentModel.getObjectByName('RightFinPivot');
        if (lf && rf) {
          const f = Math.sin(this._time * 9.5) * 0.18;
          lf.rotation.z = 0.22 + f;
          rf.rotation.z = -0.22 - f;
        }
      }

      this.renderer.render(this.scene, this.camera);
    };
    this.rafId = requestAnimationFrame(frame);
  }

  _renderLists() {
    const caughtBySpecies = new Map();
    for (const rec of this.catchHistory) {
      const id = rec.species.id;
      const entry = caughtBySpecies.get(id) || { count: 0, maxCm: 0 };
      entry.count += 1;
      entry.maxCm = Math.max(entry.maxCm, rec.sizeCm);
      caughtBySpecies.set(id, entry);
    }

    this.countBadgeEl.textContent = `图鉴 ${caughtBySpecies.size}/${FISH_CATALOG.length} · 共 ${this.catchHistory.length} 条`;

    // Species & Creel selector cards
    this.speciesGridEl.innerHTML = '';

    const creelBtn = document.createElement('button');
    creelBtn.type = 'button';
    creelBtn.className = `creel-chip${this.selectedKey === 'creel' ? ' active' : ''}`;
    creelBtn.innerHTML = `<strong>竹编鱼篓</strong><span>3D 检视</span>`;
    creelBtn.addEventListener('click', () => this.selectItem('creel'));
    this.speciesGridEl.appendChild(creelBtn);

    for (const sp of FISH_CATALOG) {
      const stats = caughtBySpecies.get(sp.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      const unlocked = Boolean(stats);
      btn.className = `creel-chip${this.selectedKey === sp.id ? ' active' : ''}${unlocked ? '' : ' locked'}`;
      btn.innerHTML = unlocked
        ? `<strong>${sp.name}</strong><span>${stats.count} 条 · 最高 ${stats.maxCm.toFixed(1)}cm</span>`
        : `<strong>${sp.name}</strong><span>待钓获</span>`;
      btn.disabled = !unlocked;
      if (unlocked) {
        btn.addEventListener('click', () => this.selectItem(sp.id));
      }
      this.speciesGridEl.appendChild(btn);
    }

    // Chronological catch history list
    this.historyListEl.innerHTML = '';
    if (this.catchHistory.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'creel-empty';
      empty.textContent = '鱼篓里还没有鱼哦，回湖畔抛竿试试吧！';
      this.historyListEl.appendChild(empty);
      return;
    }

    const recent = [...this.catchHistory].reverse();
    recent.forEach((rec) => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'creel-record';
      row.innerHTML = `
        <span><strong>${rec.species.name}</strong> <em>${rec.species.rarityLabel}</em></span>
        <span>${rec.sizeCm.toFixed(1)} cm · 第 ${rec.castId} 竿</span>
      `;
      row.addEventListener('click', () => this.selectItem(rec.species.id, rec));
      this.historyListEl.appendChild(row);
    });
  }

  _bindModalEvents() {
    this.modalEl.addEventListener('click', (e) => {
      if (e.target === this.modalEl) this.close();
    });
    window.addEventListener('keydown', (e) => {
      if (this.isOpen && e.code === 'Escape') {
        e.preventDefault();
        this.close();
      }
    });
    window.addEventListener('resize', () => {
      if (this.isOpen) this._resizeStage();
    });
  }
}
