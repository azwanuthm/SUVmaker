import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const CAMERA_VIEWS = {
  isometrik: { pos: [-5.6, 2.5, 5.2], target: [0, 0.85, 0] },
  depan: { pos: [-6.8, 1.05, 0], target: [0, 0.9, 0] },
  sisi: { pos: [0, 1.05, 7.2], target: [0, 0.9, 0] },
  atas: { pos: [0, 7.8, 0.01], target: [0, 0, 0] },
};

export default function SceneViewport({
  cadResult,
  params,
  viewOptions,
  cameraPreset,
  cameraTrigger,
}) {
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);
  const carGroupRef = useRef(null);
  const guidesGroupRef = useRef(null);

  // Initialize Three.js scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#eef2f7');
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      36,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    camera.position.set(-5.6, 2.5, 5.2);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.target.set(0, 0.85, 0);
    controls.maxPolarAngle = Math.PI / 2 - 0.01;
    controls.minDistance = 2.4;
    controls.maxDistance = 16;
    controlsRef.current = controls;

    // Studio lighting
    const hemi = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.15);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.85);
    keyLight.position.set(-6, 9, 7);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 25;
    keyLight.shadow.camera.left = -4.5;
    keyLight.shadow.camera.right = 4.5;
    keyLight.shadow.camera.top = 4.5;
    keyLight.shadow.camera.bottom = -4.5;
    keyLight.shadow.bias = -0.0004;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.85);
    fillLight.position.set(7, 4, -6);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 0.65);
    rimLight.position.set(4, 6, 6);
    scene.add(rimLight);

    // Subtle ground plane & CAD grid
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.ShadowMaterial({ opacity: 0.16 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const grid = new THREE.GridHelper(16, 32, 0xcbd5e1, 0xdbe3ee);
    grid.position.y = 0.001;
    scene.add(grid);

    const carGroup = new THREE.Group();
    carGroup.scale.setScalar(0.001); // mm -> meters
    scene.add(carGroup);
    carGroupRef.current = carGroup;

    const guidesGroup = new THREE.Group();
    guidesGroup.scale.setScalar(0.001); // mm -> meters
    scene.add(guidesGroup);
    guidesGroupRef.current = guidesGroup;

    let animId;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update autoRotate option
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = Boolean(viewOptions.autoRotate);
      controlsRef.current.autoRotateSpeed = 1.2;
    }
  }, [viewOptions.autoRotate]);

  // Update camera view when preset button is clicked
  useEffect(() => {
    const preset = CAMERA_VIEWS[cameraPreset];
    if (!preset || !cameraRef.current || !controlsRef.current) return;
    cameraRef.current.position.set(...preset.pos);
    controlsRef.current.target.set(...preset.target);
    controlsRef.current.update();
  }, [cameraPreset, cameraTrigger]);

  // Rebuild car meshes whenever CAD geometry or material options change
  useEffect(() => {
    const carGroup = carGroupRef.current;
    if (!carGroup || !cadResult) return;

    while (carGroup.children.length > 0) {
      const child = carGroup.children[0];
      carGroup.remove(child);
      if (child.material) child.material.dispose();
    }

    const isClay = viewOptions.materialMode === 'clay';
    const isWire = viewOptions.materialMode === 'wireframe';

    const bodyMat = isClay
      ? new THREE.MeshStandardMaterial({
          color: '#b87a5e',
          roughness: 0.62,
          metalness: 0.05,
        })
      : new THREE.MeshPhysicalMaterial({
          color: viewOptions.bodyColor || '#2563eb',
          roughness: 0.24,
          metalness: 0.55,
          clearcoat: 0.85,
          clearcoatRoughness: 0.14,
          wireframe: isWire,
        });

    const trimMat = new THREE.MeshStandardMaterial({
      color: isClay ? '#8f5d47' : '#1e293b',
      roughness: 0.78,
      metalness: 0.12,
      wireframe: isWire,
    });

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#0f172a',
      roughness: 0.08,
      metalness: 0.25,
      clearcoat: 1.0,
      transparent: true,
      opacity: isClay ? 0.45 : 0.86,
      wireframe: isWire,
    });

    const accentMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      roughness: 0.25,
      metalness: 0.75,
      wireframe: isWire,
    });

    const tailMat = new THREE.MeshStandardMaterial({
      color: '#dc2626',
      emissive: '#7f1d1d',
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.3,
      wireframe: isWire,
    });

    // Main Body
    const mainMesh = new THREE.Mesh(cadResult.mainBodyGeom, bodyMat);
    mainMesh.castShadow = true;
    mainMesh.receiveShadow = true;
    carGroup.add(mainMesh);

    const addGroup = (geoms, mat) => {
      for (const g of geoms) {
        const m = new THREE.Mesh(g, mat);
        m.castShadow = true;
        m.receiveShadow = true;
        carGroup.add(m);
      }
    };

    addGroup(cadResult.details.bodyAddonGeoms, bodyMat);
    addGroup(cadResult.details.trimGeoms, trimMat);
    addGroup(cadResult.details.glassGeoms, glassMat);
    addGroup(cadResult.details.accentGeoms, accentMat);
    addGroup(cadResult.details.lightRearGeoms, tailMat);
  }, [cadResult, viewOptions.materialMode, viewOptions.bodyColor]);

  // Update ghost wheels, symmetry plane, and off-road guide lines
  useEffect(() => {
    const guidesGroup = guidesGroupRef.current;
    if (!guidesGroup || !cadResult) return;

    while (guidesGroup.children.length > 0) {
      const child = guidesGroup.children[0];
      guidesGroup.remove(child);
      if (child.geometry) child.geometry.dispose();
      if (child.material) child.material.dispose();
    }

    const { L, W, H, xFrontAxle, xRearAxle, archR } = cadResult.evaluator.landmarks;

    // 1. Ghost Wheels (visual reference only, excluded from STEP body export)
    if (viewOptions.showGhostWheels) {
      const tireR = archR * 0.87;
      const tireW = Math.min(285, params.wheelArchDepth * 0.96);
      const tireGeom = new THREE.CylinderGeometry(tireR, tireR, tireW, 32);
      tireGeom.rotateX(Math.PI / 2);

      const rimGeom = new THREE.CylinderGeometry(tireR * 0.62, tireR * 0.62, tireW + 6, 20);
      rimGeom.rotateX(Math.PI / 2);

      const tireMat = new THREE.MeshStandardMaterial({
        color: '#1e293b',
        roughness: 0.85,
        metalness: 0.1,
        transparent: true,
        opacity: 0.82,
      });
      const rimMat = new THREE.MeshStandardMaterial({
        color: '#cbd5e1',
        roughness: 0.3,
        metalness: 0.8,
        transparent: true,
        opacity: 0.88,
      });

      const trackZ = W / 2 - tireW / 2 - 15;
      for (const ax of [xFrontAxle, xRearAxle]) {
        for (const side of [1, -1]) {
          const tMesh = new THREE.Mesh(tireGeom, tireMat);
          tMesh.position.set(ax - L / 2, tireR, side * trackZ);
          tMesh.castShadow = true;
          guidesGroup.add(tMesh);

          const rMesh = new THREE.Mesh(rimGeom, rimMat);
          rMesh.position.set(ax - L / 2, tireR, side * trackZ);
          guidesGroup.add(rMesh);
        }
      }
    }

    // 2. Symmetry Plane (Z = 0)
    if (viewOptions.showSymmetryPlane) {
      const symGeom = new THREE.PlaneGeometry(L + 800, H + 500);
      const symMat = new THREE.MeshBasicMaterial({
        color: '#3b82f6',
        transparent: true,
        opacity: 0.12,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const symMesh = new THREE.Mesh(symGeom, symMat);
      symMesh.position.set(0, (H + 200) / 2, 0);
      guidesGroup.add(symMesh);
    }

    // 3. Off-Road Approach & Departure Angle Guide Lines
    if (viewOptions.showOffroadGuides) {
      const tireR = archR * 0.87;
      const lineMat = new THREE.LineBasicMaterial({ color: '#ef4444' });

      // Front approach line
      const fContactX = xFrontAxle - L / 2 - tireR * 0.25;
      const fNoseY = cadResult.evaluator.getBottomY(0);
      const frontPts = [
        new THREE.Vector3(fContactX, 8, W / 2 + 80),
        new THREE.Vector3(-L / 2 - 40, fNoseY, W / 2 + 80),
      ];
      guidesGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(frontPts), lineMat));

      // Rear departure line
      const rContactX = xRearAxle - L / 2 + tireR * 0.25;
      const rTailY = cadResult.evaluator.getBottomY(L);
      const rearPts = [
        new THREE.Vector3(rContactX, 8, W / 2 + 80),
        new THREE.Vector3(L / 2 + 40, rTailY, W / 2 + 80),
      ];
      guidesGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(rearPts), lineMat));
    }
  }, [cadResult, params, viewOptions]);

  return <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />;
}
