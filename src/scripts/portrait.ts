import {
  Float32BufferAttribute,
  AmbientLight,
  CatmullRomCurve3,
  DirectionalLight,
  Group,
  Mesh,
  MeshStandardMaterial,
  OrthographicCamera,
  Scene,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

type XYZ = [number, number, number];
export function createPortrait(canvas: HTMLCanvasElement, size: number) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(size, size, false);
  const camera = new OrthographicCamera(-2.45, 2.45, 2.45, -2.45, 0.1, 30);
  camera.position.z = 10;
  const scene = new Scene();
  function group(parent: Group | Scene, x = 0, y = 0, z = 0) {
    const g = new Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }
  const body = group(scene),
    head = group(body, 0, 0.745, 0.03),
    hand = group(body, -0.54, -1.03, 1.26);
  const material = (color: string, roughness = 0.7, metalness = 0) =>
    new MeshStandardMaterial({ color, roughness, metalness });
  const skin = material('#ffb282'),
    ear = material('#df7751'),
    hair = material('#271b1b', 0.48),
    lock = material('#352320', 0.5),
    black = material('#120e15', 0.24),
    shirt = material('#1c202b'),
    seam = material('#292d39'),
    white = material('#ffffff'),
    metal = material('#626c80', 0.32, 0.62),
    phone = material('#303748', 0.35, 0.32),
    glass = material('#111d34', 0.12, 0.42);
  const sphere = new SphereGeometry(1, 44, 32);
  function oval(parent: Group, mat: MeshStandardMaterial, pos: XYZ, scale: XYZ, angle = 0) {
    const mesh = new Mesh(sphere, mat);
    mesh.scale.set(...scale);
    mesh.position.set(...pos);
    mesh.rotation.z = angle;
    parent.add(mesh);
    return mesh;
  }
  function box(parent: Group, mat: MeshStandardMaterial, pos: XYZ, scale: XYZ, r: number) {
    const mesh = new Mesh(new RoundedBoxGeometry(...scale, 4, r), mat);
    mesh.position.set(...pos);
    parent.add(mesh);
    return mesh;
  }
  // Sculpt a strand or a sleeve along a curved centreline, tapering each ring independently.
  function curve(parent: Group, mat: MeshStandardMaterial, points: XYZ[], radii: number[]) {
    const path = new CatmullRomCurve3(points.map((p) => new Vector3(...p)));
    const steps = 32,
      sides = 16;
    const tube = new TubeGeometry(path, steps, 1, sides, false);
    const pos = tube.getAttribute('position');
    for (let i = 0; i <= steps; i++) {
      const center = path.getPointAt(i / steps),
        u = (i / steps) * (radii.length - 1),
        k = Math.min(Math.floor(u), radii.length - 2);
      const radius = radii[k] + (radii[k + 1] - radii[k]) * (u - k);
      for (let j = 0; j <= sides; j++) {
        const idx = i * (sides + 1) + j;
        const p = new Vector3()
          .fromBufferAttribute(pos, idx)
          .sub(center)
          .multiplyScalar(radius)
          .add(center);
        pos.setXYZ(idx, p.x, p.y, p.z);
      }
    }
    tube.computeVertexNormals();
    const mesh = new Mesh(tube, mat);
    parent.add(mesh);
    return mesh;
  }
  curve(
    body,
    shirt,
    [
      [0, -0.379, 0],
      [0, -0.647, 0],
      [0, -1.078, 0],
      [0, -1.492, 0],
      [0, -2.046, 0],
      [0, -2.876, 0],
    ],
    [0.44, 0.876, 1.102, 1.215, 1.252, 1.25, 1.238, 1.238, 1.24, 1.24, 1.24],
  ).scale.z = 0.57;
  oval(body, ear, [0, -0.213, 0.03], [0.39, 0.67, 0.4]);
  oval(body, seam, [0, -0.46, 0.04], [0.58, 0.18, 0.55]);
  oval(body, shirt, [0, -0.42, 0.04], [0.52, 0.15, 0.5]);
  for (const s of [-1, 1]) {
    curve(
      body,
      shirt,
      [
        [s * 0.62, -0.919, 0],
        [s * 1.055, -1.032, 0],
        [s * 1.39, -1.98, 0.11],
        [s * 1.46, -2.9, 0.27],
      ],
      [0.306, 0.448, 0.39, 0.33],
    );
    oval(head, skin, [s * 0.94, -0.09, 0.02], [0.2, 0.27, 0.15], -s * 0.13);
    oval(head, ear, [s * 1.005, -0.1, 0.145], [0.095, 0.15, 0.036], -s * 0.13);
  }

  head.scale.setScalar(0.966);
  const face = oval(head, skin.clone(), [0, -0.055, 0], [1, 1.054, 0.924]);
  face.material.vertexColors = true;
  face.geometry = sphere.clone();
  const vertices = face.geometry.getAttribute('position'),
    tones = [];
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      y = vertices.getY(i),
      z = vertices.getZ(i);
    const blush = Math.exp(-((Math.abs(x) - 0.54) ** 2 + (y + 0.275) ** 2) * 25) * Math.max(0, z);
    const shade = 1 - Math.max(0, Math.min(0.6, (y - 0.085) * 1.32)) - 0.14 * Math.max(0, -y);
    tones.push(shade, shade * (1 - blush * 0.55), shade * (1 - blush * 0.46));
  }
  face.geometry.setAttribute('color', new Float32BufferAttribute(tones, 3));
  const eyes: Group[] = [];
  for (const side of [-1, 1]) {
    const eye = group(head, side * 0.387, -0.136, 0.866);
    eyes.push(eye);
    eye.rotation.y = side * 0.32;
    oval(eye, black, [0, 0, 0], [0.094, 0.139, 0.058]);
    oval(eye, white, [-0.021, 0.051, 0.056], [0.021, 0.024, 0.009]);
    curve(
      head,
      hair,
      [
        [side * 0.21, 0.122, 0.89],
        [side * 0.365, 0.182, 0.855],
        [side * 0.522, 0.178, 0.779],
        [side * 0.605, 0.144, 0.702],
      ],
      [0.016, 0.053, 0.043, 0.005],
    );
  }
  oval(head, skin, [0, -0.343, 0.885], [0.096, 0.075, 0.075]);
  curve(
    head,
    material('#8a4033'),
    [
      [-0.151, -0.533, 0.825],
      [-0.038, -0.567, 0.813],
      [0.066, -0.56, 0.817],
      [0.164, -0.514, 0.824],
    ],
    [0.008, 0.017, 0.017, 0.002],
  );
  oval(head, hair, [0, 0.506, -0.14], [1.085, 0.955, 1]);
  for (const s of [-1, 1]) {
    oval(head, hair, [s * 0.906, 0.39, 0.04], [0.18, 0.54, 0.42], s * 0.06);
    curve(
      head,
      hair,
      [
        [s * 0.32, 1.05, 0.17],
        [s * 0.94, 0.762, 0.38],
        [s * 1.09, 0.39, 0.235],
        [s * 1.21, 0.445, 0.13],
      ],
      [0.27, 0.242, 0.112, 0.002],
    );
    curve(
      head,
      lock,
      [
        [s * 0.58, 1.02, 0.16],
        [s * 0.97, 0.741, 0.2],
        [s * 1.04, 0.332, 0.29],
        [s * 0.894, 0.009, 0.334],
      ],
      [0.23, 0.22, 0.15, 0.005],
    );
  }
  // Swept fringe and individual curls.
  const curls: XYZ[][] = [
    [
      [0.44, 1.04, 0.31],
      [-0.1, 1.28, 0.27],
      [-0.74, 1.14, 0.28],
      [-1.11, 0.86, 0.27],
      [-1.16, 1.08, 0.24],
    ],
    [
      [0.42, 0.97, 0.55],
      [-0.12, 1.14, 0.69],
      [-0.67, 0.67, 0.67],
      [-1.038, 0.62, 0.49],
      [-1.2, 0.8, 0.32],
    ],
    [
      [0.24, 1.01, 0.57],
      [-0.36, 1.0, 0.73],
      [-0.745, 0.49, 0.665],
      [-0.96, 0.29, 0.45],
      [-1.07, 0.375, 0.34],
    ],
    [
      [0.33, 0.89, 0.73],
      [-0.23, 0.774, 0.932],
      [-0.584, 0.368, 0.812],
      [-0.842, 0.23, 0.596],
      [-0.935, 0.38, 0.55],
    ],
    [
      [0.288, 0.88, 0.79],
      [0.058, 0.649, 1.01],
      [-0.12, 0.344, 0.986],
      [-0.37, 0.294, 0.922],
      [-0.407, 0.43, 0.815],
    ],
    [
      [0.165, 1.023, 0.72],
      [0.323, 0.726, 0.962],
      [0.272, 0.419, 1.014],
      [0.12, 0.156, 0.96],
      [0.237, 0.088, 0.901],
    ],
    [
      [0.14, 1.157, 0.55],
      [0.694, 1.031, 0.557],
      [0.932, 0.725, 0.46],
      [1.115, 0.672, 0.31],
      [1.24, 0.829, 0.1],
    ],
    [
      [0.158, 1.004, 0.78],
      [0.536, 0.807, 0.843],
      [0.775, 0.386, 0.688],
      [0.936, 0.278, 0.449],
      [1.059, 0.44, 0.354],
    ],
    [
      [0.398, 0.984, 0.618],
      [0.633, 0.725, 0.794],
      [0.624, 0.481, 0.8],
      [0.45, 0.363, 0.86],
      [0.405, 0.45, 0.866],
    ],
  ];
  curls.forEach((c, i) =>
    curve(head, i % 3 === 0 ? lock : hair, c, [0.205, 0.265, 0.224, 0.103, 0.003]),
  );
  curve(
    head,
    hair,
    [
      [0.328, 1, 0.4],
      [0.245, 1.38, 0.29],
      [-0.128, 1.446, 0.174],
      [-0.49, 1.28, 0.14],
      [-0.674, 1.34, 0.084],
    ],
    [0.14, 0.181, 0.113, 0.063, 0.001],
  );
  // Bent arm, cuff, wrist and fingers wrapping around the phone.
  curve(
    body,
    shirt,
    [
      [-1.34, -1.88, 0.08],
      [-1.334, -2.038, 0.544],
      [-1.127, -1.85, 0.927],
      [-0.983, -1.621, 1.07],
    ],
    [0.401, 0.41, 0.388, 0.322],
  );
  oval(body, seam, [-0.96, -1.6, 1.077], [0.343, 0.233, 0.33], -0.589);
  oval(body, skin, [-0.852, -1.475, 1.108], [0.202, 0.414, 0.207], -0.617);
  hand.rotation.z = -0.064;
  oval(hand, skin, [-0.277, -0.228, -0.11], [0.293, 0.393, 0.181], -0.39);
  oval(hand, skin, [0.268, -0.128, -0.06], [0.133, 0.263, 0.109], -0.35);
  box(hand, metal, [0, 0, 0], [0.683, 1.29, 0.134], 0.067);
  box(hand, phone, [0, 0, 0.032], [0.664, 1.267, 0.101], 0.05);
  box(hand, metal, [0.126, 0.396, 0.095], [0.354, 0.395, 0.065], 0.032);
  for (const y of [0.48, 0.314]) {
    oval(hand, black, [0.164, y, 0.139], [0.09, 0.09, 0.04]);
    oval(hand, glass, [0.164, y, 0.164], [0.066, 0.066, 0.028]);
    oval(hand, metal, [0.148, y + 0.02, 0.19], [0.018, 0.018, 0.006]);
  }
  oval(hand, white, [0.031, 0.466, 0.138], [0.037, 0.037, 0.014]);
  for (let i = 0; i < 4; i++) {
    const y = 0.003 - i * 0.148,
      x = 0.05 - i * i * 0.014;
    curve(
      hand,
      skin,
      [
        [-0.45, y - 0.159, -0.008],
        [-0.372, y - 0.047, 0.128],
        [-0.178, y, 0.147],
        [x, y + 0.054, 0.141],
      ],
      [0.105, 0.09, 0.08, 0.07],
    );
    oval(hand, skin, [x, y + 0.054, 0.141], [0.071, 0.07, 0.07]);
  }
  function light(color: string, power: number, x: number, y: number, z: number) {
    const l = new DirectionalLight(color, power);
    l.position.set(x, y, z);
    scene.add(l);
  }
  scene.add(new AmbientLight(0xffe6e1, 0.755));
  light('#fff1dc', 2.2, -4, 6, 5);
  light('#ffc8b4', 0.63, 2, -2, 4);
  light('#35beff', 5.7, 3, 2, -3);
  light('#648bff', 3.3, -4, 0.6, -3);
  function render(x = 0, y = 0) {
    body.rotation.y = -0.095 + x * 0.158;
    body.rotation.z = -x * 0.035;
    head.rotation.set(0.052 + y * 0.188, -0.029 + x * 0.266, 0.043 - x * 0.088);
    hand.rotation.y = 0.16 + x * 0.16;
    hand.rotation.z = -0.064 + x * 0.12;
    hand.position.set(-0.54 + x * 0.155, -1.03 - y * 0.116, 1.26);
    for (const eye of eyes) eye.rotation.x = -y * 0.13;
    renderer.render(scene, camera);
  }
  render();
  return render;
}
