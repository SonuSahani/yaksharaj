import * as THREE from 'three';

/**
 * ThirdPersonCamera — orbit-follow rig with Soulslike lock-on framing and a
 * simple ground/obstacle pull-in so the camera doesn't clip into terrain.
 */
export class ThirdPersonCamera {
  constructor(camera, world) {
    this.camera = camera;
    this.world = world;           // for raycast collision (optional)
    this.yaw = Math.PI;           // facing -Z initially (looking at player's front)
    this.pitch = 0.34;
    this.distance = 6.2;
    this.minPitch = -0.35;
    this.maxPitch = 1.1;
    this.height = 1.7;            // look-at height on the player
    this.target = new THREE.Vector3();
    this._pos = new THREE.Vector3();
    this._desiredLookAt = new THREE.Vector3();
    this._tmp = new THREE.Vector3();
    this._ray = new THREE.Raycaster();
  }

  /** Current camera yaw, used to make movement camera-relative. */
  getYaw() { return this.yaw; }

  update(playerPos, dt, look, lockTarget) {
    if (lockTarget) {
      // Aim yaw from player toward target; smooth pitch toward a slight down-look.
      const dir = this._tmp.copy(lockTarget).sub(playerPos);
      const desiredYaw = Math.atan2(dir.x, dir.z) + Math.PI;
      this.yaw = lerpAngle(this.yaw, desiredYaw, 1 - Math.pow(0.0001, dt));
      this.pitch += look.y * 0.5;
      this.pitch = clamp(this.pitch, this.minPitch, this.maxPitch);
    } else {
      this.yaw -= look.x;
      this.pitch += look.y;
      this.pitch = clamp(this.pitch, this.minPitch, this.maxPitch);
    }

    // Look-at point: between player head and (if locked) the target.
    this._desiredLookAt.copy(playerPos);
    this._desiredLookAt.y += this.height;
    if (lockTarget) {
      this._desiredLookAt.lerp(
        this._tmp.copy(lockTarget).setY(lockTarget.y + 1.2), 0.34
      );
    }
    this.target.lerp(this._desiredLookAt, 1 - Math.pow(0.0006, dt));

    // Spherical offset behind the player.
    const cp = Math.cos(this.pitch);
    const dist = lockTarget ? this.distance + 1.0 : this.distance;
    const offset = this._pos.set(
      Math.sin(this.yaw) * cp,
      Math.sin(this.pitch) + 0.5,
      Math.cos(this.yaw) * cp
    ).multiplyScalar(dist);

    let desired = offset.add(this.target);

    // Keep above the ground plane (water/terrain ~ y=0 region) and pull in on hits.
    desired = this._collide(this.target, desired);
    if (desired.y < 0.8) desired.y = 0.8;

    this.camera.position.lerp(desired, 1 - Math.pow(0.0009, dt));
    this.camera.lookAt(this.target);
  }

  _collide(from, to) {
    if (!this.world || !this.world.colliders || this.world.colliders.length === 0) return to;
    const dir = this._ray.ray.direction.copy(to).sub(from);
    const dist = dir.length();
    if (dist < 0.001) return to;
    dir.normalize();
    this._ray.set(from, dir);
    this._ray.far = dist;
    const hits = this._ray.intersectObjects(this.world.colliders, false);
    if (hits.length) {
      const d = Math.max(0.6, hits[0].distance - 0.4);
      return from.clone().add(dir.multiplyScalar(d));
    }
    return to;
  }
}

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerpAngle(a, b, t) {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
