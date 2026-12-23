// Nhân vật: mỗi con là một bản clone của rig Mixamo. Tư thế viết bằng code trong hệ trục
// của nhân vật (mặt nhìn +z, đầu +y, tay trái của nó +x), cao đúng 1 đơn vị rồi mới nhân size cm.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { woolMaterials, furGeometry } from './wool.js';

const D = Math.PI / 180;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const rot = (x = 0, y = 0, z = 0) => new T.Quaternion().setFromEuler(new T.Euler(x * D, y * D, z * D, 'YXZ'));
const ID = new T.Quaternion();
export const damp = (dt, rate) => 1 - Math.exp(-dt * rate);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = t => t * t * (3 - 2 * t);

// miệng nằm phía trước mặt, đo trên model gốc (đơn vị: chiều cao = 1)
const KIND = {
  groom: { mouth: [0.0, 0.713, 0.150], size: 1.04 },
  bride: { mouth: [0.0, 0.770, 0.160], size: 1.0 },
};
const POSED = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot'];

// uv dày bao nhiêu trên một đơn vị chiều cao, để sợi lông của hai đứa to bằng nhau
const DENS = { groom: 200, bride: 262 }, SHELLS = { main: 8, crowd: 3 };

export async function loadCouple() {
  const L = new GLTFLoader(), TL = new T.TextureLoader(), lib = {};
  const tex = async url => { const t = await TL.loadAsync(url); t.flipY = false; t.anisotropy = 8; return t; };
  await Promise.all(['groom', 'bride'].map(async k => {
    const [mini, full, lite, map, lids, ao] = await Promise.all([fetch(`assets/${k}-mini.bin`).then(r => r.arrayBuffer()), L.loadAsync(`assets/${k}.glb`), L.loadAsync(`assets/${k}-lite.glb`), tex(`assets/${k}-knit.webp`), tex(`assets/${k}-lids.webp`), tex(`assets/${k}-ao.webp`)]);
    let g; lite.scene.traverse(o => { if (o.isSkinnedMesh) g = o.geometry; });
    const m = new T.BufferGeometry(); m.index = new T.BufferAttribute(new Uint16Array(mini), 1); for (const n in g.attributes) m.setAttribute(n, g.attributes[n]); m.boundingSphere = new T.Sphere(new T.Vector3(), 1e4);
    lib[k] = { full, lite, map, lids, ao, geo: { lite: g, mini: m }, fur: { main: furGeometry(g, SHELLS.main), crowd: furGeometry(g, SHELLS.crowd), mini: furGeometry(m, SHELLS.crowd) } };
  }));
  return lib;
}

