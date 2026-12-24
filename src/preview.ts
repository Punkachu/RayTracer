import {
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  RectAreaLightNode,
  type Camera,
  type Scene,
  type WebGPURenderer,
} from 'three/webgpu';
import { RectAreaLightTexturesLib } from 'three/examples/jsm/lights/RectAreaLightTexturesLib.js';
import { HORIZON, LAMP } from './scene';

/**
 * Draws the scene instantly, without tracing rays. An ambient light stands in for bounced light.
 * Everything added here is only in the scene during a preview, so it never changes the ray-traced image.
 */
export function createPreview(renderer: WebGPURenderer, scene: Scene) {
  RectAreaLightNode.setLTC(RectAreaLightTexturesLib.init());

  const lighting = new Group();
  lighting.add(new HemisphereLight(0xffffff, 0x8a8078, 1.2));
  // Area lights are invisible in ordinary rendering, so the lamp needs a shape.
  const lamp = new Mesh(new PlaneGeometry(LAMP.size, LAMP.size), new MeshBasicMaterial({ color: LAMP.color }));
  lamp.material.color.multiplyScalar(LAMP.intensity);
  lamp.position.copy(LAMP.position);
  lamp.rotation.x = Math.PI / 2;
  lighting.add(lamp);

  // Its traced colour, which ordinary lighting would not match.
  const floor = scene.getObjectByName('studio floor') as Mesh;
  const tracedFloor = floor.material;
  const previewFloor = new MeshBasicMaterial({ color: HORIZON });

  // A picture of the room from the chrome sphere, so chrome has something to reflect.
  scene.add(lighting);
  floor.material = previewFloor;
  const room = new PMREMGenerator(renderer).fromScene(scene, 0, 0.1, 20, { position: scene.getObjectByName('chrome')!.position });
  floor.material = tracedFloor;
  scene.remove(lighting);

  return (camera: Camera) => {
    const studio = scene.environment;
    scene.add(lighting);
    floor.material = previewFloor;
    scene.environment = room.texture;
    scene.environmentIntensity = 0.5;
    renderer.render(scene, camera);
    scene.environment = studio;
    floor.material = tracedFloor;
    scene.environmentIntensity = 1;
    scene.remove(lighting);
  };
}
