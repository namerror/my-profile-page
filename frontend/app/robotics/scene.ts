import type { Axis } from "./models";
import * as T from "three";
import { STLLoader } from "three/addons/loaders/STLLoader.js";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";

export function dispose(root: T.Object3D) {
  const textures = new Set<T.Texture>();
  root.traverse(node => {
    if (node instanceof T.Mesh || node instanceof T.Line || node instanceof T.Points) {
      node.geometry.dispose();
      for (const material of [node.material].flat()) {
        for (const value of Object.values(material)) {
          if (value instanceof T.Texture) textures.add(value);
        }
        material.dispose();
      }
    }
  });
  for (const texture of textures) texture.dispose();
}

async function parseUSD(data: ArrayBuffer) {
  const { USDLoader } = await import("three/addons/loaders/USDLoader.js");
  const manager = new T.LoadingManager();
  manager.setURLModifier(url => {
    if (!url.startsWith("blob:")) throw new Error("USD textures must be packaged in the USDZ file");
    return url;
  });
  let textureFailed = false;
  manager.onError = () => { textureFailed = true; };
  let object: T.Group | undefined;
  try {
    const model = await new Promise<T.Group>((resolve, reject) => {
      object = new USDLoader(manager).parse(data, "", resolve, reject);
    });
    if (textureFailed) throw new Error("Could not load USDZ texture");
    return model;
  } catch (error) {
    if (object) dispose(object);
    throw error;
  }
}

export async function parseRobot(data: ArrayBuffer, ext: string) {
  // Check the declared triangle count before STLLoader allocates its buffers.
  if (ext === "stl") {
    const binary = data.byteLength >= 84 && 84 + new DataView(data).getUint32(80, true) * 50 === data.byteLength;
    if (!binary && !new TextDecoder().decode(data.slice(0, 10)).trimStart().startsWith("solid")) {
      throw new Error("Invalid STL header");
    }
  }
  const isUSD = ext === "usd" || ext === "usdz";
  const object = isUSD ? await parseUSD(data)
    : ext === "stl" ? new T.Mesh(new STLLoader().parse(data))
    : new OBJLoader().parse(new TextDecoder().decode(data));
  let triangles = 0;
  object.traverse(node => {
    if (!(node instanceof T.Mesh)) return;
    triangles += (node.geometry.index?.count ?? node.geometry.attributes.position?.count ?? 0) / 3;
    if (isUSD) return;
    for (const material of [node.material].flat()) material.dispose();
    node.material = new T.MeshStandardMaterial({
      color: node.geometry.attributes.color ? 0xffffff : 0x94a7bc,
      vertexColors: !!node.geometry.attributes.color, metalness: .32, roughness: .48, side: T.DoubleSide,
    });
  });
  const box = new T.Box3().setFromObject(object);
  const size = box.getSize(new T.Vector3()).length();
  if (!triangles || !size || !Number.isFinite(size)) {
    dispose(object);
    throw new Error("Empty model");
  }
  object.position.sub(box.getCenter(new T.Vector3()));
  const pivot = new T.Group();
  pivot.add(object);
  pivot.scale.setScalar(1.85 / size);
  return pivot;
}

function litScene(root: T.Object3D) {
  const scene = new T.Scene();
  const key = new T.DirectionalLight(0xfffaff, 2.35);
  key.position.set(-4, 7, 4);
  const rim = new T.DirectionalLight(0xd1e6ff, 2.5);
  rim.position.set(4, 3, -3);
  scene.add(root, key, rim, new T.HemisphereLight(0xffffff, 0x74859a, 1.65));
  return scene;
}

// Reuse one transparent WebGL surface across the whole strip, even for large galleries.
let galleryRenderer: T.WebGLRenderer | undefined;
let viewers = 0;

export function galleryView(canvas: HTMLCanvasElement, model: T.Group) {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  const renderer = galleryRenderer ??= new T.WebGLRenderer({ alpha: true, antialias: true });
  viewers++;
  // Align the selected file axis with world Z before applying turntable rotation.
  const turntable = new T.Group();
  turntable.add(model);
  const scene = litScene(turntable);
  const camera = new T.OrthographicCamera(-1.3, 1.3, 1, -1, .1, 20);
  camera.up.set(0, 0, 1);
  // 45 degrees above the XY plane, looking diagonally toward the origin.
  camera.position.set(4, -4, 4 * Math.SQRT2);
  camera.lookAt(0, 0, 0);

  const draw = () => {
    const { width, height } = canvas;
    if (!width || !height) return;
    const surface = renderer.domElement;
    if (surface.width !== width || surface.height !== height) renderer.setSize(width, height, false);
    renderer.render(scene, camera);
    context.clearRect(0, 0, width, height);
    context.drawImage(surface, 0, 0);
  };
  const resize = new ResizeObserver(() => {
    canvas.width = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2));
    canvas.height = Math.round(canvas.width / 1.3);
    draw();
  });
  resize.observe(canvas);
  return {
    setAxis(axis: Axis) {
      const up = new T.Vector3();
      up[axis.endsWith("x") ? "x" : axis.endsWith("y") ? "y" : "z"] = axis.startsWith("-") ? -1 : 1;
      model.quaternion.setFromUnitVectors(up, new T.Vector3(0, 0, 1));
      turntable.rotation.z = 0;
      draw();
    },
    turn(delta?: number) {
      turntable.rotation.z = delta === undefined ? 0 : turntable.rotation.z + delta;
      draw();
    },
    destroy() {
      resize.disconnect();
      dispose(model);
      if (--viewers === 0) {
        renderer.dispose();
        galleryRenderer = undefined;
      }
    },
  };
}

export function stage(canvas: HTMLCanvasElement, root: T.Object3D, width: number, height: number) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const camera = new T.OrthographicCamera(-width/2, width/2, height/2, -height/2, 1, 2200);
  camera.position.z = 1000;
  const scene = litScene(root);
  const draw = () => renderer.render(scene, camera);
  const resize = new ResizeObserver(() => {
    const ratio = Math.min(devicePixelRatio, 2);
    renderer.setSize(canvas.clientWidth * ratio, canvas.clientHeight * ratio, false);
    draw();
  });
  resize.observe(canvas);
  return {
    draw,
    destroy() {
      resize.disconnect();
      dispose(root);
      renderer.dispose();
    },
  };
}
