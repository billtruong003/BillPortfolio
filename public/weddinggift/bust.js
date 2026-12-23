// Người mẫu 3D để thử không cần camera: vẽ ra một "khung hình" rồi đi qua đúng pipeline như camera thật.
import * as T from 'three';
import { FOV } from './track.js';

export class Bust {
  constructor(mesh) {
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(FOV, 0.75, 1, 500);
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#7f9a94'); g.addColorStop(1, '#c9b8a2'); c.fillStyle = g; c.fillRect(0, 0, 64, 256);
    this.scene.background = new T.CanvasTexture(cv); this.scene.background.colorSpace = T.SRGBColorSpace;
    this.scene.add(new T.HemisphereLight(0xfff4e8, 0x8a6f62, 2.1)); const d = new T.DirectionalLight(0xffe2c4, 1.7); d.position.set(-30, 40, 40); this.scene.add(d);
    // da vẽ phẳng từ trước mặt: mày, mắt cười, má, môi
    const f = document.createElement('canvas'); f.width = f.height = 512; const x = f.getContext('2d'), X = v => 256 + v * 27, Y = v => 256 - v * 27;
    x.fillStyle = '#d7a07e'; x.fillRect(0, 0, 512, 512);
    for (const s of [-1, 1]) {
      const b = x.createRadialGradient(X(s * 4.4), Y(-1.8), 2, X(s * 4.4), Y(-1.8), 60); b.addColorStop(0, 'rgba(214,92,84,.45)'); b.addColorStop(1, 'rgba(214,92,84,0)'); x.fillStyle = b; x.fillRect(0, 0, 512, 512);
      x.strokeStyle = '#3b2621'; x.lineCap = 'round'; x.lineWidth = 7; x.beginPath(); x.arc(X(s * 3.1), Y(2.0), 30, Math.PI * 1.15, Math.PI * 1.85); x.stroke();
      x.lineWidth = 10; x.beginPath(); x.moveTo(X(s * 1.6), Y(4.5)); x.quadraticCurveTo(X(s * 3.4), Y(5.6), X(s * 5.2), Y(4.6)); x.stroke();
    }
    x.fillStyle = '#b85a55'; x.beginPath(); x.moveTo(X(-2.3), Y(-4.2)); x.quadraticCurveTo(X(0), Y(-3.6), X(2.3), Y(-4.2)); x.quadraticCurveTo(X(0), Y(-6.4), X(-2.3), Y(-4.2)); x.fill();
    const tex = new T.CanvasTexture(f); tex.colorSpace = T.SRGBColorSpace;
    const geo = new T.BufferGeometry(), pos = new Float32Array(mesh.v.flat()), uv = new Float32Array(mesh.v.length * 2);
    mesh.v.forEach((p, i) => { uv[i * 2] = X(p[0]) / 512; uv[i * 2 + 1] = 1 - Y(p[1]) / 512; });
    geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); geo.setIndex(mesh.f.flat()); geo.computeVertexNormals();
    const skin = new T.MeshLambertMaterial({ color: 0xd7a07e }), hair = new T.MeshLambertMaterial({ color: 0x3a2722 }), cloth = new T.MeshLambertMaterial({ color: 0x3f6d72 });
    this.head = new T.Group(); this.head.add(new T.Mesh(geo, new T.MeshLambertMaterial({ map: tex, side: T.DoubleSide })));
    const ball = (m, p, s, parent = this.head) => { const o = new T.Mesh(new T.SphereGeometry(1, 40, 28), m); o.position.set(...p); o.scale.set(...s); parent.add(o); return o; };
    ball(skin, [0, 0.5, -3.4], [7.5, 9.4, 8.2]); ball(hair, [0, 4.4, -4.6], [8.8, 8.9, 9.0]); ball(hair, [2.6, 8.2, 0.6], [5.8, 3.2, 4.6]); ball(hair, [-3.8, 8.0, 0.0], [4.6, 3.4, 4.4]);
    for (const s of [-1, 1]) ball(skin, [s * 7.7, -0.2, -3], [1.1, 2.1, 1.5]);
    this.scene.add(this.head);
    this.torso = new T.Group(); this.scene.add(this.torso);
const neck = new T.Mesh(new T.CylinderGeometry(4.7, 5.6, 13, 36, 6), skin); neck.position.set(0, -12.5, -4.2); this.torso.add(neck);
    const prof = [[5.6, -16.6], [6.6, -17.0], [8.6, -17.9], [12, -19.0], [15.2, -20.2], [17.8, -22.2], [19.4, -25.2], [19.9, -29], [19.4, -36], [18.2, -46], [17.6, -62]].map(p => new T.Vector2(p[0], p[1]));
    const body = new T.Mesh(new T.LatheGeometry(new T.SplineCurve(prof).getPoints(48), 64), cloth); body.scale.z = 0.52; body.position.z = -4.6; this.torso.add(body);
    const collar = new T.Mesh(new T.TorusGeometry(6.2, 1.0, 14, 48), cloth); collar.rotation.x = Math.PI / 2; collar.scale.y = 0.86; collar.position.set(0, -18.5, -4.4); this.torso.add(collar);
    // kính râm: che hốc mắt trống của lưới mặt chuẩn
    const lens = new T.MeshPhongMaterial({ color: 0x2a1a20, specular: 0xffc9b8, shininess: 60 }), bar = (a, b, r) => { const d = b.clone().sub(a), o = new T.Mesh(new T.CapsuleGeometry(r, d.length(), 4, 10), lens); o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); this.head.add(o); };
    for (const s of [-1, 1]) { ball(lens, [s * 3.35, 2.0, 4.9], [2.95, 2.35, 1.15]).rotation.y = s * 0.22; bar(new T.Vector3(s * 6.1, 2.6, 4.2), new T.Vector3(s * 7.7, 1.8, -2.6), 0.24); }
    bar(new T.Vector3(-1, 2.7, 6.0), new T.Vector3(1, 2.7, 6.0), 0.26);
    this.drag = 0; this.yaw = 0; this.t = 0; this.idle = 0;
  }
  // Trả về "khuôn mặt" cùng định dạng với tracker
  update(dt, aspect) {
    this.t += dt; this.idle += dt;
    const auto = this.idle > 2.5, c = this.t % 9;
    const goal = auto ? (c < 3 ? 0 : c < 5.6 ? 34 : c < 6.4 ? 0 : -34) : this.drag;
    this.yaw += (goal - this.yaw) * (1 - Math.exp(-dt * 5));
    const p = new T.Vector3(Math.sin(this.t * 0.7) * 0.6, 3 + Math.sin(this.t * 1.1) * 0.4, aspect < 1 ? -52 : -46);
    const q = new T.Quaternion().setFromEuler(new T.Euler(Math.sin(this.t * 0.9) * 0.04, this.yaw * Math.PI / 180, Math.sin(this.t * 0.6) * 0.05, 'YXZ'));
    this.head.position.copy(p); this.head.quaternion.copy(q); this.torso.position.copy(p); this.torso.rotation.y = this.yaw * 0.12 * Math.PI / 180;
    this.cam.aspect = aspect; this.cam.updateProjectionMatrix();
    const f = this.f ||= { side: 0, hold: 0, hits: { '-1': 0, 1: 0 }, s: 1 };
    f.p = p; f.q = q; f.sh = [-1, 1].map(s => ({ p: new T.Vector3(p.x + s * 15.5, p.y - 20.8, p.z - 5), v: 1 }));
    return f;
  }
  render(r, rt) { r.setRenderTarget(rt); r.clear(); r.render(this.scene, this.cam); }
}
