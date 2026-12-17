/**
 * useFrame priorities (all <= 0 so React Three Fiber keeps rendering automatically).
 * Lower runs first: physics → ship pose → camera → screen projection → decorations (0).
 */
export const PRIORITY = {
  flight: -40,
  shipPose: -30,
  camera: -20,
  projector: -10,
} as const;
