import {
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  RectAreaLightNode,
  Vector3,
  type Camera,
  type RenderTarget,
  type WebGPURenderer,
} from 'three/webgpu';
import { RectAreaLightTexturesLib } from 'three/examples/jsm/lights/RectAreaLightTexturesLib.js';
import { HORIZON, type Stage } from './stage';

/**
 * Draws the scene instantly, without tracing rays. An ambient light stands in for bounced light.
 * Everything added here is only in the scene during a preview, so it never changes the ray-traced image.
 */
export function createPreview(renderer: WebGPURenderer, stage: Stage) {
  const { scene, floor, lamp } = stage;
  RectAreaLightNode.setLTC(RectAreaLightTexturesLib.init());

  const lighting = new Group();
  lighting.add(new HemisphereLight(0xffffff, 0x8a8078, 1.2));
  // Area lights are invisible in ordinary rendering, so the lamp needs a shape.
  const bulb = new Mesh(new PlaneGeometry(lamp.width, lamp.height), new MeshBasicMaterial());
  bulb.position.copy(lamp.position);
  bulb.rotation.x = Math.PI / 2;
  lighting.add(bulb);

  // Its traced colour, which ordinary lighting would not match.
  const tracedFloor = floor.material;
  const previewFloor = new MeshBasicMaterial({ color: HORIZON });

  const dress = (draw: () => void) => {
    const { environment, environmentIntensity } = scene;
    bulb.material.color.copy(lamp.color).multiplyScalar(lamp.intensity);
    floor.material = previewFloor;
    scene.add(lighting);
    draw();
    scene.remove(lighting);
    floor.material = tracedFloor;
    scene.environment = environment;
    scene.environmentIntensity = environmentIntensity;
  };

  const generator = new PMREMGenerator(renderer);
  let room: RenderTarget | undefined;

  return {
    /** Takes the picture of the room that chrome reflects. */
    reflect() {
      dress(() => {
        const position = stage.centerOf(({ material }) => material === 'chrome') ?? new Vector3(0, 1.5, 0);
        const next = generator.fromScene(scene, 0, 0.1, 20, { position });
        room?.dispose();
        room = next;
      });
    },
    draw(camera: Camera) {
      dress(() => {
        scene.environment = room?.texture ?? null;
        scene.environmentIntensity = 0.5;
        renderer.render(scene, camera);
      });
    },
  };
}
