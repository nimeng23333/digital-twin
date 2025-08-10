import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";
import { EXRLoader } from "three/examples/jsm/loaders/EXRLoader";
import { Raycaster } from "three";
import { Radio } from "./components/Radio";
import { KeyController } from "./components/KeyController";
import LoadModels from "./components/LoadModels";
import Map from "./components/Map";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass";
import { HorizontalBlurShader } from "three/examples/jsm/shaders/HorizontalBlurShader";
import { VerticalBlurShader } from "three/examples/jsm/shaders/VerticalBlurShader";
import { CopyShader } from "three/examples/jsm/shaders/CopyShader";

import { Label } from "./components/Label";

// init

let canvasOpacity = 0;
let masterVolume = 0;
let userMasterVolume = 1;

//clock
const clock = new THREE.Clock();
let clockDelta = 0;

// 创建场景
const scene = new THREE.Scene();

const initialview = {
  position: new THREE.Vector3(8.3, 0.8, -0.3),
  target: new THREE.Vector3(-0.2, 0.8, -0.3),
};

//light

const hemiLight = new THREE.HemisphereLight(0xffffff, 0x8d8d8d);
hemiLight.position.set(0, 1000, 0);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 3);
dirLight.position.set(-3000, 1000, -1000);
scene.add(dirLight);

// 环境贴图
let exrLoader = new EXRLoader();
exrLoader.load("/assets/textures/environment/DaySkyHDRI058A_2K-HDR.exr", (envMap) => {
  // 设置球形贴图
  envMap.mapping = THREE.EquirectangularReflectionMapping;
  // 设置环境贴图
  scene.background = envMap;
  scene.environment = envMap;
  glass.envMap = envMap;
  glassdark.envMap = envMap;
});

// 创建相机
const camera = new THREE.PerspectiveCamera(
  60, //视角
  window.innerWidth / window.innerHeight, //宽高比
  0.1, //近平面
  1000 //远平面
);

// 初始化相机位置
// camera.position.set(7, 10, 7);
camera.position.copy(initialview.position);
camera.lookAt(-0.3, 1, -0.2); //默认看0，0，0

// 创建渲染器

const canvas = document.getElementById("canvas");
const ui = document.getElementById("ui-overlay");
const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, logarithmicDepthBuffer: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

//postprocessing
//

/* renderer.autoClear = false;

const renderPass = new RenderPass(scene, camera);
renderPass.clearAlpha = 0;

//

const outputPass = new OutputPass();

const composer1 = new EffectComposer(renderer);
composer1.addPass(renderPass);
composer1.addPass(outputPass);

//

const composer2 = new EffectComposer(renderer);
composer2.addPass(renderPass);
composer2.addPass(outputPass);

// blur

const hBlur = new ShaderPass(HorizontalBlurShader);
hBlur.enabled = true;
hBlur.uniforms.h.value = 3 / window.innerHeight;
const vBlur = new ShaderPass(VerticalBlurShader);
vBlur.enabled = true;
vBlur.uniforms.v.value = 3 / window.innerWidth;

var effectCopy = new ShaderPass(CopyShader);
effectCopy.renderToScreen = true;

composer2.addPass(hBlur);
composer2.addPass(vBlur); */

// 添加相机的轨道控制器
const cameraControl = new OrbitControls(camera, renderer.domElement); //这里监听的是canvas，也可以监听body等各种东西，但监听的东西需要设置宽高
cameraControl.enableDamping = true;
cameraControl.dampingFactor = 0.2;
cameraControl.enablePan = false;
cameraControl.maxPolarAngle = Math.PI / 2; //默认值Math.PI
cameraControl.zoomToCursor = true;
cameraControl.target.copy(initialview.target);

