import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { computePartsBounds } from './geometryUtils.js';

export class StudioViewport {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0d1017');

    // Z-up so 3D printer bed is XY plane at Z=0
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.5, 2000);
    this.camera.up.set(0, 0, 1);
    this.camera.position.set(0, -120, 95);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.minDistance = 15;
    this.controls.maxDistance = 600;
    this.controls.target.set(0, 0, 4);

    this._setupLightsAndBed();
    this.modelGroup = new THREE.Group();
    this.scene.add(this.modelGroup);
    this.wireframe = false;
    this.currentParts = [];

    this._resizeObserver = new ResizeObserver(() => this.resize());
    this._resizeObserver.observe(this.container);
    this.resize();
    this._animate();
  }

  _setupLightsAndBed() {
    const hemi = new THREE.HemisphereLight(0xf0f6ff, 0x1e2536, 0.85);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffffff, 1.35);
    key.position.set(90, -110, 160);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 20;
    key.shadow.camera.far = 450;
    const d = 140;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0x93c5fd, 0.55);
    fill.position.set(-110, 90, 80);
    this.scene.add(fill);

    // Build plate surface (256x256 mm)
    const bedGeo = new THREE.PlaneGeometry(256, 256);
    const bedMat = new THREE.MeshStandardMaterial({
      color: 0x131823,
      roughness: 0.88,
      metalness: 0.08,
    });
    const bed = new THREE.Mesh(bedGeo, bedMat);
    bed.position.z = -0.04;
    bed.receiveShadow = true;
    this.scene.add(bed);

    // Grid on XY plane (rotateX 90 deg from default XZ)
    const grid = new THREE.GridHelper(256, 32, 0x3b82f6, 0x22293a);
    grid.rotation.x = Math.PI / 2;
    grid.position.z = -0.01;
    this.scene.add(grid);
  }

  resize() {
    const w = this.container.clientWidth || 800;
    const h = this.container.clientHeight || 600;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  setParts(parts, shouldAutoFrame = false) {
    // Dispose old meshes
    while (this.modelGroup.children.length > 0) {
      const m = this.modelGroup.children.pop();
      if (m.geometry) m.geometry.dispose();
      if (m.material) m.material.dispose();
    }

    this.currentParts = (parts || []).filter((p) => p && p.geometry);

    for (const part of this.currentParts) {
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(part.color || '#3b82f6'),
        roughness: 0.42,
        metalness: 0.05,
        wireframe: this.wireframe,
      });
      const mesh = new THREE.Mesh(part.geometry, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.modelGroup.add(mesh);
    }

    const bounds = computePartsBounds(this.currentParts);
    if (shouldAutoFrame) this.frameBounds(bounds);
    return bounds;
  }

  setWireframe(enabled) {
    this.wireframe = Boolean(enabled);
    for (const m of this.modelGroup.children) {
      if (m.material) m.material.wireframe = this.wireframe;
    }
  }

  frameBounds(bounds) {
    if (!bounds || bounds.isEmpty()) {
      this.controls.target.set(0, 0, 4);
      this.camera.position.set(0, -110, 85);
      return;
    }
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    bounds.getCenter(center);
    bounds.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 25);
    const dist = maxDim * 1.65;
    this.controls.target.copy(center);
    this.camera.position.set(center.x + dist * 0.45, center.y - dist * 0.95, center.z + dist * 0.72);
    this.controls.update();
  }

  resetCamera() {
    this.frameBounds(computePartsBounds(this.currentParts));
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}
