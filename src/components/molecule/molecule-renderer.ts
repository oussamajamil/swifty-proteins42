import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { AppState } from 'react-native';
import * as THREE from 'three';

import { principalAxes, type Axis } from '@/lib/chem/geometry';
import type { Ligand } from '@/lib/chem/molecule';

// Colours are used exactly as given (the CPK hex values) instead of going through three's
// linear <-> sRGB conversion. This keeps the on-screen view and the shared image identical.
THREE.ColorManagement.enabled = false;

export type RenderMode = 'ball-and-stick' | 'space-filling' | 'sticks' | 'wireframe';

interface ModeStyle {
  /** Sphere radius (Å) from the element's van der Waals radius. */
  atomRadius: (vdwRadius: number) => number;
  /** Only draw spheres for atoms without bonds (otherwise they would be invisible). */
  spheresForIsolatedAtomsOnly: boolean;
  /** Cylinder radius (Å); 0 hides bonds. Always thinner than the atoms. */
  bondRadius: number;
  /** Draw double / triple bonds as 2 / 3 parallel cylinders. */
  showBondOrder: boolean;
}

const MODE_STYLES: Record<RenderMode, ModeStyle> = {
  'ball-and-stick': {
    atomRadius: (vdw) => vdw * 0.24,
    spheresForIsolatedAtomsOnly: false,
    bondRadius: 0.11,
    showBondOrder: true,
  },
  'space-filling': {
    atomRadius: (vdw) => vdw,
    spheresForIsolatedAtomsOnly: false,
    bondRadius: 0,
    showBondOrder: false,
  },
  sticks: { atomRadius: () => 0.16, spheresForIsolatedAtomsOnly: false, bondRadius: 0.16, showBondOrder: false },
  wireframe: { atomRadius: () => 0.22, spheresForIsolatedAtomsOnly: true, bondRadius: 0.05, showBondOrder: true },
};

/** Minimum radius (Å) used for hit-testing, so small atoms and wireframe joints stay tappable. */
const MIN_PICK_RADIUS = 0.35;
/** Extra tolerance (points) around atoms for imprecise fingers. */
const TOUCH_SLOP = 14;
const FIELD_OF_VIEW = 35;
/** Degrees of rotation per point dragged. */
const ROTATION_PER_POINT = 0.5 * (Math.PI / 180);
const MIN_ZOOM = 0.35;
const MAX_ZOOM = 12;
const RESET_DURATION = 0.45;
/** Slight tilt added to the principal-axes view so the first frame already shows depth. */
const VIEW_TILT = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3, -0.35, 0));
/** Share of the view the molecule may fill when framed (leaves room for the overlays). */
const FIT_FILL_HORIZONTAL = 0.9;
const FIT_FILL_VERTICAL = 0.76;

const Y_AXIS = new THREE.Vector3(0, 1, 0);

export interface ScreenPoint {
  x: number;
  y: number;
  /** Projected radius of the atom, in points. */
  radius: number;
  visible: boolean;
}

interface ViewState {
  rotation: THREE.Quaternion;
  zoom: number;
  panX: number;
  panY: number;
}

/**
 * Renders a ligand with three.js into an expo-gl context.
 *
 * Design notes (worth knowing for the defence):
 * - All atoms share ONE `InstancedMesh` of spheres and all bonds ONE `InstancedMesh` of
 *   cylinders: 2 draw calls whatever the molecule size, which keeps 60 FPS easily.
 * - Frames are rendered on demand (gesture, animation, prop change), not in a loop, so an
 *   idle molecule costs no GPU / battery.
 * - The camera never rotates; the molecule group does (trackball rotation with quaternions,
 *   no gimbal lock). This also makes projecting atoms to the screen for picking simple.
 */