// Mỗi tư thế trả về: góc xương (d), chỗ chạm vào người (pivot), tay (hands), nhìn (look), co giãn (sq).
// Lưng luôn chia cong cho 3 đốt, để thân uốn như nhồi bông chứ không gập.
const SIT_Y = 0.40;
const spine = (x, z, y = 0) => ({ Spine: rot(x * 0.4, y * 0.3, z * 0.4), Spine1: rot(x * 0.35, y * 0.35, z * 0.35), Spine2: rot(x * 0.25, y * 0.35, z * 0.25) });
const bump01 = (t, a, b) => { const p = (t - a) / (b - a); return p <= 0 || p >= 1 ? 0 : Math.sin(p * Math.PI); };
const gate = (t, a, b, r = 0.18) => ease(clamp((t - a) / r, 0, 1)) * (1 - ease(clamp((t - b + r) / r, 0, 1)));
const POSES = {
  // Ngồi: hai chân đá so le rõ nhịp, thân đung đưa ngược chân. Cứ 6 giây diễn một trò: vẫy tay, vỗ tay, đá cả hai chân.
  sit(a, t) {
    const b = a.kind === 'bride', w = t * 5.2 + a.seed, L = Math.sin(w), R2 = -L, cyc = t / 6 + a.seed, n = Math.floor(cyc) % 3, c = (cyc % 1) * 6;
    const g = gate(c, 0.6, 2.9), wave = n === 0 ? g : 0, clap = n === 1 ? g : 0, kick = n === 2 ? g : 0, cl = Math.abs(Math.sin(t * 7)), hop = Math.max(0, Math.sin(t * 7));
    const out = a.side < 0 ? -1 : 1, up = wave ? Math.sin(t * 11) : 0, amp = (b ? 20 : 30) * (1 - kick);
    return {
      d: {
        ...spine(3 + kick * -16 + clap * 3, L * 6 - out * wave * 13), Hips: rot(0, 0, -L * 2.5),
        Head: rot(-2 + clap * 5 - kick * 12, 0, L * -7 + out * wave * 14),
        LeftUpLeg: rot(-80 - L * 5 - kick * 12 * hop, 8, 0), RightUpLeg: rot(-80 - R2 * 5 - kick * 12 * hop, -8, 0),
        LeftLeg: rot(58 - L * amp - kick * hop * 44, 0, 0), RightLeg: rot(58 - R2 * amp - kick * hop * 44, 0, 0),
        LeftFoot: rot(4 - L * 16, 0, 0), RightFoot: rot(4 - R2 * 16, 0, 0),
      },
      pivot: V(0, SIT_Y, 0), look: 0.8, sq: clap * (0.5 - cl) * 0.05 - kick * (0.5 - hop) * 0.05,
      hands: [0, 1].map(i => {
        const x = i ? -1 : 1, mine = x === out;
        if (wave && mine) return V(x * (0.18 + (0.07 + 0.055 * up) * wave), 0.42 + 0.45 * wave, 0.07);
        if (clap) return V(x * (0.17 - clap * (0.05 + 0.10 * (1 - cl))), 0.44 + clap * 0.20, 0.08 + clap * 0.13);
        // tay nghỉ: chống sau rồi đặt lên gối, đổi qua lại, thở theo vai
        const br = Math.sin(t * 1.7 + a.seed), rest = 0.5 + 0.5 * Math.sin(t * 0.55 + a.seed + (i ? 0 : 2.2)), tap = Math.max(0, Math.sin(t * 5.2 + a.seed)) * (1 - rest);
        return V(x * (0.185 - 0.05 * (1 - rest) + kick * 0.05), 0.425 + br * 0.008 + (1 - rest) * (0.035 + tap * 0.022), 0.13 * (1 - rest) - 0.03 * rest + L * x * 0.012 - kick * 0.12);
      }), ik: [0.95, 0.95],
    };
  },
  // Hun má. m: -0.4 là ngả ra lấy đà, 1 là môi chạm má
  kiss(a, t, m) {
    const b = a.kind === 'bride', w = Math.min(0, m) * -2.5, k = Math.max(0, m), s = Math.sin(t * 5 + a.seed) * (1 - k) * 7;
    return {
      d: {
        ...spine(4 - w * 26 + k * 16, s * 0.5), Neck: rot(-w * 6 - k * 4, 0, 0), Head: rot(-6 - w * 14 - k * 8, 0, a.side * (5 + 8 * k)),
        LeftUpLeg: rot(4 + k * 10 - w * 22 + s, 4, 0), RightUpLeg: rot(6 + k * 12 - w * 22 - s, -4, 0),
        LeftLeg: rot(b ? 12 + k * 34 + w * 20 : 10 + w * 34, 0, 0), RightLeg: rot(b ? 16 + k * 40 + w * 20 : 14 + k * 88 + w * 34, 0, 0),
        LeftFoot: rot(20 + k * 22, 0, 0), RightFoot: rot(20 + k * 22, 0, 0),
      },
      mouth: true, back: 0.03 * (1 - k) + w * 0.13, lid: k, dangle: 1, look: 0, sq: w * 0.05 - k * 0.05,
      hands: [V(0.12 + w * 0.03, 0.645 + k * 0.02, 0.18), V(-0.12 - w * 0.03, 0.645 + k * 0.02, 0.18)], ik: [1, 1],
    };
  },
  // Ôm má: siết từng nhịp, mông lắc qua lắc lại, mặt quay ra cho thấy
  hug(a, t) {
    const s = Math.sin(t * 3.4 + a.seed), z = Math.max(0, Math.sin(t * 1.7 + a.seed)) ** 2;
    return {
      d: {
        ...spine(8 + z * 8, s * 7), Hips: rot(0, 0, -s * 8), Neck: rot(0, a.turn * 26, 0), Head: rot(-4 + z * 6, a.turn * 34, a.turn * -12 + s * 5),
        LeftUpLeg: rot(-56 - z * 8, 40 - z * 12, 0), RightUpLeg: rot(-56 - z * 8, -40 + z * 12, 0), LeftLeg: rot(56 + s * 12 + z * 14, 0, 0), RightLeg: rot(56 - s * 12 + z * 14, 0, 0),
      },
      pivot: V(0, 0.52, 0.11), hands: [V(0.185 - z * 0.03, 0.61, 0.17 + z * 0.03), V(-0.185 + z * 0.03, 0.61, 0.17 + z * 0.03)], ik: [1, 1], look: 0, lid: z > 0.15 ? 1 : 0, dangle: 0.6, sq: -z * 0.07,
    };
  },
  // Đu tay: cả người là con lắc, chân tới sau thân nửa nhịp
  hang(a, t) {
    const w = t * 3.6 + a.seed, s = Math.sin(w), l = Math.sin(w - 0.9), k = Math.sin(w * 2);
    return {
      d: {
        ...spine(-4, -l * 8), Head: rot(-14, a.turn * 14, -s * 12), LeftUpLeg: rot(-14 + k * 24, 6, l * 12), RightUpLeg: rot(-14 - k * 24, -6, l * 12),
        LeftLeg: rot(34 - k * 24, 0, l * 6), RightLeg: rot(34 + k * 24, 0, l * 6),
      },
      pivot: V(0, 0.84, 0.05), hands: [V(0.17, 0.86, 0.06), V(-0.17, 0.86, 0.06)], ik: [1, 1], look: 0.25, dangle: 1, swing: s * 17, sq: Math.abs(s) * -0.02 + 0.03,
    };
  },
  // Trèo: với tay, dừng, rướn người. Mỗi bước nửa giây, trái phải rõ ràng
  climb(a, t) {
    const p = (t * 1.05 + a.seed) % 2, side = p < 1 ? 1 : -1, f = p % 1, reach = ease(clamp(f / 0.35, 0, 1)), pull = ease(clamp((f - 0.5) / 0.3, 0, 1));
    const lu = side > 0 ? reach * (1 - pull) : 1 - reach, ru = side < 0 ? reach * (1 - pull) : 1 - reach, l = side > 0 ? reach : 0, r = side < 0 ? reach : 0;
    return {
      d: {
        ...spine(5, side * (reach - pull) * 12, side * -8 * (reach - pull)), Hips: rot(0, 0, side * (reach - pull) * -9), Head: rot(-22, a.turn * 26, side * -8 * reach * (1 - pull)),
        LeftUpLeg: rot(-26 - 52 * (r * (1 - pull)), 26, 0), RightUpLeg: rot(-26 - 52 * (l * (1 - pull)), -26, 0), LeftLeg: rot(40 + 48 * (r * (1 - pull)), 0, 0), RightLeg: rot(40 + 48 * (l * (1 - pull)), 0, 0),
      },
      pivot: V(0, 0.45 - pull * 0.02, 0.12), hands: [V(0.14, 0.62 + 0.24 * Math.min(1, lu), 0.15), V(-0.14, 0.62 + 0.24 * Math.min(1, ru), 0.15)], ik: [1, 1], look: 0, sq: (reach - pull) * 0.09 - bump01(f, 0.75, 1) * 0.05,
    };
  },
  // Trên không: vút lên thì duỗi, đỉnh thì co, sắp đáp thì xòe chân
  jump(a, t) {
    const e = clamp(a.fly ?? 0.5, 0, 1), st = gate(e, -0.2, 0.36, 0.2), tuck = bump01(e, 0.18, 0.86), land = ease(clamp((e - 0.72) / 0.28, 0, 1));
    return {
      d: {
        ...spine(-10 * st + 22 * tuck, 0), Head: rot(-16 * st + 6 * tuck - 8 * land, 0, 0),
        LeftUpLeg: rot(14 * st - 104 * tuck - 42 * land, 8 + 16 * land, 0), RightUpLeg: rot(24 * st - 88 * tuck - 42 * land, -8 - 16 * land, 0), LeftLeg: rot(12 * st + 104 * tuck + 24 * land, 0, 0), RightLeg: rot(26 * st + 92 * tuck + 24 * land, 0, 0),
      },
      pivot: V(0, SIT_Y, 0), look: 0.3, lid: tuck > 0.4 ? 1 : 0,
      hands: [1, -1].map(x => V(x * (0.14 + 0.12 * land + 0.05 * tuck), 0.62 + 0.30 * st - 0.10 * tuck + 0.22 * land, 0.04 + 0.13 * tuck)), ik: [1, 1],
    };
  },
  // Hai đứa hun nhau: ngả ra nhìn nhau, chụm lại hun, cô dâu nhón và co chân
  couple(a, t, m) {
    const g = a.kind === 'groom', w = Math.min(0, m) * -2.5, k = Math.max(0, m), s = Math.sin(t * 2.6) * (1 - k);
    return {
      d: {
        ...spine(2 - w * 12 + k * 7, s * 5 * (g ? 1 : -1)), Hips: rot(0, 0, s * 4 * (g ? -1 : 1)), Neck: rot(-3, 0, 0), Head: rot((g ? 6 : -8) - w * 8, 0, 4 + k * 10 + s * 5),
        LeftUpLeg: rot(g ? -2 : 4 + k * 5, 3, 0), RightUpLeg: rot(g ? 3 : 7 + k * 8, -3, 0), LeftLeg: rot(g ? 2 + w * 14 : k * 16, 0, 0), RightLeg: rot(g ? 4 + w * 14 : k * 40, 0, 0), LeftFoot: rot(g ? 0 : k * 26, 0, 0), RightFoot: rot(g ? 0 : k * 26, 0, 0),
      },
      mouth: true, back: 0.03 + 0.05 * (1 - k) + w * 0.07, lid: k, look: 0, sq: (g ? -0.03 : 0.04) * k - w * 0.03,
      hands: g ? [V(0.11, 0.50 + s * 0.02, 0.20), V(-0.11, 0.50 - s * 0.02, 0.20)] : [V(0.12, 0.68, 0.20), V(-0.12, 0.68, 0.20)], ik: [1, 1],
    };
  },
  // Reo hò: nhún, bật lên giơ hai tay, đáp xuống lún người
  cheer(a, t) {
    const p = (t * 1.25 + a.seed) % 1, dip = bump01(p, 0, 0.34), air = bump01(p, 0.28, 0.84), hit = bump01(p, 0.8, 1), z = Math.sin(t * 1.25 * Math.PI + a.seed);
    return {
      d: {
        ...spine(16 * dip - 10 * air + 8 * hit, z * 7), Head: rot(8 * dip - 16 * air, 0, z * -8),
        LeftUpLeg: rot(-42 * dip - 14 * air - 24 * hit, 6 + 14 * air, 0), RightUpLeg: rot(-42 * dip - 14 * air - 24 * hit, -6 - 14 * air, 0), LeftLeg: rot(78 * dip + 34 * air + 44 * hit, 0, 0), RightLeg: rot(78 * dip + 34 * air + 44 * hit, 0, 0), LeftFoot: rot(-34 * dip + 28 * air - 20 * hit, 0, 0), RightFoot: rot(-34 * dip + 28 * air - 20 * hit, 0, 0),
      },
      pivot: V(0, -0.26 * air + 0.05 * dip + 0.03 * hit, 0), look: 0.5, sq: -0.13 * dip + 0.11 * air - 0.10 * hit,
      hands: [1, -1].map(x => V(x * (0.20 + 0.05 * air), 0.44 + 0.46 * air + 0.08 * hit, 0.05 - 0.06 * dip)), ik: [1, 1], lid: air > 0.5 ? 1 : 0,
    };
  },
};

