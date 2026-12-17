import { useThree } from '@react-three/fiber';
import { useLayoutEffect } from 'react';
import {
  BackSide,
  Color,
  CubeCamera,
  HalfFloatType,
  LinearFilter,
  Mesh,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  WebGLCubeRenderTarget,
} from 'three';
import { SKY_FRAG, SKY_VERT } from './shaders';

const c = (hex: string) => ({ value: new Color(hex) });

/**
 * Dark space, rendered ONCE into a cube map and used as the scene background
 * (zero per-frame cost). The stars are a separate layer (Starfield).
 */
export function Sky({ size = 512 }: { size?: number }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);

  useLayoutEffect(() => {
    const rt = new WebGLCubeRenderTarget(size, { type: HalfFloatType, generateMipmaps: false, minFilter: LinearFilter, magFilter: LinearFilter });
    const cubeCam = new CubeCamera(0.1, 100, rt);
    const skyScene = new Scene();
    const mat = new ShaderMaterial({
      uniforms: {
        uTop: c('#030408'),
        uHorizon: c('#070910'),
        uBottom: c('#020306'),
        uBand: c('#0c0e14'),
      },
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      side: BackSide,
      depthWrite: false,
    });
    const geo = new SphereGeometry(10, 96, 48);
    const mesh = new Mesh(geo, mat);
    skyScene.add(mesh);
    cubeCam.update(gl, skyScene);
    geo.dispose();
    mat.dispose();
    const prev = scene.background;
    scene.background = rt.texture;
    return () => {
      scene.background = prev;
      rt.dispose();
    };
  }, [gl, scene, size]);

  return null;
}
