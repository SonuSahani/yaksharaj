import * as THREE from 'three';

/**
 * Environment — procedurally builds "The Drowned Temple Kingdom": a half-submerged
 * stone plaza ringed by a sacred reservoir, broken pillars, a colossal forgotten
 * deity statue, flickering oil-torches and drifting spirit motes.
 * Returns colliders (for camera) and exposes update(dt) for ambient animation.
 */
export class Environment {
  constructor(scene) {
    this.scene = scene;
    this.colliders = [];
    this.torches = [];
    this._t = 0;
    this._build();
  }

  _build() {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6f6657, roughness: 0.95 });
    const darkStone = new THREE.MeshStandardMaterial({ color: 0x4a4338, roughness: 1.0 });
    const carvedMat = new THREE.MeshStandardMaterial({ color: 0x7a6f5a, roughness: 0.85 });

    // --- Ground / plaza (octagonal stone island) ---
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(34, 36, 1.2, 8), stoneMat);
    plaza.position.y = -0.6; plaza.receiveShadow = true; this.scene.add(plaza);

    // weathered stone tiling via a subtly displaced grid
    const tileGeo = new THREE.PlaneGeometry(64, 64, 32, 32);
    const pos = tileGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const z = (Math.sin(pos.getX(i) * 0.6) + Math.cos(pos.getY(i) * 0.5)) * 0.05;
      pos.setZ(i, z + (Math.random() - 0.5) * 0.04);
    }
    tileGeo.computeVertexNormals();
    const floor = new THREE.Mesh(tileGeo, darkStone);
    floor.rotation.x = -Math.PI / 2; floor.position.y = 0.01; floor.receiveShadow = true;
    this.scene.add(floor);

    // --- Sacred reservoir (water ring) ---
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x1d3b3a, roughness: 0.2, metalness: 0.3, transparent: true, opacity: 0.82,
    });
    const water = new THREE.Mesh(new THREE.RingGeometry(34, 120, 48), waterMat);
    water.rotation.x = -Math.PI / 2; water.position.y = -0.35; this.scene.add(water);
    this._water = water;
    // a filled disc under the island edge to imply depth
    const deep = new THREE.Mesh(new THREE.CircleGeometry(120, 48),
      new THREE.MeshStandardMaterial({ color: 0x0a1a1a, roughness: 0.4 }));
    deep.rotation.x = -Math.PI / 2; deep.position.y = -1.5; this.scene.add(deep);

    // --- Broken pillars around the ring ---
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const r = 26 + Math.random() * 4;
      const h = 3 + Math.random() * 5;
      const broken = Math.random() < 0.5;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, broken ? h * 0.6 : h, 10), carvedMat);
      col.position.set(Math.cos(a) * r, (broken ? h * 0.6 : h) / 2 - 0.2, Math.sin(a) * r);
      col.rotation.z = broken ? (Math.random() - 0.5) * 0.18 : 0;
      col.castShadow = true; col.receiveShadow = true;
      this.scene.add(col); this.colliders.push(col);
      // capital block
      if (!broken) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 1.6), stoneMat);
        cap.position.set(col.position.x, h + 0.05, col.position.z); cap.castShadow = true;
        this.scene.add(cap);
      }
    }

    // --- Colossal forgotten deity statue ---
    this._buildStatue(new THREE.Vector3(0, 0, -22));

    // --- Half-submerged shrine cubes scattered in the water ---
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2, r = 42 + Math.random() * 40;
      const b = new THREE.Mesh(new THREE.BoxGeometry(3 + Math.random() * 3, 2 + Math.random() * 3, 3 + Math.random() * 3), darkStone);
      b.position.set(Math.cos(a) * r, -0.8 - Math.random(), Math.sin(a) * r);
      b.rotation.y = Math.random() * Math.PI; b.castShadow = true; this.scene.add(b);
    }

    // --- Torches (flickering point lights on the plaza) ---
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      this._torch(Math.cos(a) * 14, Math.sin(a) * 14);
    }

    // --- Spirit motes (drifting particles) ---
    this._buildMotes();

    // mist ground decals (dark radial gradient discs)
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(new THREE.CircleGeometry(6 + Math.random() * 6, 24),
        new THREE.MeshBasicMaterial({ color: 0x0c0a08, transparent: true, opacity: 0.25 }));
      m.rotation.x = -Math.PI / 2; m.position.set((Math.random() - 0.5) * 40, 0.03, (Math.random() - 0.5) * 40);
      this.scene.add(m);
    }
  }

  _buildStatue(pos) {
    const mat = new THREE.MeshStandardMaterial({ color: 0x5f5648, roughness: 0.95 });
    const gold = new THREE.MeshStandardMaterial({ color: 0x8a6a32, roughness: 0.6, metalness: 0.4 });
    const g = new THREE.Group(); g.position.copy(pos);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(5, 6, 2, 12), mat);
    base.position.y = 1; base.castShadow = true; g.add(base);
    // seated lower body (lotus-like platform)
    const lotus = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 5, 1.4, 16), mat);
    lotus.position.y = 2.4; g.add(lotus);
    // torso
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(2.2, 3.2, 8, 14), mat);
    torso.position.y = 6.2; torso.castShadow = true; g.add(torso);
    // head
    const head = new THREE.Mesh(new THREE.SphereGeometry(1.5, 18, 18), mat);
    head.position.y = 9.6; g.add(head);
    // crown
    const crown = new THREE.Mesh(new THREE.ConeGeometry(1.7, 2.2, 12), gold);
    crown.position.y = 11.4; g.add(crown);
    // multiple arms (radiating)
    for (let i = 0; i < 6; i++) {
      const s = i < 3 ? -1 : 1;
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 4.5, 6, 10), mat);
      const k = (i % 3);
      arm.position.set(2.4 * s, 6.5 - k * 1.6, -0.4 * k);
      arm.rotation.z = (0.5 + k * 0.5) * s;
      g.add(arm);
    }
    // glowing relic eyes on the statue
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xffcaa0, emissive: 0xff8030, emissiveIntensity: 1.6 }));
      eye.position.set(0.5 * s, 9.8, 1.4); g.add(eye);
    }
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    this.scene.add(g);
    this.colliders.push(base, torso);
    this.statue = g;
  }

  _torch(x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.4, 6),
      new THREE.MeshStandardMaterial({ color: 0x2a2018 }));
    pole.position.y = 1.2; g.add(pole);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.18, 0.3, 8),
      new THREE.MeshStandardMaterial({ color: 0x1a1410 }));
    bowl.position.y = 2.5; g.add(bowl);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffb24a }));
    flame.position.y = 2.7; g.add(flame);
    const light = new THREE.PointLight(0xff8a3a, 1.6, 14, 2);
    light.position.y = 2.7; g.add(light);
    this.scene.add(g);
    this.torches.push({ light, flame, base: 1.6 });
  }

  _buildMotes() {
    const N = 280;
    const geo = new THREE.BufferGeometry();
    const arr = new Float32Array(N * 3);
    this._moteSeed = [];
    for (let i = 0; i < N; i++) {
      const r = Math.random() * 38, a = Math.random() * Math.PI * 2;
      arr[i * 3] = Math.cos(a) * r;
      arr[i * 3 + 1] = Math.random() * 8 + 0.5;
      arr[i * 3 + 2] = Math.sin(a) * r;
      this._moteSeed.push(Math.random() * Math.PI * 2);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const mat = new THREE.PointsMaterial({ color: 0xd8c08a, size: 0.08, transparent: true, opacity: 0.55, depthWrite: false });
    this._motes = new THREE.Points(geo, mat);
    this.scene.add(this._motes);
  }

  update(dt) {
    this._t += dt;
    // torch flicker
    for (const tr of this.torches) {
      tr.light.intensity = tr.base + Math.sin(this._t * 12 + tr.light.position.x) * 0.4 + Math.random() * 0.2;
      tr.flame.scale.setScalar(0.9 + Math.random() * 0.3);
    }
    // water shimmer (gentle vertical bob + opacity breathe)
    if (this._water) {
      this._water.position.y = -0.35 + Math.sin(this._t * 0.8) * 0.04;
      this._water.material.opacity = 0.78 + Math.sin(this._t * 1.3) * 0.06;
    }
    // motes drift upward and wrap
    if (this._motes) {
      const p = this._motes.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        let y = p.getY(i) + dt * 0.25;
        const x = p.getX(i) + Math.sin(this._t * 0.5 + this._moteSeed[i]) * dt * 0.3;
        if (y > 9) y = 0.4;
        p.setY(i, y); p.setX(i, x);
      }
      p.needsUpdate = true;
    }
  }
}
