"use client";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { Suspense, useRef } from "react";
import { Box3, Vector3, type Group } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

function Spin({ children }: { children: React.ReactNode }) {
  const g = useRef<Group>(null);
  useFrame((_, d) => { if (g.current) g.current.rotation.y += d * 0.45; });
  return <group ref={g}>{children}</group>;
}
function Bottle() {
  return (<group position={[0, -0.35, 0]}>
    <mesh><cylinderGeometry args={[0.62, 0.62, 1.7, 48]} /><meshPhysicalMaterial color="#e8b4ae" roughness={0.12} transmission={0.55} thickness={0.8} /></mesh>
    <mesh position={[0, 0.98, 0]}><cylinderGeometry args={[0.3, 0.34, 0.28, 32]} /><meshStandardMaterial color="#c8a472" metalness={0.9} roughness={0.25} /></mesh>
    <mesh position={[0, 1.4, 0]}><cylinderGeometry args={[0.38, 0.38, 0.55, 32]} /><meshStandardMaterial color="#5a1830" roughness={0.35} /></mesh>
  </group>);
}
function Model({ url }: { url: string }) {
  const gltf = useLoader(GLTFLoader, url);
  const box = new Box3().setFromObject(gltf.scene);
  const scale = 2.4 / Math.max(...box.getSize(new Vector3()).toArray(), 0.001);
  const c = box.getCenter(new Vector3()).multiplyScalar(-scale);
  return <primitive object={gltf.scene} scale={scale} position={c} />;
}
export default function Scene({ model }: { model?: string }) {
  return (
    <Canvas camera={{ position: [0, 0.4, 4.4], fov: 40 }} dpr={[1, 1.75]} aria-label="Interactive 3D preview">
      <ambientLight intensity={1.1} /><directionalLight position={[3, 4, 5]} intensity={2.2} /><directionalLight position={[-4, 1, -2]} intensity={0.8} color="#f6ded8" />
      <Suspense fallback={null}><Spin>{model ? <Model url={model} /> : <Bottle />}</Spin></Suspense>
    </Canvas>
  );
}
