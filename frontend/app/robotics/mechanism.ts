import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { stage } from "./scene";

export function mechanism(canvas: HTMLCanvasElement) {
  const root = new T.Group();
  root.position.set(104, -107, 0);
  root.rotation.x = .21;
  const shell = 0xe6edf6, steel = 0x364256, black = 0x111925, red = 0xf71932;

  function part(parent: T.Group, geometry: T.BufferGeometry, color: number, x: number, y: number, z = 0) {
    const material = new T.MeshStandardMaterial({ color, metalness: color === shell ? .16 : .38, roughness: .37 });
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  function box(parent: T.Group, color: number, x: number, y: number, z: number, w: number, h: number, d: number, r = 3) {
    return part(parent, new RoundedBoxGeometry(w, h, d, 2, r), color, x, y, z);
  }
  function disk(parent: T.Group, color: number, radius: number, depth: number, z: number) {
    const mesh = part(parent, new T.CylinderGeometry(radius, radius, depth, 48), color, 0, 0, z);
    mesh.rotation.x = Math.PI / 2;
    return mesh;
  }
  function bearing(parent: T.Group, radius: number, x = 0) {
    const hub = new T.Group();
    parent.add(hub);
    hub.position.x = x;
    hub.scale.setScalar(radius / 50);
    disk(hub, shell, 50, 91, 0);
    disk(hub, black, 44, 96, 0);
    disk(hub, steel, 39, 6, 50);
    disk(hub, black, 28, 7, 52);
    disk(hub, shell, 21, 6, 55);
    disk(hub, red, 15, 5, 57);
    for (let i = 0; i < 8; i++) {
      const bolt = disk(hub, black, 2.6, 3, 54);
      bolt.position.set(33 * Math.cos(i * Math.PI / 4), 33 * Math.sin(i * Math.PI / 4), 54);
    }
  }
  function link(length: number, width: number) {
    const group = new T.Group();
    root.add(group);
    box(group, shell, length/2, 0, 0, length, width, width * .83, 14);
    box(group, red, length * .71, 0, 0, 15, width + 1, width * .83 + 1, 6);
    for (let i = 0; i < 5; i++) {
      box(group, steel, 66 + i * 9, 0, width * .415, 4, 24, 3, 1).rotation.z = -.35;
    }
    const hose = new T.CatmullRomCurve3([
      new T.Vector3(6, 0, -10), new T.Vector3(40, width * .76, -12),
      new T.Vector3(length - 39, width * .66, -14), new T.Vector3(length, 0, -10),
    ]);
    part(group, new T.TubeGeometry(hose, 40, 6, 12), black, 0, 0);
    return group;
  }
  part(root, new T.CylinderGeometry(94, 97, 13, 64), black, 0, -78);
  part(root, new T.CylinderGeometry(61, 88, 40, 64), shell, 0, -52);
  part(root, new T.CylinderGeometry(79, 82, 5, 64), red, 0, -60);
  part(root, new T.CylinderGeometry(62, 65, 14, 64), steel, 0, -32);
  box(root, shell, 0, -7, 0, 111, 88, 90, 27);
  const upper = link(225, 76);
  const lower = link(260, 55);
  bearing(upper, 56);
  bearing(lower, 46);
  const wrist = new T.Group();
  root.add(wrist);
  bearing(wrist, 34);
  box(wrist, black, 35, 0, 0, 58, 38, 38);
  box(wrist, red, 44, 0, 0, 7, 40, 40);
  box(wrist, shell, 59, 0, 0, 22, 70, 46);
  const fingers = [-1, 1].map(side => {
    const finger = new T.Group();
    wrist.add(finger);
    box(finger, steel, 91, 0, 0, 52, 13, 22);
    box(finger, black, 111, -side * 6, 0, 14, 24, 22);
    return finger;
  });

  const viewer = stage(canvas, root, 620, 480);
  return {
    destroy: viewer.destroy,
    pose(x: number, y: number, grip: number) {
      const dx = x - 430, dy = 354 - y;
      const distance = Math.hypot(dx, dy);
      // Law of cosines on the shoulder–elbow–wrist triangle.
      const angle = Math.atan2(dy, dx) - Math.acos((225 ** 2 + distance ** 2 - 260 ** 2) / (450 * distance));
      upper.rotation.z = angle;
      lower.position.set(225 * Math.cos(angle), 225 * Math.sin(angle), 0);
      lower.rotation.z = Math.atan2(dy - lower.position.y, dx - lower.position.x);
      wrist.position.set(dx, dy, 0);
      wrist.rotation.z = -2.12 + (x - 200) * .002;
      fingers.forEach((finger, i) => { finger.position.y = (i ? 1 : -1) * (27 - 9 * grip); });
      root.rotation.y = .31 + (x - 200) * .0018;
      viewer.draw();
    },
  };
}
