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
import { LAMP } from './scene';

/**
 * Draws the scene instantly, without tracing rays. An ambient light stands in for bounced light.
 * It is only in the scene during a preview, so it never changes the ray-traced image.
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

  // A picture of the room from the chrome sphere, so chrome has something to reflect.
  scene.add(lighting);
  const room = new PMREMGenerator(renderer).fromScene(scene, 0, 0.1, 20, { position: scene.getObjectByName('chrome')!.position });
  scene.remove(lighting);

  return (camera: Camera) => {
    scene.add(lighting);
    scene.environment = room.texture;
    scene.environmentIntensity = 0.5;
    renderer.render(scene, camera);
    scene.environment = null;
    scene.environmentIntensity = 1;
    scene.remove(lighting);
  };
}
