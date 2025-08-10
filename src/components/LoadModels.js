import { Rhino3dmLoader } from "three/examples/jsm/loaders/3DMLoader";
import { MeshStandardMaterial, TextureLoader, Vector3, RepeatWrapping } from "three";
import { Water } from "three/examples/jsm/objects/Water";
import * as THREE from "three";

const planeObjects = [];

//loader
const loader = new Rhino3dmLoader();
loader.setLibraryPath("/src/library/rhino3dm/");
const textureLoader = new TextureLoader();

const waterInstances = [];

// 材质定义
const redRockMat = createMaterial(
  {
    map: "redrock/Leather024_1K-PNG_Color.png",
    normalMap: "redrock/Leather024_1K-PNG_NormalGL.png",
    roughness: 0.8,
    metalness: 0,
  },
  textureLoader
);

const redMetalHoleMat = createMaterial(
  {
    map: "metal-hole/SheetMetal002_1K-PNG_Color.png",
    alphaMap: "metal-hole/SheetMetal002_1K-PNG_Opacity.png",
    normalMap: "metal-hole/SheetMetal002_1K-PNG_NormalGL.png",
    transparent: true,
    metalness: 1,
    color: "red",
  },
  textureLoader
);

const grassMat = createMaterial(
  {
    map: "grass/Grass004_1K-PNG_Color.png",
    normalMap: "grass/Grass004_1K-PNG_NormalGL.png",
    aoMap: "grass/Grass004_1K-PNG_AmbientOcclusion.png",
    // roughnessMap: "grass/Grass004_1K-PNG_Roughness.png",
    roughness: 1.0,
  },
  textureLoader
);

const roadMat = createMaterial(
  {
    map: "road/Asphalt015_1K-PNG_Color.png",
    normalMap: "road/Asphalt015_1K-PNG_NormalGL.png",
    // roughnessMap: "road/Asphalt015_1K-PNG_Roughness.png",
    roughness: 1,
    metalness: 0,
  },
  textureLoader
);

const waterNormals = textureLoader.load("assets/textures/water/waternormals.jpg");
waterNormals.wrapS = waterNormals.wrapT = RepeatWrapping;

// const glass = new THREE.MeshPhysicalMaterial({
//   color: 0xe0ecff,
//   metalness: 0,
//   roughness: 0,
//   ior: 1.5, //折射率，玻璃常见值
//   envMapIntensity: 1,
//   transmission: 1, // use material.transmission for glass materials
//   specularIntensity: 1,
//   specularColor: 0xffffff,
//   opacity: 0.8,
//   side: THREE.DoubleSide,
//   transparent: true,
// });

// const glassdark = new THREE.MeshPhysicalMaterial({
//   color: 0x000000,
//   metalness: 0,
//   roughness: 0,
//   ior: 1.5,
//   envMapIntensity: 1,
//   transmission: 1, // use material.transmission for glass materials
//   specularIntensity: 1,
//   specularColor: 0xffffff,
//   opacity: 0.5,
//   side: THREE.DoubleSide,
//   transparent: true,
// });

//不使用玻璃材质，否则掉帧太严重
const glass = new THREE.MeshPhysicalMaterial({
  color: 0xe0ecff,
  metalness: 0,
  roughness: 0.1,
  opacity: 0.5,
  transparent: true,
  side: THREE.DoubleSide,
});

const glassdark = new THREE.MeshPhysicalMaterial({
  color: 0x000000,
  metalness: 0,
  roughness: 0.1,
  opacity: 0.5,
  transparent: true,
  side: THREE.DoubleSide,
});

