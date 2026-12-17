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
 * The nebula sky is expensive noise, so it is rendered ONCE into a cube map
 * and used as the scene background (zero per-frame cost).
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
        uTop: c('#0e1446'),
        uHorizon: c('#2a2370'),
        uBottom: c('#0b1038'),
        uBand: c('#9a7dff'),
        uPink: c('#ff5fae'),
        uTeal: c('#21d4e0'),
        uLav: c('#b79bff'),
        uCoral: c('#ff8a66'),
        uBlue: c('#2f6bff'),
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