export class MoleculeRenderer {
  private readonly gl: ExpoWebGLRenderingContext;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 2000);
  /** Holds every molecule mesh; user rotation is applied to this group. */
  private readonly root = new THREE.Group();

  private readonly atomMaterial = new THREE.MeshPhongMaterial({ color: 0xffffff, specular: 0x3a3a3a, shininess: 60 });
  private readonly haloMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.45, depthWrite: false });
  private readonly sameElementHaloMaterial = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  });
  private sphereGeometry = new THREE.SphereGeometry(1, 32, 20);
  private cylinderGeometry = new THREE.CylinderGeometry(1, 1, 1, 16, 1, true);

  private atomMesh: THREE.InstancedMesh | null = null;
  private bondMesh: THREE.InstancedMesh | null = null;
  private haloMesh: THREE.Mesh | null = null;
  private sameElementMesh: THREE.InstancedMesh | null = null;

  private ligand: Ligand | null = null;
  /** Atom positions, centred on the molecule (x, y, z per atom). */
  private positions = new Float32Array(0);
  private neighbours: number[][] = [];
  private boundingRadius = 2;
  /** Longest, middle and shortest axis of the molecule (PCA). */
  private axes: [Axis, Axis, Axis] = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  /** Camera distance at zoom 1, where the whole molecule fits the view. */
  private baseDistance = 10;
  private isHydrogen: boolean[] = [];

  private mode: RenderMode = 'ball-and-stick';
  private showHydrogens = true;
  /** Atoms currently visible and tappable. */
  private visibleAtoms: number[] = [];
  private pickRadius = new Float32Array(0);
  private displayRadius = new Float32Array(0);
  private selectedAtom: number | null = null;

  private widthPoints: number;
  private heightPoints: number;
  private pixelRatio: number;

  private view: ViewState = { rotation: new THREE.Quaternion(), zoom: 1, panX: 0, panY: 0 };
  private velocity = { x: 0, y: 0 };
  private reset: { from: ViewState; to: THREE.Quaternion; elapsed: number } | null = null;

  private frameHandle: number | null = null;
  private lastFrameTime = 0;
  private capturing = false;
  private disposed = false;

  /** Called after every rendered frame (used to move the atom tooltip with the molecule). */
  onFrame: (() => void) | null = null;

  constructor(
    gl: ExpoWebGLRenderingContext,
    options: { width: number; height: number; pixelRatio: number; background: string; highlight: string },
  ) {
    this.gl = gl;
    this.widthPoints = Math.max(1, options.width);
    this.heightPoints = Math.max(1, options.height);
    this.pixelRatio = options.pixelRatio;

    silenceUnsupportedPixelStore(gl);

    // three.js expects a <canvas>; expo-gl renders natively, so a minimal stand-in is enough.
    const canvas = {
      width: gl.drawingBufferWidth,
      height: gl.drawingBufferHeight,
      style: {},
      addEventListener: () => {},
      removeEventListener: () => {},
      clientHeight: gl.drawingBufferHeight,
    } as unknown as HTMLCanvasElement;

    this.renderer = createWebGL2Renderer(gl, canvas);
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(this.widthPoints, this.heightPoints, false);
    this.renderer.setClearColor(options.background, 1);

    this.setupLights();
    this.scene.add(this.root);
    this.setHighlightColor(options.highlight);
    this.updateCamera();
  }

  // -------------------------------------------------------------------------
  // Scene setup
  // -------------------------------------------------------------------------

  private setupLights(): void {
    // Light intensities follow three.js's physically based units (≈ π × legacy values).
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x4a5568, 1.4));

    const key = new THREE.DirectionalLight(0xffffff, 2.6);
    key.position.set(-1, 1.3, 1.8); // top-left-front: main shading and specular highlights
    const fill = new THREE.DirectionalLight(0xcfe0ff, 0.8);
    fill.position.set(1.4, -0.6, 1); // softens shadows on the opposite side
    const rim = new THREE.DirectionalLight(0xffffff, 1.0);
    rim.position.set(0.2, 0.6, -1.6); // back light outlines atoms for depth perception
    this.scene.add(key, fill, rim);
  }

  setMolecule(ligand: Ligand): void {
    this.ligand = ligand;
    const count = ligand.atoms.length;

    // Centre the molecule on the middle of its bounding box so it rotates around itself.
    const box = new THREE.Box3();
    const point = new THREE.Vector3();
    for (const atom of ligand.atoms) box.expandByPoint(point.set(atom.x, atom.y, atom.z));
    const centre = box.getCenter(new THREE.Vector3());

    this.positions = new Float32Array(count * 3);
    let maxDistance = 0;
    ligand.atoms.forEach((atom, index) => {
      const x = atom.x - centre.x;
      const y = atom.y - centre.y;
      const z = atom.z - centre.z;
      this.positions.set([x, y, z], index * 3);
      maxDistance = Math.max(maxDistance, Math.hypot(x, y, z) + atom.element.vdwRadius);
    });
    this.boundingRadius = Math.max(maxDistance, 2);

    this.neighbours = ligand.atoms.map(() => []);
    for (const bond of ligand.bonds) {
      this.neighbours[bond.a].push(bond.b);
      this.neighbours[bond.b].push(bond.a);
    }
    this.isHydrogen = ligand.atoms.map((atom) => atom.element.symbol === 'H' || atom.element.symbol === 'D');

    // Level of detail: fewer triangles per sphere for big molecules.
    const [widthSegments, heightSegments] = count > 1000 ? [12, 8] : count > 300 ? [20, 14] : [32, 20];
    this.sphereGeometry.dispose();
    this.sphereGeometry = new THREE.SphereGeometry(1, widthSegments, heightSegments);

    this.axes = principalAxes(this.positions);
    this.selectedAtom = null;
    this.view = { rotation: this.homeOrientation(), zoom: 1, panX: 0, panY: 0 };
    this.rebuildMeshes();
    this.requestRender();
  }

  setDisplay(mode: RenderMode, showHydrogens: boolean): void {
    if (mode === this.mode && showHydrogens === this.showHydrogens) return;
    this.mode = mode;
    this.showHydrogens = showHydrogens;
    this.rebuildMeshes();
    this.requestRender();
  }

  setBackground(color: string): void {
    this.renderer.setClearColor(color, 1);
    this.requestRender();
  }

  setHighlightColor(color: string): void {
    this.haloMaterial.color.set(color);
    this.sameElementHaloMaterial.color.set(color);
    this.requestRender();
  }

  private disposeMesh(mesh: THREE.Mesh | THREE.InstancedMesh | null): void {
    if (!mesh) return;
    this.root.remove(mesh);
    if (mesh instanceof THREE.InstancedMesh) mesh.dispose();
  }

  private rebuildMeshes(): void {
    const ligand = this.ligand;
    if (!ligand) return;
    const style = MODE_STYLES[this.mode];

    this.disposeMesh(this.atomMesh);
    this.disposeMesh(this.bondMesh);
    this.atomMesh = null;
    this.bondMesh = null;

    const atomCount = ligand.atoms.length;
    const visible = ligand.atoms.map((_, index) => this.showHydrogens || !this.isHydrogen[index]);
    const visibleBonds = ligand.bonds.filter((bond) => visible[bond.a] && visible[bond.b]);
    const visibleDegree = new Uint16Array(atomCount);
    for (const bond of visibleBonds) {
      visibleDegree[bond.a]++;
      visibleDegree[bond.b]++;
    }

    this.visibleAtoms = [];
    this.displayRadius = new Float32Array(atomCount);
    this.pickRadius = new Float32Array(atomCount);
    const drawnAtoms: number[] = [];
    for (let index = 0; index < atomCount; index++) {
      if (!visible[index]) continue;
      this.visibleAtoms.push(index);
      const drawSphere = !style.spheresForIsolatedAtomsOnly || visibleDegree[index] === 0;
      const radius = drawSphere ? style.atomRadius(ligand.atoms[index].element.vdwRadius) : 0;
      this.displayRadius[index] = radius;
      this.pickRadius[index] = Math.max(radius, MIN_PICK_RADIUS);
      if (drawSphere) drawnAtoms.push(index);
    }

    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const scale = new THREE.Vector3();
    const identity = new THREE.Quaternion();
    const color = new THREE.Color();

    if (drawnAtoms.length > 0) {
      const mesh = new THREE.InstancedMesh(this.sphereGeometry, this.atomMaterial, drawnAtoms.length);
      drawnAtoms.forEach((atomIndex, instance) => {
        const radius = this.displayRadius[atomIndex];
        this.atomPosition(atomIndex, position);
        matrix.compose(position, identity, scale.setScalar(radius));
        mesh.setMatrixAt(instance, matrix);
        mesh.setColorAt(instance, color.set(ligand.atoms[atomIndex].element.color));
      });
      this.finalizeInstancedMesh(mesh);
      this.atomMesh = mesh;
    }

    if (style.bondRadius > 0 && visibleBonds.length > 0) {
      // Each bond is split in two halves, each coloured like the atom it touches.
      const segments: { from: THREE.Vector3; to: THREE.Vector3; radius: number; color: string }[] = [];
      const start = new THREE.Vector3();
      const end = new THREE.Vector3();
      const offset = new THREE.Vector3();

      for (const bond of visibleBonds) {
        this.atomPosition(bond.a, start);
        this.atomPosition(bond.b, end);
        if (start.distanceToSquared(end) < 1e-6) continue;

        const layout = bondLayout(style.showBondOrder ? bond.order : 1, style.bondRadius);
        const perpendicular = layout.offsets.length > 1 ? this.bondPerpendicular(bond.a, bond.b, visible) : null;

        for (const shift of layout.offsets) {
          offset.set(0, 0, 0);
          if (perpendicular) offset.copy(perpendicular).multiplyScalar(shift);
          const from = start.clone().add(offset);
          const to = end.clone().add(offset);
          const middle = from.clone().lerp(to, 0.5);
          segments.push({ from, to: middle, radius: layout.radius, color: ligand.atoms[bond.a].element.color });
          segments.push({ from: middle, to, radius: layout.radius, color: ligand.atoms[bond.b].element.color });
        }
      }

      if (segments.length > 0) {
        const mesh = new THREE.InstancedMesh(this.cylinderGeometry, this.atomMaterial, segments.length);
        const direction = new THREE.Vector3();
        const rotation = new THREE.Quaternion();
        segments.forEach((segment, instance) => {
          direction.subVectors(segment.to, segment.from);
          const length = direction.length();
          rotation.setFromUnitVectors(Y_AXIS, direction.divideScalar(length));
          position.addVectors(segment.from, segment.to).multiplyScalar(0.5);
          matrix.compose(position, rotation, scale.set(segment.radius, length, segment.radius));
          mesh.setMatrixAt(instance, matrix);
          mesh.setColorAt(instance, color.set(segment.color));
        });
        this.finalizeInstancedMesh(mesh);
        this.bondMesh = mesh;
      }
    }

    if (this.selectedAtom !== null && !visible[this.selectedAtom]) this.selectedAtom = null;
    this.updateSelectionMeshes();

    // Atom sizes depend on the mode, so re-frame (the user's relative zoom is kept).
    this.baseDistance = this.computeFitDistance(this.view.rotation);
    this.updateCamera();
  }

  private finalizeInstancedMesh(mesh: THREE.InstancedMesh): void {
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    // The molecule always sits in front of the camera; skip per-frame culling work.
    mesh.frustumCulled = false;
    this.root.add(mesh);
  }

  private atomPosition(index: number, target: THREE.Vector3): THREE.Vector3 {
    return target.fromArray(this.positions, index * 3);
  }

  /**
   * Direction in which parallel cylinders of a double / triple bond are offset: in the plane
   * formed with a neighbouring atom, so that e.g. aromatic rings look flat and tidy.
   */
  private bondPerpendicular(a: number, b: number, visible: boolean[]): THREE.Vector3 {
    const start = this.atomPosition(a, new THREE.Vector3());
    const end = this.atomPosition(b, new THREE.Vector3());
    const axis = end.clone().sub(start).normalize();

    const reference =
      this.neighbours[a].find((n) => n !== b && visible[n]) ?? this.neighbours[b].find((n) => n !== a && visible[n]);
    if (reference !== undefined) {
      const toReference = this.atomPosition(reference, new THREE.Vector3()).sub(start);
      const inPlane = toReference.sub(axis.clone().multiplyScalar(toReference.dot(axis)));
      if (inPlane.lengthSq() > 1e-6) return inPlane.normalize();
    }
    const helper = Math.abs(axis.x) < 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    return new THREE.Vector3().crossVectors(axis, helper).normalize();
  }

  // -------------------------------------------------------------------------
  // Selection
  // -------------------------------------------------------------------------

  setSelectedAtom(index: number | null): void {
    this.selectedAtom = index;
    this.updateSelectionMeshes();
    this.requestRender();
  }

  /** Halo around the selected atom, and a fainter one around every atom of the same element. */
  private updateSelectionMeshes(): void {
    if (this.haloMesh) this.root.remove(this.haloMesh);
    this.disposeMesh(this.sameElementMesh);
    this.haloMesh = null;
    this.sameElementMesh = null;

    const ligand = this.ligand;
    const selected = this.selectedAtom;
    if (!ligand || selected === null) return;

    // A thin shell around the atom: proportional for small balls, capped for space-filling.
    const haloRadius = (index: number) => {
      const radius = this.pickRadius[index];
      return radius + THREE.MathUtils.clamp(radius * 0.35, 0.12, 0.3);
    };
    const position = new THREE.Vector3();

    const halo = new THREE.Mesh(this.sphereGeometry, this.haloMaterial);
    this.atomPosition(selected, halo.position);
    halo.scale.setScalar(haloRadius(selected));
    halo.renderOrder = 2;
    this.root.add(halo);
    this.haloMesh = halo;

    const symbol = ligand.atoms[selected].element.symbol;
    const sameElement = this.visibleAtoms.filter(
      (index) => index !== selected && ligand.atoms[index].element.symbol === symbol,
    );
    if (sameElement.length > 0) {
      const mesh = new THREE.InstancedMesh(this.sphereGeometry, this.sameElementHaloMaterial, sameElement.length);
      const matrix = new THREE.Matrix4();
      const scale = new THREE.Vector3();
      const identity = new THREE.Quaternion();
      sameElement.forEach((index, instance) => {
        this.atomPosition(index, position);
        mesh.setMatrixAt(instance, matrix.compose(position, identity, scale.setScalar(haloRadius(index))));
      });
      mesh.renderOrder = 1;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.frustumCulled = false;
      this.root.add(mesh);
      this.sameElementMesh = mesh;
    }
  }

  // -------------------------------------------------------------------------
  // Camera & interaction
  // -------------------------------------------------------------------------

  /**
   * Initial orientation: the molecule's longest axis along the longest side of the view
   * (vertical in portrait), looking at its flattest face, plus a small tilt for depth.
   */
  private homeOrientation(): THREE.Quaternion {
    const [major, middle] = this.axes.map((axis) => new THREE.Vector3(...axis));
    const portrait = this.heightPoints > this.widthPoints;
    const screenX = portrait ? middle : major;
    const screenY = portrait ? major : middle;
    const screenZ = new THREE.Vector3().crossVectors(screenX, screenY);
    // The basis maps screen axes to molecule axes; its transpose (inverse) does the opposite.
    const rotation = new THREE.Matrix4().makeBasis(screenX, screenY, screenZ).transpose();
    return new THREE.Quaternion().setFromRotationMatrix(rotation).premultiply(VIEW_TILT);
  }

  /**
   * Smallest camera distance at which every atom (with its radius) projects inside the view.
   * For an atom at (x, y, z) seen from distance D, its screen offset is x / (D - z), so we need
   * D ≥ z + (|x| + r) / tan(fov / 2) on both axes.
   */
  private computeFitDistance(rotation: THREE.Quaternion): number {
    const tanVertical = Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW) / 2);
    const tanHorizontal = tanVertical * (this.widthPoints / this.heightPoints);
    const limitX = tanHorizontal * FIT_FILL_HORIZONTAL;
    const limitY = tanVertical * FIT_FILL_VERTICAL;

    const point = new THREE.Vector3();
    let distance = 1;
    for (const index of this.visibleAtoms) {
      this.atomPosition(index, point).applyQuaternion(rotation);
      const radius = this.pickRadius[index];
      distance = Math.max(
        distance,
        point.z + (Math.abs(point.x) + radius) / limitX,
        point.z + (Math.abs(point.y) + radius) / limitY,
        point.z + radius + 1,
      );
    }
    return distance;
  }

  private updateCamera(): void {
    this.camera.aspect = this.widthPoints / this.heightPoints;
    this.camera.near = 0.1;
    this.camera.far = this.baseDistance / MIN_ZOOM + this.boundingRadius * 4;
    this.camera.position.set(this.view.panX, this.view.panY, this.baseDistance / this.view.zoom);
    this.camera.updateProjectionMatrix();
    this.root.quaternion.copy(this.view.rotation);
  }

  setSize(width: number, height: number): void {
    if (width <= 0 || height <= 0) return;
    if (width === this.widthPoints && height === this.heightPoints) return;
    this.widthPoints = width;
    this.heightPoints = height;
    this.renderer.setSize(width, height, false);
    // Re-frame for the new aspect ratio (e.g. portrait -> landscape), keeping the user's zoom.
    this.baseDistance = this.computeFitDistance(this.view.rotation);
    this.updateCamera();
    this.requestRender();
  }

  /** Trackball rotation: dragging rotates the molecule around an axis perpendicular to the drag. */
  rotateBy(dx: number, dy: number): void {
    const distance = Math.hypot(dx, dy);
    if (distance === 0) return;
    const axis = new THREE.Vector3(dy / distance, dx / distance, 0);
    const delta = new THREE.Quaternion().setFromAxisAngle(axis, distance * ROTATION_PER_POINT);
    this.view.rotation.premultiply(delta).normalize();
    this.reset = null;
    this.updateCamera();
    this.requestRender();
  }

  zoomBy(scaleChange: number): void {
    if (!Number.isFinite(scaleChange) || scaleChange <= 0) return;
    this.view.zoom = THREE.MathUtils.clamp(this.view.zoom * scaleChange, MIN_ZOOM, MAX_ZOOM);
    this.reset = null;
    this.updateCamera();
    this.requestRender();
  }

  /** Moves the camera so the molecule follows the fingers (1 point dragged = 1 point moved). */
  panBy(dx: number, dy: number): void {
    const distance = this.baseDistance / this.view.zoom;
    const worldPerPoint = (2 * distance * Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW) / 2)) / this.heightPoints;
    const limit = this.boundingRadius * 1.5;
    this.view.panX = THREE.MathUtils.clamp(this.view.panX - dx * worldPerPoint, -limit, limit);
    this.view.panY = THREE.MathUtils.clamp(this.view.panY + dy * worldPerPoint, -limit, limit);
    this.reset = null;
    this.updateCamera();
    this.requestRender();
  }

  /** Keeps the molecule spinning after a flick, slowing down smoothly. */
  startInertia(velocityX: number, velocityY: number): void {
    if (Math.hypot(velocityX, velocityY) < 150) return;
    this.velocity = { x: velocityX, y: velocityY };
    this.requestRender();
  }

  stopInertia(): void {
    this.velocity = { x: 0, y: 0 };
  }

  resetView(): void {
    this.stopInertia();
    const target = this.homeOrientation();
    // Express the current camera distance relative to the target framing so the zoom
    // animates smoothly instead of jumping when the reference distance changes.
    const currentDistance = this.baseDistance / this.view.zoom;
    this.baseDistance = this.computeFitDistance(target);
    this.reset = {
      from: { ...this.view, rotation: this.view.rotation.clone(), zoom: this.baseDistance / currentDistance },
      to: target,
      elapsed: 0,
    };
    this.requestRender();
  }

  private advanceAnimations(dt: number): boolean {
    let animating = false;

    const speed = Math.hypot(this.velocity.x, this.velocity.y);
    if (speed > 0) {
      if (speed < 20) {
        this.velocity = { x: 0, y: 0 };
      } else {
        this.rotateBy(this.velocity.x * dt, this.velocity.y * dt);
        const decay = Math.exp(-dt * 4);
        this.velocity = { x: this.velocity.x * decay, y: this.velocity.y * decay };
        animating = true;
      }
    }

    const reset = this.reset;
    if (reset) {
      reset.elapsed = Math.min(reset.elapsed + dt, RESET_DURATION);
      const t = reset.elapsed / RESET_DURATION;
      const eased = 1 - (1 - t) ** 3;
      this.view = {
        rotation: reset.from.rotation.clone().slerp(reset.to, eased),
        zoom: THREE.MathUtils.lerp(reset.from.zoom, 1, eased),
        panX: THREE.MathUtils.lerp(reset.from.panX, 0, eased),
        panY: THREE.MathUtils.lerp(reset.from.panY, 0, eased),
      };
      this.updateCamera();
      if (t < 1) animating = true;
      else this.reset = null;
    }

    return animating;
  }

  // -------------------------------------------------------------------------
  // Picking & projection
  // -------------------------------------------------------------------------

  /** Scale factor from world units at depth 1 to screen points. */
  private focalLength(): number {
    return this.heightPoints / 2 / Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW) / 2);
  }

  /** Projects an atom to view coordinates (points, origin top-left). */
  projectAtom(index: number): ScreenPoint {
    this.root.updateMatrixWorld();
    const world = this.atomPosition(index, new THREE.Vector3()).applyMatrix4(this.root.matrixWorld);
    // The camera looks down -Z without rotation, so depth is a simple subtraction.
    const depth = this.camera.position.z - world.z;
    if (depth <= this.camera.near) return { x: 0, y: 0, radius: 0, visible: false };
    const focal = this.focalLength();
    const x = this.widthPoints / 2 + ((world.x - this.camera.position.x) * focal) / depth;
    const y = this.heightPoints / 2 - ((world.y - this.camera.position.y) * focal) / depth;
    const radius = (Math.max(this.displayRadius[index], 0.15) * focal) / depth;
    const visible = x >= 0 && x <= this.widthPoints && y >= 0 && y <= this.heightPoints;
    return { x, y, radius, visible };
  }

  /** Returns the front-most atom under a tap, or `null` if the tap hit empty space. */
  pick(x: number, y: number): number | null {
    this.root.updateMatrixWorld();
    const focal = this.focalLength();
    const world = new THREE.Vector3();

    let directHit: number | null = null;
    let directDepth = Infinity;
    let nearHit: number | null = null;
    let nearGap = TOUCH_SLOP;

    for (const index of this.visibleAtoms) {
      this.atomPosition(index, world).applyMatrix4(this.root.matrixWorld);
      const depth = this.camera.position.z - world.z;
      if (depth <= this.camera.near) continue;
      const sx = this.widthPoints / 2 + ((world.x - this.camera.position.x) * focal) / depth;
      const sy = this.heightPoints / 2 - ((world.y - this.camera.position.y) * focal) / depth;
      const radius = (this.pickRadius[index] * focal) / depth;
      const gap = Math.hypot(sx - x, sy - y) - radius;

      if (gap <= 0) {
        if (depth < directDepth) {
          directDepth = depth;
          directHit = index;
        }
      } else if (gap < nearGap) {
        nearGap = gap;
        nearHit = index;
      }
    }
    return directHit ?? nearHit;
  }

  // -------------------------------------------------------------------------
  // Rendering
  // -------------------------------------------------------------------------

  requestRender(): void {
    if (this.disposed || this.frameHandle !== null) return;
    this.frameHandle = requestAnimationFrame(this.renderFrame);
  }

  private renderFrame = (time: number): void => {
    this.frameHandle = null;
    if (this.disposed || this.capturing) return;
    // Issuing GL commands while backgrounded can get the app killed on iOS.
    if (AppState.currentState === 'background') return;

    const dt = this.lastFrameTime ? Math.min((time - this.lastFrameTime) / 1000, 1 / 20) : 1 / 60;
    const animating = this.advanceAnimations(dt);
    this.lastFrameTime = animating ? time : 0;

    this.renderer.render(this.scene, this.camera);
    this.gl.endFrameEXP();
    this.onFrame?.();

    if (animating) this.requestRender();
  };

  /**
   * Renders the current view into an offscreen framebuffer and saves it as a PNG.
   * Reading an explicit framebuffer gives the same result on iOS and Android, independently
   * of when the on-screen buffer is presented.
   */
  async capture(): Promise<string> {
    if (this.disposed) throw new Error('Renderer was disposed');
    const width = Math.floor(this.widthPoints * this.pixelRatio);
    const height = Math.floor(this.heightPoints * this.pixelRatio);
    const target = new THREE.WebGLRenderTarget(width, height, { depthBuffer: true });

    this.capturing = true;
    try {
      this.renderer.setRenderTarget(target);
      this.renderer.render(this.scene, this.camera);
      const framebuffer = (this.renderer.properties.get(target) as { __webglFramebuffer?: WebGLFramebuffer })
        .__webglFramebuffer;
      if (!framebuffer) throw new Error('Offscreen framebuffer unavailable');

      const snapshot = await GLView.takeSnapshotAsync(this.gl, {
        format: 'png',
        framebuffer,
        rect: { x: 0, y: 0, width, height },
      });
      if (typeof snapshot.uri !== 'string') throw new Error('Snapshot has no file URI');
      return snapshot.uri;
    } finally {
      if (!this.disposed) {
        this.renderer.setRenderTarget(null);
        target.dispose();
        this.capturing = false;
        this.requestRender();
      }
    }
  }

  /** Frees every GPU resource. Must be called when the view unmounts. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.frameHandle !== null) cancelAnimationFrame(this.frameHandle);
    this.frameHandle = null;
    this.onFrame = null;

    this.disposeMesh(this.atomMesh);
    this.disposeMesh(this.bondMesh);
    this.disposeMesh(this.sameElementMesh);
    if (this.haloMesh) this.root.remove(this.haloMesh);
    this.sphereGeometry.dispose();
    this.cylinderGeometry.dispose();
    this.atomMaterial.dispose();
    this.haloMaterial.dispose();
    this.sameElementHaloMaterial.dispose();
    this.renderer.dispose();
  }
}

/**
 * Radius and offsets (Å) of the parallel cylinders used to draw a bond of the given order.
 * Sub-cylinders stay well inside the atom spheres so multiple bonds look clean.
 */
