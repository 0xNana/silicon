"use client";

import { useEffect, useRef } from "react";
import { RotateCcw } from "lucide-react";
import {
  AmbientLight, BufferGeometry, CanvasTexture, Color, DirectionalLight, Group, Line, LineBasicMaterial, LineSegments,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, OrthographicCamera, Raycaster, Scene, SphereGeometry, Sprite, SpriteMaterial,
  SRGBColorSpace, TorusGeometry, Vector2, Vector3, WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { holderColors, liquidityPosition, liquidityTicks, turnoverPosition, turnoverTicks, type LandscapePoint } from "@/lib/pool-landscape";
import { usd } from "@/lib/market";

const width = 10;
const height = 5.5;
const depth = 7;
type Props = { points: LandscapePoint[]; selected?: string; select: (id: string) => void; unavailable: () => void };

export function PoolLandscape3D({ points, selected, select, unavailable }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const controlsApi = useRef<{ highlight: (id?: string) => void; reset: () => void }>(null);

  useEffect(() => {
    const mount = host.current;
    if (!mount) return;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      unavailable();
      return;
    }
    const canvas = renderer.domElement;
    canvas.setAttribute("aria-hidden", "true");
    mount.appendChild(canvas);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
    const scene = new Scene();
    const camera = new OrthographicCamera(-9, 9, 8, -8, .1, 100);
    camera.position.set(14, 12, 17);
    const controls = new OrbitControls(camera, canvas);
    controls.target.set(width / 2, 1.7, depth / 2);
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.minPolarAngle = .25;
    controls.maxPolarAngle = Math.PI / 2.06;
    controls.update();
    controls.saveState();

    const key = new DirectionalLight("#fff0d8", 2.25);
    key.position.set(2, 9, 3);
    scene.add(key, new AmbientLight("#c3a681", 2.2));
    const resources: { dispose: () => void }[] = [];
    const grid = new Group();
    scene.add(grid);
    const axesMaterial = new LineBasicMaterial({ color: "#ad8850", transparent: true, opacity: .76 });
    const gridMaterial = new LineBasicMaterial({ color: "#8f7049", transparent: true, opacity: .29 });
    resources.push(axesMaterial, gridMaterial);

    const at = (x: number, y: number, z: number) => new Vector3(x, y, z);
    const wire = (coords: Vector3[], primary = false) => {
      const geometry = new BufferGeometry().setFromPoints(coords);
      resources.push(geometry);
      grid.add(new LineSegments(geometry, primary ? axesMaterial : gridMaterial));
    };
    for (const tick of liquidityTicks) {
      const x = width * liquidityPosition(tick);
      wire([at(x, 0, 0), at(x, 0, depth)]);
    }
    for (const z of [0, depth / 4, depth / 2, depth * .75, depth]) wire([at(0, 0, z), at(width, 0, z)]);
    for (const tick of turnoverTicks) {
      const y = height * turnoverPosition(tick);
      wire([at(0, y, depth), at(0, y, 0), at(0, y, 0), at(width, y, 0)]);
    }
    wire([at(0, 0, depth), at(width, 0, depth), at(0, 0, depth), at(0, height, depth), at(width, 0, depth), at(width, 0, 0)], true);

    function label(text: string, x: number, y: number, z: number, emphasized = false) {
      const board = document.createElement("canvas");
      board.width = 240;
      board.height = 58;
      const ctx = board.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = emphasized ? "#fff2d5" : "#d5bc8c";
      ctx.font = emphasized ? "700 26px system-ui" : "600 25px system-ui";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, 120, 29);
      const texture = new CanvasTexture(board);
      texture.colorSpace = SRGBColorSpace;
      const material = new SpriteMaterial({ map: texture, depthTest: false });
      resources.push(texture, material);
      const sprite = new Sprite(material);
      sprite.position.set(x, y, z);
      sprite.scale.set(3.7, .89, 1);
      scene.add(sprite);
    }
    for (const tick of [100, 1_000, 10_000, 100_000, 1_000_000, 10_000_000]) {
      label(tick === 100 ? "$100" : usd(tick, true), width * liquidityPosition(tick), -.14, depth + .54);
    }
    for (const tick of [1, 15, 255]) label(`${tick}×`, -.55, height * turnoverPosition(tick), depth);
    label("Liquidity (USD)", width / 2, -.48, depth + 1.75, true);
    label("Turnover", -.68, height + .82, depth, true);
    label("Buy share", width + 1.1, .1, depth / 2, true);
    label("0%", width + 1.3, 0, depth);
    label("100%", width + .6, 0, 0);

    const sphere = new SphereGeometry(1, 16, 12);
    const haloGeometry = new TorusGeometry(1, .075, 6, 28);
    const haloMaterial = new MeshBasicMaterial({ color: "#fff4de", transparent: true, opacity: .88 });
    const halo = new Mesh(haloGeometry, haloMaterial);
    halo.rotation.x = -Math.PI / 2;
    halo.visible = false;
    scene.add(halo);
    resources.push(sphere, haloGeometry, haloMaterial);

    const dots = points.map(point => {
      const color = new Color(holderColors[point.holderColor]);
      const material = new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .24, roughness: .36 });
      const dot = new Mesh(sphere, material);
      const radius = .13 + Math.min(.17, Math.log10(1 + point.swaps) * .04);
      dot.scale.setScalar(radius);
      dot.position.set(width * liquidityPosition(point.liquidity), .13 + height * turnoverPosition(point.turnover), depth * (1 - point.buyShare));
      dot.userData.id = point.pool.id;
      const stem = new BufferGeometry().setFromPoints([at(dot.position.x, 0, dot.position.z), dot.position]);
      const stemMaterial = new LineBasicMaterial({ color, transparent: true, opacity: .36 });
      scene.add(dot, new Line(stem, stemMaterial));
      resources.push(material, stem, stemMaterial);
      return dot;
    });

    const render = () => renderer.render(scene, camera);
    const observer = new ResizeObserver(([entry]) => {
      const { width: w, height: h } = entry.contentRect;
      if (w <= 0 || h <= 0) return;
      const aspect = w / h;
      const vertical = Math.max(6.4, 8.65 / aspect);
      camera.left = -vertical * aspect; camera.right = vertical * aspect;
      camera.top = vertical; camera.bottom = -vertical;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      render();
    });
    observer.observe(mount);
    controls.addEventListener("change", render);

    const raycaster = new Raycaster();
    const pointer = new Vector2();
    const hit = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
      raycaster.setFromCamera(pointer, camera);
      return raycaster.intersectObjects(dots, false)[0]?.object.userData.id as string | undefined;
    };
    let start: [number, number] | undefined;
    const press = (event: PointerEvent) => { start = [event.clientX, event.clientY]; };
    const release = (event: PointerEvent) => {
      if (!start || Math.hypot(event.clientX - start[0], event.clientY - start[1]) > 5) return;
      const id = hit(event);
      if (id) select(id);
    };
    const point = (event: PointerEvent) => { canvas.style.cursor = hit(event) ? "pointer" : "grab"; };
    const contextLost = (event: Event) => { event.preventDefault(); unavailable(); };
    canvas.addEventListener("pointerdown", press);
    canvas.addEventListener("pointerup", release);
    canvas.addEventListener("pointermove", point);
    canvas.addEventListener("webglcontextlost", contextLost);
    controlsApi.current = {
      highlight: id => {
        const dot = dots.find(item => item.userData.id === id);
        halo.visible = Boolean(dot);
        if (dot) {
          halo.position.copy(dot.position);
          halo.scale.setScalar(dot.scale.x * 1.7);
        }
        render();
      },
      reset: () => controls.reset(),
    };
    return () => {
      observer.disconnect();
      controls.dispose();
      canvas.removeEventListener("pointerdown", press);
      canvas.removeEventListener("pointerup", release);
      canvas.removeEventListener("pointermove", point);
      canvas.removeEventListener("webglcontextlost", contextLost);
      resources.forEach(resource => resource.dispose());
      renderer.dispose();
      canvas.remove();
      controlsApi.current = null;
    };
  }, [points, select, unavailable]);

  useEffect(() => controlsApi.current?.highlight(selected), [points, selected]);

  return <>
    <div className="landscape-webgl" ref={host} />
    <button type="button" className="button landscape-reset" onClick={() => controlsApi.current?.reset()}><RotateCcw size={13} /> Reset angle</button>
  </>;
}
