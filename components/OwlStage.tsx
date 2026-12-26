"use client";
// The CREWSPACE study owl. Built from primitives with three.js (no model files).
// It follows the pointer, reads along while you type, covers its eyes for passwords and codes,
// peeks when the password is shown, shakes its head on an error and hops when a form is sent.
// The desk lamp beside it is off while you sign in, switches on once you are in, and can be tapped.
import { useEffect, useRef, useState } from "react";

type Mode = "idle" | "watching" | "covering" | "peeking";

const isField = (el: Element | null): el is HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement =>
  !!el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && !/^(checkbox|radio|hidden|submit|button)$/.test((el as HTMLInputElement).type);
const inSecret = (el: Element | null) => !!el?.closest("[data-secret]");
const isSecretField = (el: Element | null) => !!el && el.matches('input[type=password],input[autocomplete="one-time-code"]');

/** Simple drawn owl, used only when the browser cannot start WebGL. */
function FlatOwl() {
  return (
    <svg className="owl-flat" viewBox="0 0 250 210" aria-hidden>
      <path className="flat-glow" d="M198 96 120 196h120z" fill="#ffc98a" />
      <path d="M212 196h32M228 196l8-56-24-48" fill="none" stroke="#8d8781" strokeWidth="6" strokeLinecap="round" />
      <circle className="flat-bulb" cx="200" cy="96" r="7" fill="#6b635c" />
      <path d="m200 74 20 10-14 28-26-14z" fill="#c8453a" />
      <path d="M50 52 44 18l34 20q22-8 44 0l34-20-6 34q16 22 16 58c0 48-30 76-66 76s-66-28-66-76q0-36 16-58z" fill="#6f5245" />
      <ellipse cx="100" cy="135" rx="42" ry="46" fill="#efe3d0" />
      <g className="flat-eyes"><circle cx="74" cy="78" r="24" fill="#fbf7f0" /><circle cx="126" cy="78" r="24" fill="#fbf7f0" /><circle cx="76" cy="80" r="11" fill="#2b1a12" /><circle cx="124" cy="80" r="11" fill="#2b1a12" /></g>
      <path d="m91 92 9 16 9-16z" fill="#d9733f" />
      <path d="M44 112q56 22 112 0l-2 14q-54 22-108 0z" fill="#c8453a" />
      <path className="flat-wing l" d="M40 104q-22 26-2 66 24-12 26-60z" fill="#4f392f" />
      <path className="flat-wing r" d="M160 104q22 26 2 66-24-12-26-60z" fill="#4f392f" />
    </svg>
  );
}

