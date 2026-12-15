// Only the parts of three.js the scene uses, plus RoundedBoxGeometry from the examples (tree-shaken by esbuild).
export {
  Scene, Color, Fog, PerspectiveCamera, WebGLRenderer, HemisphereLight, DirectionalLight, Group, Mesh,
  PlaneGeometry, BoxGeometry, CylinderGeometry, RingGeometry, BufferGeometry, Float32BufferAttribute,
  MeshStandardMaterial, MeshBasicMaterial, InstancedMesh, Object3D, Vector3, CanvasTexture, SRGBColorSpace,
  DoubleSide, REVISION,
} from "three";
export { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