// Lò xo từng khớp [tần số Hz, tắt dần]: thân chắc, đầu và chân tới trễ rồi nảy qua một chút
const SPRING = { Hips: [3.6, 0.7], Spine: [3.6, 0.62], Spine1: [3.4, 0.58], Spine2: [3.2, 0.55], Neck: [3.0, 0.5], Head: [2.7, 0.42], UpLeg: [3.3, 0.55], Leg: [2.8, 0.42], Foot: [2.4, 0.36] };
const springOf = n => SPRING[n] || SPRING[n.replace(/^(Left|Right)/, '')] || [3.4, 0.6];

const _a = V(), _b = V(), _c = V(), _t = V(), _d = V(), _p = V(), _e = V(), _q = new T.Quaternion(), _q2 = new T.Quaternion(), _q3 = new T.Quaternion();

// Lúc nghỉ tay dang ngang, lòng bàn tay úp xuống: xoay cho ngón chỉ theo f, lòng bàn tay ngược hướng n
const palmQ = (x, f, n, rest) => { const a = V(x, 0, 0), b = V(0, 1, 0), from = new T.Matrix4().makeBasis(a, b, V().crossVectors(a, b)), to = new T.Matrix4().makeBasis(f, n, V().crossVectors(f, n)); return new T.Quaternion().setFromRotationMatrix(to.multiply(from.transpose())).multiply(rest); };