// 材质(在这里定义是为了evnmap)
const glass = new THREE.MeshPhysicalMaterial({
  color: 0xe0ecff,
  metalness: 0,
  roughness: 0,
  ior: 2,
  envMapIntensity: 1,
  transmission: 1, // use material.transmission for glass materials
  specularIntensity: 1,
  specularColor: 0xffffff,
  opacity: 0.8,
  side: THREE.DoubleSide,
  transparent: true,
  depthWrite: false, //关掉深度写入，不然后面的透明物体看不到了
});

const glassdark = new THREE.MeshPhysicalMaterial({
  color: 0x000000,
  metalness: 0,
  roughness: 0,
  ior: 2,
  envMapIntensity: 1,
  transmission: 1, // use material.transmission for glass materials
  specularIntensity: 1,
  specularColor: 0xffffff,
  opacity: 0.5,
  side: THREE.DoubleSide,
  transparent: true,
  depthWrite: false, //关掉深度写入，不然后面的透明物体看不到了
});

// 加载rhino模型
const { waterInstances } = LoadModels(scene, glass, glassdark);

//加载地图
let satellite = true;
const toggleMap = Map(scene, satellite);

//加载标注
// const label = Label({ scene });


//键盘控制
const keyController = new KeyController();

// initAudio
const audioListener = new THREE.AudioListener();
camera.add(audioListener);
const radio = new Radio({
  audioListener: audioListener,
  controller: keyController,
});

// 渲染函数
function animate() {
  requestAnimationFrame(animate);

  //相机orbit
  cameraControl.update();

  //渲染场景
  renderer.render(scene, camera);

  /* 
  //模糊非常影响性能
  renderer.setScissorTest(true);
  
  const halfWidth = window.innerWidth / 3;

  renderer.setScissor(0, 0, halfWidth * 2 , window.innerHeight);
  composer1.render();

  renderer.setScissor(halfWidth * 2 , 0, halfWidth, window.innerHeight);
  composer2.render();

  renderer.setScissorTest(false);
 */

  // 音频
  radio.update();

  //键盘
  keyController.update();

  // fade in
  let delta = clock.getDelta(); // 秒
  clockDelta += delta;

  if (canvasOpacity < 1) {
    //canvas
    canvasOpacity += clockDelta * 0.005;
    canvas.style.opacity = canvasOpacity;
    ui.style.opacity = canvasOpacity;
    masterVolume += clockDelta * 0.005;
  }

  // volume
  if (keyController.key_plus) {
    userMasterVolume = Math.min(userMasterVolume + 0.02, 1);
  }
  if (keyController.key_minus) {
    userMasterVolume = Math.max(userMasterVolume - 0.02, 0);
  }
  if (audioListener) {
    audioListener.setMasterVolume(masterVolume * userMasterVolume);
  }

  //water
  waterInstances.forEach((water) => {
    water.material.uniforms["time"].value += 0.01;
  });

  //label
  // label.material.uniforms.time.value += 0.1
}

animate();

// 监听窗口变化
window.addEventListener("resize", () => {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const aspect = width / height;

  // 重置画布宽高比
  renderer.setSize(width, height);

  // composer1.setSize(width, height);
  // composer2.setSize(width, height);

  // 重置相机宽高比
  camera.aspect = aspect;
  // 更新相机投影矩阵
  camera.updateProjectionMatrix();
});

window.addEventListener(
  "click",
  () => {
    if (radio && audioListener.context.state === "suspended") {
      audioListener.context.resume().then(() => {
        radio.play();
      });
    }
  },
  { once: true }
); // 只监听一次

const btn1 = document.getElementById("overview");
const panel = document.getElementById("panel-container");
let showPanel = false;
const classname = {
  btn : btn1.className,
  panel : panel.className,
}
btn1.addEventListener("click", () => {
  if (showPanel) {
    panel.className = classname.panel;
    btn1.className = classname.btn
  } else {
    panel.className = classname.panel + " show";
    btn1.className = classname.btn + " active"
  }
  showPanel = !showPanel;
});
