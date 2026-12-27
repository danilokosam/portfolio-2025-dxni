// Slow folds of light behind the whole page, like sun reaching deep water. There are no objects
// to follow, the reading column stays dimmer than the edges and each section has its own tint.
const canvas = document.querySelector<HTMLCanvasElement>('.ambient')!;
const gl = canvas.getContext('webgl', {
  alpha: false,
  antialias: false,
  depth: false,
  powerPreference: 'low-power',
});
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const links = Array.from(document.querySelectorAll('#nav a'));

type RGB = [number, number, number];
// Two tints per section: home, projects, about, contact.
const tints: [RGB, RGB][] = [
  [
    [0.1, 0.36, 0.95],
    [0.1, 0.72, 0.95],
  ],
  [
    [0.04, 0.42, 0.78],
    [0.08, 0.8, 0.78],
  ],
  [
    [0.3, 0.27, 0.95],
    [0.5, 0.42, 1.0],
  ],
  [
    [0.08, 0.38, 0.9],
    [0.3, 0.55, 1.0],
  ],
];
const SPEED = 0.05; // radians per second, so one fold takes a minute or two to pass
const STEP = 1000 / 30; // the motion is too slow to need more frames

const vertex = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const fragment = `
precision highp float;
uniform vec2 size;
uniform float time, drift, light;
uniform vec3 tintA, tintB;
void main() {
  vec2 uv = gl_FragCoord.xy / size;
  float aspect = size.x / size.y;
  vec2 p = (uv - .5) * vec2(max(aspect, .75), 1.) * 2.1;
  p.y -= drift;
  for (float i = 1.; i < 5.; i++) {
    p.x += .62 / i * sin(i * 1.25 * p.y + time + i * 1.7);
    p.y += .55 / i * cos(i * 1.15 * p.x - time * .8 + i * 2.3);
  }
  float broad = .5 + .5 * sin(p.x * 1.3 + p.y * .7);
  float fold = pow(.5 + .5 * sin(p.x * 1.9 - p.y * 1.6 + 1.), 3.);
  // Keep the light away from the text on wide screens, and lower it on narrow ones.
  float edge = smoothstep(.12, .5, abs(uv.x - .5));
  float level = mix(.62, mix(.5, 1., edge), smoothstep(.8, 1.4, aspect));
  vec3 glow = tintA * broad * .2 + tintB * fold * .17;
  vec3 dark = vec3(.024, .043, .09) + glow * level;
  vec3 pale = vec3(.957, .977, 1.) - (1. - mix(tintA, tintB, fold)) * (broad * .1 + fold * .1) * level;
  // One level of fixed noise hides the banding of dark gradients.
  float grain = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) - .5;
  gl_FragColor = vec4(mix(dark, pale, light) + grain / 255., 1.);
}`;

function build(gl: WebGLRenderingContext) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  return (name: string) => gl.getUniformLocation(program, name);
}

function start(gl: WebGLRenderingContext, uniform: NonNullable<ReturnType<typeof build>>) {
  const at = {
    size: uniform('size'),
    time: uniform('time'),
    drift: uniform('drift'),
    light: uniform('light'),
    tintA: uniform('tintA'),
    tintB: uniform('tintB'),
  };
  const section = () =>
    Math.max(
      0,
      links.findIndex((link) => link.hasAttribute('aria-current')),
    );
  const isLight = () => Number(root.dataset.theme === 'light');
  const tint = tints[section()].flat();
  let time = 8,
    drift = scrollY * 0.00012,
    light = isLight(),
    last = 0,
    frame = 0;

  function draw() {
    gl.uniform2f(at.size, canvas.width, canvas.height);
    gl.uniform1f(at.time, time);
    gl.uniform1f(at.drift, drift);
    gl.uniform1f(at.light, light);
    gl.uniform3f(at.tintA, tint[0], tint[1], tint[2]);
    gl.uniform3f(at.tintB, tint[3], tint[4], tint[5]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function resize() {
    // Soft light survives upscaling, so a fraction of the pixels is enough.
    canvas.width = Math.max(1, Math.round(canvas.clientWidth / 3));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight / 3));
    gl.viewport(0, 0, canvas.width, canvas.height);
    draw();
  }
  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    if (now - last < STEP - 3) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    time += dt * SPEED;
    const follow = 1 - Math.exp(-dt * 1.1);
    drift += (scrollY * 0.00012 - drift) * follow;
    tints[section()].flat().forEach((value, i) => (tint[i] += (value - tint[i]) * follow));
    draw();
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (document.hidden || reduced.matches || gl.isContextLost()) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  resize();
  new ResizeObserver(resize).observe(canvas);
  new MutationObserver(() => {
    light = isLight();
    draw();
  }).observe(root, { attributeFilter: ['data-theme'] });
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  // The page background underneath already has a static glow.
  canvas.addEventListener('webglcontextlost', () => {
    cancelAnimationFrame(frame);
    canvas.hidden = true;
  });
  canvas.hidden = false;
  sync();
}

if (gl) {
  canvas.hidden = false;
  const uniform = build(gl);
  if (uniform) start(gl, uniform);
  else canvas.hidden = true;
}