// 模型
const models = [
  { path: "名人馆-红砂岩.3dm", mat: redRockMat, repeat: [4, 4] },
  { path: "名人馆-红色穿孔板.3dm", mat: redMetalHoleMat, repeat: [10, 20] },
  { path: "名人馆-帷幕.3dm", mat: redRockMat, repeat: [4, 4] },
  { path: "名人馆-绿化.3dm", mat: grassMat, repeat: [10, 2] },
  { path: "名人馆-玻璃.3dm", mat: glass },
  { path: "名人馆-玻璃底座.3dm", mat: glassdark },
  { path: "名人馆-外场地.3dm", mat: roadMat, repeat: [20, 20], move: true },
  { path: "名人馆-楼板.3dm", move: true },
  { path: "名人馆-窗梃.3dm" },
  { path: "名人馆-柱子.3dm" },
  { path: "名人馆-墙.3dm" },
  { path: "名人馆-室内栏杆.3dm" },
  { path: "名人馆.3dm", move: true },
];
const planes = [new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.5)];

function LoadModels(scene) {
  models.forEach(({ path, mat, repeat, move }) => {
    loader.load(
      `/assets/models/${path}`,
      (object) => {
        object.rotateX(-Math.PI * 0.5);
        if (mat && repeat) changeMaterial(object.children, mat, ...repeat);
        else if (mat) object.children.forEach((obj) => (obj.material = mat));

        //添加可双击移动功能
        if (move) {
          for (const obj of object.children) {
            obj.userData.enableDoubleClickToMove = true;
          }
        }

        scene.add(object);
      },
      onProgress,
      onError
    );
  });

  loader.load(
    "/assets/models/名人馆-水.3dm",
    (object) => {
      object.rotateX(-Math.PI * 0.5);
      object.children.forEach((obj) => {
        const water = new Water(obj.geometry, {
          textureWidth: 512,
          textureHeight: 512,
          waterNormals,
          sunDirection: new Vector3(),
          sunColor: 0xffffff,
          waterColor: 0x001e99,
          distortionScale: 0.1,
          fog: scene.fog !== undefined,
        });
        water.rotation.x = -Math.PI / 2;
        waterInstances.push(water);
        scene.add(water);
      });
    },
    onProgress,
    onError
  );

  function update() {
    for (let i = 0; i < planeObjects.length; i++) {
      const plane = planes[i];
      const po = planeObjects[i];
      plane.coplanarPoint(po.position);
      po.lookAt(po.position.x - plane.normal.x, po.position.y - plane.normal.y, po.position.z - plane.normal.z);
    }
  }

  return { waterInstances, update };
}

// 工厂函数：创建材质
function createMaterial({ map, normalMap, alphaMap, aoMap, roughnessMap, metalness = 0, roughness = 1, color, transparent = false }, loader) {
  const toMap = (src, isColor = false) => {
    if (!src) return null;
    const tex = loader.load(`assets/textures/${src}`);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.LinearSRGBColorSpace;
    return tex;
  };

  return new MeshStandardMaterial({
    map: toMap(map, true),
    normalMap: toMap(normalMap),
    alphaMap: toMap(alphaMap),
    aoMap: toMap(aoMap),
    roughnessMap: toMap(roughnessMap),
    roughness,
    metalness,
    color,
    transparent,
    side: THREE.DoubleSide,
  });
}

// 更新材质贴图的重复属性
function changeMaterial(objects, baseMat, u = 1, v = 1) {
  for (const obj of objects) {
    if (!obj.isMesh || !obj.geometry) continue;
    const mat = baseMat.clone();
    ["map", "alphaMap", "aoMap", "roughnessMap", "normalMap"].forEach((key) => {
      if (mat[key]) {
        mat[key] = mat[key].clone();
        mat[key].wrapS = mat[key].wrapT = RepeatWrapping;
        mat[key].repeat.set(u, v);
      }
    });
    obj.material = mat;
  }
}

// 进度 & 错误回调
function onProgress(xhr) {
  // console.log(((xhr.loaded / xhr.total) * 100).toFixed(2) + "% loaded");
}
function onError(error) {
  console.error("加载失败:", error);
}

export default LoadModels;