function bondLayout(order: number, radius: number): { radius: number; offsets: number[] } {
  if (order <= 1) return { radius, offsets: [0] };
  const sub = Math.max(radius * (order === 2 ? 0.62 : 0.5), 0.03);
  const step = 2 * sub + Math.max(sub * 0.9, 0.05);
  return order === 2 ? { radius: sub, offsets: [-step / 2, step / 2] } : { radius: sub, offsets: [-step, 0, step] };
}

/**
 * three.js (r163+) refuses any context that is `instanceof WebGLRenderingContext` (WebGL 1).
 * Some expo-gl native builds, including the one inside Expo Go, make their WebGL 2 context
 * inherit from WebGLRenderingContext, so a real OpenGL ES 3.0 context gets rejected.
 * We check WebGL 2 support ourselves (`supportsWebGL2` is set by expo-gl), then hide the
 * WebGL 1 constructor while three.js runs that check. three.js uses it nowhere else.
 */
function createWebGL2Renderer(gl: ExpoWebGLRenderingContext, canvas: HTMLCanvasElement): THREE.WebGLRenderer {
  if (!(gl as ExpoWebGLRenderingContext & { supportsWebGL2?: boolean }).supportsWebGL2) {
    throw new Error('OpenGL ES 3.0 (WebGL 2) is required');
  }

  const scope = globalThis as { WebGLRenderingContext?: unknown };
  const webGL1Constructor = scope.WebGLRenderingContext;
  scope.WebGLRenderingContext = undefined;
  try {
    return new THREE.WebGLRenderer({
      canvas,
      context: gl as unknown as WebGL2RenderingContext,
      antialias: false, // iOS uses native MSAA (GLView msaaSamples)
      powerPreference: 'high-performance',
    });
  } finally {
    scope.WebGLRenderingContext = webGL1Constructor;
  }
}

/**
 * expo-gl only implements the pixelStorei parameters it needs and logs a warning for the
 * others that three.js sets by default. Forward the supported ones, ignore the rest.
 */
function silenceUnsupportedPixelStore(gl: ExpoWebGLRenderingContext): void {
  const original = gl.pixelStorei.bind(gl);
  gl.pixelStorei = (pname: number, param: number | boolean) => {
    if (pname === gl.UNPACK_FLIP_Y_WEBGL || pname === gl.UNPACK_ALIGNMENT) original(pname, param as number);
  };
}