export class Actor {
  // light: đang xem trực tiếp trên máy yếu thì vẽ lưới nhẹ, lúc chụp thì trả lại lưới đầy đủ
  detail(light, shells, cast) { if (this.light !== light) { this.light = light; this.skin.geometry = this.geo[+light]; this.fur.geometry = this.furs[+light]; } this.skin.castShadow = cast; this.fur.visible = shells > 0; if (shells) this.fur.geometry.instanceCount = shells; this.mat.fur.uniforms.uShells.value = this.fur.geometry.instanceCount; }
  constructor(lib, kind, lite) {
    this.kind = kind; this.k = KIND[kind]; this.seed = Math.random() * 6.28; this.side = 1; this.turn = 1;
    this.root = new T.Group(); this.squash = new T.Group(); this.body = new T.Group();
    this.model = clone(lite ? lib[kind].lite.scene : lib[kind].full.scene);
const L = lib[kind], sh = lite ? 'crowd' : 'main'; this.mat = woolMaterials(L.map, L.lids, L.ao, DENS[kind], SHELLS[sh]); this.lid = 0; this.blinkT = 1 + Math.random() * 3;
    let skin; this.model.traverse(o => { if (o.isSkinnedMesh) skin = o; }); this.skin = skin; skin.material = this.mat.base; skin.frustumCulled = false; skin.castShadow = skin.receiveShadow = true;
    this.fur = new T.SkinnedMesh(L.fur[sh], this.mat.fur); this.fur.frustumCulled = false; this.fur.receiveShadow = true; this.fur.renderOrder = 2; this.fur.bind(skin.skeleton, skin.bindMatrix); skin.parent.add(this.fur);
    this.geo = lite ? [L.geo.lite, L.geo.mini] : [skin.geometry, L.geo.lite]; this.furs = lite ? [L.fur.crowd, L.fur.mini] : [L.fur.main, L.fur.main];
    this.body.rotation.y = -Math.PI / 2;            // file gốc nhìn về +x
    this.body.add(this.model); this.squash.add(this.body); this.root.add(this.squash);
    this.bones = {}; this.rest = {}; this.restP = {}; this.cur = {};
    this.root.updateMatrixWorld(true);
    this.model.traverse(o => { if (o.isBone) this.bones[o.name.replace(/^mixamorig:?/, '')] = o; });
    for (const n of POSED) {
      const b = this.bones[n];
      this.rest[n] = b.getWorldQuaternion(new T.Quaternion());
      this.restP[n] = b.parent.getWorldQuaternion(new T.Quaternion()).invert();
      this.cur[n] = b.quaternion.clone();
    }
    this.hips0 = this.bones.Hips.position.clone();
    this.mouthB = this.bones.Head.worldToLocal(V(...this.k.mouth));
    this.w = {}; for (const n of POSED) this.w[n] = V(); this.handV = [V(), V()];
    this.light = false; this.pose = 'sit'; this.hands = [V(0.17, 0.44, 0.08), V(-0.17, 0.44, 0.08)]; this.ik = [0, 0];
    this.pos = V(0, -60, -60); this.quat = new T.Quaternion(); this.scale = 0.001; this.goalScale = 1;
    this.vel = V(); this.lag = V(); this.lagV = V(); this.prev = null; this.look = V(); this.pivot = V(0, SIT_Y, 0);
    this.sq = 0; this.sqV = 0; this.jumpT = -1; this.t = Math.random() * 9; this.beat = 0;
    this.anchor = null; this.root.visible = false;
  }