export default function OwlStage({ lit = false, onLit }: { lit?: boolean; onLit?: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const [flat, setFlat] = useState(false);
  const [line, setLine] = useState("Hi. I will keep you company.");
  const done = useRef(onLit);
  done.current = onLit;

  useEffect(() => {
    const box = host.current!;
    let dead = false, cleanup = () => {};
    const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "off";

    // ---- what is the person doing? (shared by the 3D and the flat owl) ----
    let mode: Mode = "idle", field: Element | null = null, sticky: Element | null = null;
    const listeners = new Set<(m: Mode) => void>();
    // ---- the lamp ----
    let lamp = false;
    const lampListeners = new Set<(on: boolean) => void>();
    const timers: ReturnType<typeof setTimeout>[] = [];
    const setLamp = (on: boolean) => { lamp = on; box.dataset.lamp = on ? "on" : "off"; lampListeners.forEach((f) => f(on)); };
    // after signing in: let the owl appear, switch the lamp on, then report that it has been seen
    const welcome = () => { if (lit) timers.push(setTimeout(() => { setLamp(true); setLine("The lamp is on. Welcome in."); timers.push(setTimeout(() => done.current?.(), 1400)); }, 300)); };
    const useFlat = () => { setFlat(true); welcome(); };
    box.dataset.lamp = "off";
    const LINES: Record<Mode, string> = {
      idle: "Hi. I will keep you company.",
      watching: "Go on, I am reading along.",
      covering: "Not looking. Promise.",
      peeking: "Just one peek, since you are showing it.",
    };
    const read = () => {
      const a = document.activeElement;
      const el = a && a !== document.body ? a : sticky;
      let next: Mode = "idle";
      if (el && inSecret(el)) {
        const input = el.closest("[data-secret]")!.querySelector("input");
        next = input && input.type === "text" ? "peeking" : "covering";
        field = input;
      } else if (el && isSecretField(el)) { next = "covering"; field = el; }
      else if (isField(el)) { next = "watching"; field = el; }
      else field = null;
      if (next !== mode) { mode = next; box.dataset.owl = next; setLine(LINES[next]); }
      listeners.forEach((f) => f(mode));
    };
    const later = () => setTimeout(read, 0);
    const down = (e: Event) => { const t = e.target as Element; sticky = t.closest?.("[data-secret] button") ? t.closest("[data-secret]") : null; later(); };
    document.addEventListener("focusin", later);
    document.addEventListener("focusout", later);
    document.addEventListener("input", later);
    document.addEventListener("click", later);
    document.addEventListener("pointerdown", down);
    box.dataset.owl = "idle";
    const first = setTimeout(read, 60);
    const offInput = () => {
      clearTimeout(first); timers.forEach(clearTimeout);
      document.removeEventListener("focusin", later);
      document.removeEventListener("focusout", later);
      document.removeEventListener("input", later);
      document.removeEventListener("click", later);
      document.removeEventListener("pointerdown", down);
    };

    (async () => {
      const [THREE, { default: gsap }] = await Promise.all([import("three"), import("gsap")]);
      if (dead) return;
      // no WebGL 2 (old phone, blocked GPU): show the drawn owl without logging an error
      if (!document.createElement("canvas").getContext("webgl2")) { useFlat(); return; }
      let renderer: import("three").WebGLRenderer;
      try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); }
      catch { useFlat(); return; }
      renderer.setPixelRatio(Math.min(2, devicePixelRatio));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.domElement.setAttribute("aria-hidden", "true");
      box.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
      camera.position.set(0, 0.5, 9.4);
      camera.lookAt(0, -0.15, 0);

      const mat = (color: string, roughness = 0.82) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
      const plumage = mat("#76574a"), dark = mat("#523b31"), cream = mat("#f0e4d1", 0.9), white = mat("#fbf7f0", 0.35);
      const eye = mat("#2b1a12", 0.12), beakM = mat("#dd7a43", 0.5), scarfM = mat("#c8453a", 0.75), paper = mat("#e9e1d3", 0.95), ink = mat("#2f2c29", 0.8);
      const add = <T extends import("three").Object3D>(o: T, parent: import("three").Object3D = owl) => { o.traverse((c) => { if ((c as import("three").Mesh).isMesh) { c.castShadow = true; c.receiveShadow = true; } }); parent.add(o); return o; };
      const ball = (m: import("three").Material, r: number, s: [number, number, number], p: [number, number, number]) => {
        const x = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 36), m);
        x.scale.set(...s); x.position.set(...p); return x;
      };

      const owl = new THREE.Group();
      scene.add(owl);

      // body: a turned egg shape
      const profile = [[0.01, -1.27], [0.55, -1.22], [0.92, -0.98], [1.07, -0.56], [1.0, -0.08], [0.84, 0.28], [0.55, 0.52], [0.01, 0.62]].map(([x, y]) => new THREE.Vector2(x, y));
      const body = new THREE.Group(); add(body);
      const egg = new THREE.Mesh(new THREE.LatheGeometry(profile, 64), plumage); egg.scale.z = 0.86; add(egg, body);
      add(ball(cream, 0.72, [0.9, 1.05, 0.42], [0, -0.52, 0.66]), body);
      // little feather marks on the belly
      [[-0.22, -0.34], [0.22, -0.34], [0, -0.58], [-0.24, -0.82], [0.24, -0.82]].forEach(([x, y]) => {
        const u = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.017, 8, 20, Math.PI), dark);
        u.rotation.z = Math.PI; u.position.set(x, y, y < -0.7 ? 0.92 : 0.975); add(u, body);
      });
      // scarf (our own touch)
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.115, 16, 64), scarfM);
      scarf.rotation.x = Math.PI / 2; scarf.position.y = 0.18; scarf.scale.y = 0.9; add(scarf, body);
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.42, 6, 16), scarfM);
      tail.position.set(0.5, -0.12, 0.84); tail.rotation.z = 0.16; tail.scale.z = 0.55; add(tail, body);

      // head
      const head = new THREE.Group(); head.position.y = 0.8; add(head);
      add(ball(plumage, 1, [1.04, 0.84, 0.88], [0, 0, 0]), head);
      [-1, 1].forEach((s) => {
        const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.6, 32), plumage);
        tuft.position.set(s * 0.64, 0.74, 0); tuft.rotation.z = -s * 0.56; tuft.scale.z = 0.6; add(tuft, head);
        const disc = ball(cream, 0.5, [1, 1, 0.34], [s * 0.38, 0.03, 0.74]); disc.rotation.y = s * 0.26; add(disc, head);
      });
      const eyes: { lid: import("three").Group; ball: import("three").Group }[] = [-1, 1].map((s) => {
        const lid = new THREE.Group(); lid.position.set(s * 0.37, 0.06, 0.92); add(lid, head);
        add(ball(white, 0.29, [1, 1, 0.55], [0, 0, 0]), lid);
        const g = new THREE.Group(); g.position.z = 0.14; add(g, lid);
        add(ball(eye, 0.17, [1, 1, 0.5], [0, 0, 0]), g);
        const glint = new THREE.Mesh(new THREE.SphereGeometry(0.047, 16, 12), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
        glint.position.set(0.06, 0.07, 0.09); g.add(glint);
        return { lid, ball: g };
      });
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.32, 24), beakM);
      beak.position.set(0, -0.2, 0.98); beak.rotation.x = Math.PI + 0.28; beak.scale.z = 0.8; add(beak, head);

      // wings: two poses, blended by gsap
      const wings = [-1, 1].map((s) => { const w = ball(dark, 0.5, [0.66, 1.42, 0.3], [s, -0.4, 0.1]); add(w); return { s, w }; });
      // feet
      [-1, 1].forEach((s) => [-0.13, 0, 0.13].forEach((dx) => add(ball(beakM, 0.1, [0.75, 0.6, 1.7], [s * 0.4 + dx, -1.27, 0.55]))));
      // a small stack of notes to sit on
      const book = (cover: import("three").Material, w: number, y: number, turn: number) => {
        const g = new THREE.Group(); g.position.y = y; g.rotation.y = turn;
        const pages = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, 0.17, 1.42), paper); pages.position.z = 0.02; g.add(pages);
        [0.11, -0.11].forEach((dy) => { const c = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 1.5), cover); c.position.y = dy; g.add(c); });
        const spine = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.27, 1.5), cover); spine.position.x = -w / 2 + 0.01; g.add(spine);
        add(g);
      };
      book(scarfM, 2.35, -1.5, 0.12); book(ink, 2.6, -1.79, -0.08); book(dark, 2.4, -2.08, 0.05);
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShadowMaterial({ opacity: 0.28 }));
      floor.rotation.x = -Math.PI / 2; floor.position.y = -2.23; floor.receiveShadow = true; scene.add(floor);

      // a desk lamp on the right, its shade turned towards the owl
      const desk = new THREE.Group(); scene.add(desk);
      const metal = mat("#8d8781", 0.45), shadeOut = new THREE.MeshStandardMaterial({ color: "#c8453a", roughness: 0.55, side: THREE.DoubleSide });
      const solid = (geo: import("three").BufferGeometry, m: import("three").Material) => { const x = new THREE.Mesh(geo, m); x.castShadow = true; x.receiveShadow = true; desk.add(x); return x; };
      const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
      const foot = v(1.92, -2.15, 0.45), elbow = v(2.12, -0.78, 0.2), neck = v(1.86, 0.34, 0.45);
      solid(new THREE.CylinderGeometry(0.34, 0.38, 0.13, 40), metal).position.copy(foot);
      ([[foot, elbow], [elbow, neck]] as const).forEach(([a, b]) => {
        const rod = solid(new THREE.CylinderGeometry(0.045, 0.045, a.distanceTo(b), 16), metal);
        rod.position.copy(a).add(b).multiplyScalar(0.5);
        rod.quaternion.setFromUnitVectors(v(0, 1, 0), b.clone().sub(a).normalize());
      });
      [elbow, neck].forEach((p) => solid(new THREE.SphereGeometry(0.085, 20, 14), metal).position.copy(p));
      const aim = v(0.25, -0.9, 0.35), dir = aim.clone().sub(neck).normalize();
      const turn = new THREE.Quaternion().setFromUnitVectors(v(0, -1, 0), dir);
      const along = (d: number) => neck.clone().addScaledVector(dir, d);
      const shade = solid(new THREE.CylinderGeometry(0.15, 0.4, 0.46, 40, 1, true), shadeOut); shade.position.copy(along(0.17)); shade.quaternion.copy(turn);
      const cap = solid(new THREE.SphereGeometry(0.155, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), shadeOut); cap.position.copy(along(-0.06)); cap.quaternion.copy(turn).multiply(new THREE.Quaternion().setFromAxisAngle(v(1, 0, 0), Math.PI));
      const glass = new THREE.MeshStandardMaterial({ color: "#6b635c", emissive: "#ffcf8a", emissiveIntensity: 0, roughness: 0.3 });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), glass); bulb.position.copy(along(0.34)); desk.add(bulb);
      // the visible shaft of light, and the warm light it throws on the owl
      const shaft = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { power: { value: 0 } },
        vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: "uniform float power; varying vec2 vUv; void main(){ gl_FragColor = vec4(1.0, 0.76, 0.45, power * vUv.y * vUv.y); }",
      });
      const reach = 1.8;
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 1.05, reach, 40, 1, true), shaft); beam.position.copy(along(0.4 + reach / 2)); beam.quaternion.copy(turn); desk.add(beam);
      const spot = new THREE.SpotLight("#ffbf75", 0, 8, 0.62, 0.6, 1.4); spot.position.copy(along(0.3)); spot.target.position.copy(aim); desk.add(spot, spot.target);
      const hit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.9, 1), new THREE.MeshBasicMaterial()); hit.position.set(1.85, -0.85, 0.4); hit.visible = false; desk.add(hit);
      const ray = new THREE.Raycaster();
      const onLamp = (e: MouseEvent) => {
        const b = renderer.domElement.getBoundingClientRect();
        ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), camera);
        return ray.intersectObject(hit).length > 0;
      };
      const tap = (e: MouseEvent) => { if (onLamp(e)) setLamp(!lamp); };
      const over = (e: PointerEvent) => { renderer.domElement.style.cursor = onLamp(e) ? "pointer" : ""; };
      renderer.domElement.addEventListener("click", tap);
      renderer.domElement.addEventListener("pointermove", over);

      const hemi = new THREE.HemisphereLight("#ffffff", "#40332b", 1.4);
      const key = new THREE.DirectionalLight("#ffe6cf", 2.2); key.position.set(3, 4.5, 5);
      key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = -4; key.shadow.camera.right = 4; key.shadow.camera.top = 4; key.shadow.camera.bottom = -4; key.shadow.radius = 4;
      const rim = new THREE.DirectionalLight("#ffd2c4", 1.1); rim.position.set(-4, 2, -3);
      scene.add(hemi, key, rim);
      const light = () => {
        const day = document.documentElement.dataset.theme === "light";
        hemi.intensity = day ? 1.7 : 1.05; key.intensity = day ? 2.0 : 2.3; rim.intensity = day ? 0.6 : 1.7;
        key.color.set(day ? "#fff6ec" : "#ffd9b8");
      };
      light();
      const themeWatch = new MutationObserver(light);
      themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

      // ---- animation state ----
      const pose = { cover: 0, peek: 0, hop: 0, shake: 0, lamp: 0 };
      const to = (vars: Record<string, number>, ease = "back.out(1.5)", duration = 0.55) => gsap.to(pose, { ...vars, ease, duration: reduce() ? 0 : duration, overwrite: "auto" });
      let lastMode: Mode | "" = "";
      const onMode = (m: Mode) => {
        if (m === lastMode) return;
        lastMode = m;
        to({ cover: m === "covering" || m === "peeking" ? 1 : 0, peek: m === "peeking" ? 1 : 0 }, m === "idle" || m === "watching" ? "power3.out" : "back.out(1.4)");
      };
      listeners.add(onMode); onMode(mode);
      // one short flicker, like a real switch
      const onSwitch = (on: boolean) => {
        gsap.killTweensOf(pose, "lamp");
        if (reduce()) { pose.lamp = on ? 1 : 0; return; }
        if (on) gsap.timeline().to(pose, { lamp: 0.75, duration: 0.07 }).to(pose, { lamp: 0.2, duration: 0.09 }).to(pose, { lamp: 1, duration: 0.45, ease: "power2.out" });
        else gsap.to(pose, { lamp: 0, duration: 0.3, ease: "power2.in" });
      };
      lampListeners.add(onSwitch);

      const pointer = { x: 0, y: 0, at: 0 };
      const move = (e: PointerEvent) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.at = performance.now(); };
      addEventListener("pointermove", move, { passive: true });
      const sent = () => { if (!reduce()) gsap.fromTo(pose, { hop: 0 }, { hop: 1, duration: 0.22, yoyo: true, repeat: 3, ease: "power2.out" }); };
      document.addEventListener("submit", sent);
      let wasError = false;
      const errors = new MutationObserver(() => {
        const bad = Array.from(document.querySelectorAll(".auth2-card .error,.auth2-card .auth2-err")).some((n) => n.textContent?.trim());
        if (bad && !wasError && !reduce()) gsap.fromTo(pose, { shake: -1 }, { shake: 0, duration: 0.8, ease: "elastic.out(1.6, 0.18)" });
        wasError = bad;
      });
      errors.observe(document.body, { subtree: true, childList: true, characterData: true });

      const resize = () => {
        const w = box.clientWidth, h = box.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        // pull back on narrow boxes so the lamp stays in the picture
        camera.position.z = Math.max(9.4, 9.9 / Math.max(0.6, camera.aspect));
        camera.updateProjectionMatrix();
      };
      const sizer = new ResizeObserver(resize); sizer.observe(box); resize();

      const look = { x: 0, y: 0 };
      const clock = new THREE.Clock();
      let visible = true, raf = 0, nextBlink = 2.5, last = 0, frames = 0, cost = 0, light_ = false;
      const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); seen.observe(box);
      const frame = () => {
        raf = requestAnimationFrame(frame);
        if (!visible || document.hidden) return;
        // full frame rate only while the wings or head are moving; a quiet owl needs about 30 a second (20 on slow machines)
        const now = performance.now();
        if (!gsap.isTweening(pose) && now - last < (light_ ? 48 : 31)) return;
        last = now;
        const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime, still = reduce();
        // where to look
        const r = box.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * 0.36;
        let tx = 0, ty = 0;
        if (mode === "watching" && field) {
          const f = field.getBoundingClientRect();
          const len = (field as HTMLInputElement).value?.length ?? 0;
          tx = (f.left + 16 + Math.min(len * 8, f.width - 32) - cx) / 420;
          ty = (f.top + f.height / 2 - cy) / 420;
        } else if (mode === "idle") {
          if (pointer.at && performance.now() - pointer.at < 4000) { tx = (pointer.x - cx) / 500; ty = (pointer.y - cy) / 500; }
          else if (!still) tx = Math.sin(t * 0.55) * 0.45;
        }
        tx = Math.max(-1, Math.min(1, tx)); ty = Math.max(-1, Math.min(1, ty));
        const k = still ? 1 : Math.min(1, dt * 9);
        look.x += (tx - look.x) * k; look.y += (ty - look.y) * k;
        head.rotation.y = look.x * 0.5 + pose.shake * 0.45;
        head.rotation.x = look.y * 0.3;
        head.rotation.z = -look.x * 0.07;
        eyes.forEach((e) => { e.ball.position.x = look.x * 0.09; e.ball.position.y = -look.y * 0.08; });
        // blink and breathe
        let open = 1;
        if (!still && t > nextBlink) { const p = (t - nextBlink) / 0.16; open = p < 1 ? Math.max(0.08, Math.abs(1 - p * 2)) : 1; if (p >= 1) nextBlink = t + 2.4 + Math.random() * 3; }
        eyes.forEach((e) => { e.lid.scale.y = open; });
        body.scale.y = still ? 1 : 1 + Math.sin(t * 1.7) * 0.012;
        head.position.y = 0.8 + (still ? 0 : Math.sin(t * 1.7) * 0.014);
        owl.position.y = pose.hop * 0.2;
        // wings
        wings.forEach(({ s, w }) => {
          const c = pose.cover, down = s > 0 ? pose.peek : 0, arc = Math.sin(Math.min(1, Math.max(0, c)) * Math.PI);
          w.position.set(s * (1.0 - 0.61 * c) + s * down * 0.14, -0.4 + 1.2 * c - down * 0.42, 0.1 + 1.28 * c + arc * 0.4);
          w.rotation.set(0, 0, s * (0.2 - 0.62 * c) - s * down * 0.25);
          w.scale.set(0.66 + 0.1 * c, 1.42 - 0.3 * c, 0.3);
        });
        const l = pose.lamp;
        spot.intensity = 26 * l;
        glass.emissiveIntensity = 2.4 * l;
        shaft.uniforms.power.value = 0.34 * l;
        const started = performance.now();
        renderer.render(scene, camera);
        // weak graphics: drop shadows and extra resolution so the form stays quick
        if (!light_ && frames < 12) {
          renderer.getContext().finish();
          cost += performance.now() - started;
          if (++frames === 12 && cost / 12 > 14) {
            light_ = true;
            renderer.setPixelRatio(1); renderer.shadowMap.enabled = false; key.castShadow = false;
            scene.traverse((o) => { const m = (o as import("three").Mesh).material; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => { x.needsUpdate = true; }); });
            resize();
          }
        }
      };
      frame();
      box.dataset.ready = "true";
      welcome();

      cleanup = () => {
        cancelAnimationFrame(raf);
        listeners.delete(onMode); lampListeners.delete(onSwitch);
        removeEventListener("pointermove", move);
        document.removeEventListener("submit", sent);
        themeWatch.disconnect(); errors.disconnect(); sizer.disconnect(); seen.disconnect();
        gsap.killTweensOf(pose);
        scene.traverse((o) => { const m = o as import("three").Mesh; if (m.isMesh) { m.geometry.dispose(); (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose()); } });
        renderer.dispose();
        renderer.domElement.remove();
      };
    })().catch(() => { if (!dead) useFlat(); });

    return () => { dead = true; offInput(); cleanup(); };
  }, []);

  return (
    <div className="owl-wrap">
      <div ref={host} className="owl-canvas" role="img" aria-label="CREWSPACE study owl. It covers its eyes while you type a password or code.">{flat && <FlatOwl />}</div>
      <p className="owl-line" aria-hidden>{line}</p>
    </div>
  );
}