  // anchor(out): ghi out.pos, out.quat trong hệ camera (cm)
  goTo(anchor, pose, { jump = true, size = 18, side = 1, turn = 1, delay = 0 } = {}) {
    Object.assign(this, { anchor, side, turn, size, next: pose }); if (pose !== 'kiss' && pose !== 'hug') this.touch = null;
    if (jump) { this.jumpT = -delay; this.jumping = true; this.from = this.pos.clone(); this.fromQ = this.quat.clone(); this.fresh = !this.root.visible; }
    else { this.pose = pose; this.jumping = false; }
  }
  leave(delay = 0) { if (this.gone) return; this.gone = true; this.outT = -delay; }

  solve(up, mid, end, target, pole, w) {
    if (w < 0.01) return;
    const A = this.bones[up], B = this.bones[mid], C = this.bones[end];
    A.getWorldPosition(_a); B.getWorldPosition(_b); C.getWorldPosition(_c);
    const la = _a.distanceTo(_b), lb = _b.distanceTo(_c);
    _d.subVectors(target, _a); let d = Math.max(_d.length(), la * 0.35); const full = (la + lb) * 0.995, soft = full * 0.88; if (d > soft) d = soft + (full - soft) * (1 - Math.exp(-(d - soft) / (full - soft))); _d.normalize();      // gần duỗi hết tay thì chậm lại, khuỷu không giật
    const mem = (this.elbow ||= {})[up] ||= pole.clone().normalize(); _p.copy(pole).normalize().lerp(mem, 0.72); _p.addScaledVector(_d, -_p.dot(_d)); if (_p.lengthSq() < 1e-4) _p.copy(mem).addScaledVector(_d, -mem.dot(_d)); mem.copy(_p.normalize());      // khuỷu nhớ hướng cũ, khỏi lật
    const cos = clamp((la * la + d * d - lb * lb) / (2 * la * d), -1, 1), sin = Math.sqrt(1 - cos * cos);
    _e.copy(_a).addScaledVector(_d, cos * la).addScaledVector(_p, sin * la);
    const turnBone = (bone, from, to) => {
      _q.setFromUnitVectors(from.normalize(), to.normalize()); _q3.identity().slerp(_q, w);
      bone.getWorldQuaternion(_q2); _q3.multiply(_q2);
      bone.parent.getWorldQuaternion(_q2); bone.quaternion.copy(_q2.invert().multiply(_q3)); bone.updateMatrixWorld(true);
    };
    turnBone(A, _b.clone().sub(_a), _e.clone().sub(_a));
    B.getWorldPosition(_b); C.getWorldPosition(_c);
    _t.copy(_a).addScaledVector(_d, d);
    turnBone(B, _c.clone().sub(_b), _t.clone().sub(_b));
  }

  update(dt, faceWorld) {
    if (!this.anchor) return;
    this.t += dt;
    // --- nhảy vào / nhảy ra
    let arc = 0, ready = 0;
    if (this.jumping) {              // lún người lấy đà -> bay -> đáp
      this.jumpT += dt / 0.62;
      if (this.jumpT < 0) { if (this.fresh) return; } else {
        this.root.visible = true; const a0 = this.fresh ? 0 : 0.30; this.fly = clamp((this.jumpT - a0) / (1 - a0), 0, 1); ready = this.jumpT < a0 ? Math.sin(this.jumpT / a0 * Math.PI * 0.5) : 0;
        if (!ready || this.fly > 0) this.pose = 'jump';
        if (this.jumpT >= 1) { this.jumping = false; this.pose = this.next; this.sqV = -7; this.landed?.(); }
      }
    }
    if (this.gone) {
      this.outT += dt / 0.4;
      if (this.outT > 0) this.pose = 'jump';
      if (this.outT >= 1) { this.root.visible = false; this.dead = true; return; }
    }
    // --- tư thế
    this.beat = this.beatFn ? this.beatFn(this.t) : 0;
    const P = POSES[this.pose](this, this.t, this.beat), k = damp(dt, this.pose === 'jump' ? 16 : 11);
    // đầu nhìn về phía mặt người
    if (P.look && faceWorld) {
      _t.copy(faceWorld).sub(this.pos).applyQuaternion(_q.copy(this.quat).invert()); _t.y -= this.size * 0.7;
      this.look.x += (clamp(Math.atan2(_t.x, Math.max(2, _t.z + 8)) / D, -46, 46) * P.look - this.look.x) * k;
      this.look.y += (clamp(-Math.atan2(_t.y, _t.length() + 1) / D, -22, 22) * P.look - this.look.y) * k;
    } else this.look.multiplyScalar(1 - k);
    const sub = Math.max(1, Math.ceil(dt / 0.017)), hh = dt / sub;
    for (const n of POSED) {
      let d = P.d[n] || ID;
      if (n === 'Neck') d = _q2.copy(rot(this.look.y * 0.4, this.look.x * 0.4, 0)).multiply(d);
      if (n === 'Head') d = _q2.copy(rot(this.look.y * 0.6 - this.lag.z * 0.5, this.look.x * 0.6, this.lag.x * 0.7)).multiply(d);
      if (n === 'Spine1') d = _q2.copy(rot(this.lag.z * 1.1 + ready * 12, 0, this.lag.x * 1.1)).multiply(d);   // văng theo quán tính
      if (n.endsWith('UpLeg')) { const g = P.dangle ?? 0.35; d = _q2.copy(rot(-this.lag.z * 0.9 * g, 0, -this.lag.x * 0.9 * g)).multiply(d); }   // chân và váy lết theo sau
      _q.copy(this.restP[n]).multiply(d).multiply(this.rest[n]);
      const cur = this.cur[n], w = this.w[n], [f, z] = springOf(n), k1 = (6.2832 * f) ** 2, c1 = 2 * z * 6.2832 * f;
      for (let i = 0; i < sub; i++) {
        if (cur.dot(_q) < 0) _q.set(-_q.x, -_q.y, -_q.z, -_q.w);
        _q2.copy(_q).multiply(_q3.copy(cur).invert()); const sn = Math.hypot(_q2.x, _q2.y, _q2.z), an = 2 * Math.atan2(sn, _q2.w), m = sn > 1e-6 ? an / sn : 2;
        w.x += (_q2.x * m * k1 - w.x * c1) * hh; w.y += (_q2.y * m * k1 - w.y * c1) * hh; w.z += (_q2.z * m * k1 - w.z * c1) * hh;
        const wl = w.length(); if (wl > 1e-5) { const ha = Math.min(wl, 40) * hh * 0.5, s = Math.sin(ha) / wl; cur.premultiply(_q3.set(w.x * s, w.y * s, w.z * s, Math.cos(ha))).normalize(); }
      }
      this.bones[n].quaternion.copy(cur);
    }
    this.bones.Hips.position.copy(this.hips0);
    // chớp mắt, và nhắm mắt khi hun
    this.blinkT -= dt; if (this.blinkT < -0.14) this.blinkT = 1.6 + Math.random() * 3.4;
    this.lid += (Math.max(P.lid || 0, this.blinkT < 0 ? 1 : 0) - this.lid) * damp(dt, 30); this.mat.lid.value = this.lid; this.mat.bump.value = 0.0062 * this.scale; this.mat.droop.value.set(-this.lag.x * 0.05, -0.45, -this.lag.z * 0.05).applyAxisAngle(_a.set(0, 1, 0), Math.PI / 2);
    // --- IK tính lúc root còn ở gốc, cao 1 đơn vị
    this.root.position.set(0, 0, 0); this.root.quaternion.identity(); this.root.scale.setScalar(1); this.squash.scale.setScalar(1);
    this.root.updateMatrixWorld(true);
    [['Left', 1], ['Right', -1]].forEach(([s, x], i) => {
      if (P.hands) { const h = this.hands[i], v = this.handV[i], g = P.hands[i]; for (let q = 0; q < sub; q++) { v.x += ((g.x - h.x) * 480 - v.x * 24) * hh; v.y += ((g.y - h.y) * 480 - v.y * 24) * hh; v.z += ((g.z - h.z) * 480 - v.z * 24) * hh; h.addScaledVector(v, hh); } }
      this.ik[i] += ((P.ik ? P.ik[i] : 0) - this.ik[i]) * k;
      // bàn tay áp vào mặt thật: bắn tia từ sau tay ra trước, chạm da ở đâu thì tay đặt ở đó
      const on = this.touch && !this.jumping && (this.pose === 'kiss' || this.pose === 'hug') && this.scale > 1, g = (this.grip ||= [{ w: 0, p: V(), n: V(0, 0, -1) }, { w: 0, p: V(), n: V(0, 0, -1) }])[i];
      if (on) {
        const from = this.hands[i].clone().setZ(-0.1).sub(this.pivot).multiplyScalar(this.scale).applyQuaternion(this.quat).add(this.pos), dir = V(0, 0, 1).applyQuaternion(this.quat), p = V(), n = V(), inv = _q.copy(this.quat).invert();
        const ok = this.touch(from, dir, p, n); if (n.dot(dir) > -0.15) n.addScaledVector(dir, -0.15 - n.dot(dir)).normalize(); p.addScaledVector(n, 0.042 * this.scale).sub(this.pos).applyQuaternion(inv).divideScalar(this.scale).add(this.pivot); n.applyQuaternion(inv);
        const far = p.distanceTo(this.hands[i]) > 0.24 || !ok; g.p.lerp(p, g.w ? damp(dt, 24) : 1); g.n.lerp(n, g.w ? damp(dt, 18) : 1).normalize(); g.w += ((far ? 0.35 : 1) - g.w) * damp(dt, 9);
      } else g.w *= 1 - damp(dt, 12);
      if (g.w < 0.01) g.w = 0;
      this.solve(s + 'Arm', s + 'ForeArm', s + 'Hand', g.w ? _c.copy(this.hands[i]).lerp(g.p, g.w).clone() : this.hands[i], _t.set(x * 0.9, -0.35, -0.5).clone(), this.ik[i]);
      // lòng bàn tay quay vào má, ngón hướng lên
      const H = this.bones[s + 'Hand'], up = V(-x * 0.35, 1, 0).addScaledVector(g.n, -V(-x * 0.35, 1, 0).dot(g.n)).normalize(); this.palm ||= [new T.Quaternion(), new T.Quaternion()]; this.palm[i].slerp(g.w ? palmQ(x, up, g.n, this.rest[s + 'Hand']) : H.getWorldQuaternion(new T.Quaternion()), g.w ? damp(dt, 14) : 1);
      if (g.w) { const q = H.getWorldQuaternion(new T.Quaternion()).slerp(this.palm[i], g.w * 0.85); H.quaternion.copy(H.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(q)); H.updateMatrixWorld(true); }
    });
    // --- điểm chạm
    if (P.mouth) { this.bones.Head.localToWorld(_c.copy(this.mouthB)); _c.z += P.back || 0; } else _c.copy(P.pivot);
    if (!ready) this.pivot.lerp(_c, damp(dt, this.jumping ? 26 : 20));
    // --- đặt lên người
    const out = this.out ||= { pos: V(), quat: new T.Quaternion() };
    this.anchor(out);
    _q.copy(out.quat); if (P.swing) _q.multiply(rot(0, 0, P.swing));
    this.quat.slerp(_q, this.prev && !this.jumping ? damp(dt, 22) : 1);
    if (this.jumping && this.jumpT >= 0) {
      const e = ease(this.fly);
      const from = this.fresh ? _a.copy(out.pos).add(V(out.pos.x > 0 ? 22 : -22, -26, 4)) : this.from;
      this.pos.lerpVectors(from, out.pos, e); arc = Math.sin(e * Math.PI) * 11; this.pos.y += arc;
      if (!this.fresh) this.quat.slerpQuaternions(this.fromQ, _q, e);
      if (this.next === 'sit' && !this.fresh) this.quat.multiply(rot(360 * ease(clamp((this.fly - 0.12) / 0.74, 0, 1)), 0, 0));      // về vai thì lộn một vòng
    } else if (!this.jumping) this.pos.copy(out.pos);
    if (this.gone && this.outT > 0) { const e = this.outT; this.pos.y += Math.sin(e * 2.4) * 10 - e * e * 26; this.pos.x += (out.pos.x > 0 ? 1 : -1) * e * 14; }
    // lò xo: người chạy trước, chibi văng theo sau
    if (this.prev && !this.jumping && dt > 0) {
      const vx = clamp((this.pos.x - this.prev.x) / dt, -160, 160), vz = clamp((this.pos.z - this.prev.z) / dt, -160, 160);
      const h = Math.min(dt, 0.04);
      this.lagV.x += ((vx * 0.22 - this.lag.x) * 90 - this.lagV.x * 9) * h; this.lagV.z += ((-vz * 0.12 - this.lag.z) * 90 - this.lagV.z * 9) * h;
      this.lag.x = clamp(this.lag.x + this.lagV.x * h, -26, 26); this.lag.z = clamp(this.lag.z + this.lagV.z * h, -18, 18);
    }
    (this.prev ||= V()).copy(this.pos);
    // nảy khi đáp
    const h = Math.min(dt, 0.04); this.sqV += (-this.sq * 260 - this.sqV * 15) * h; this.sq = clamp(this.sq + this.sqV * h, -0.3, 0.3);
    const grow = this.gone && this.outT > 0 ? Math.max(0.001, 1 - this.outT) : 1;
    this.scale += (this.size * this.k.size * this.goalScale * grow - this.scale) * (this.fresh && this.jumpT < 0.05 ? 0.4 : damp(dt, 12));
    const sy = 1 + this.sq + (P.sq || 0) - ready * 0.2 + (arc ? 0.13 * Math.sin(this.fly * Math.PI) : 0);
    this.squash.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
    this.root.scale.setScalar(this.scale); this.root.quaternion.copy(this.quat);
    this.root.position.copy(this.pivot).multiplyScalar(-this.scale).applyQuaternion(this.quat).add(this.pos);
  }
}
