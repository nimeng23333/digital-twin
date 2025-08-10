import * as THREE from "three";
import * as TWEEN from "three/examples/jsm/libs/tween.module";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";
import { EXRLoader } from "three/examples/jsm/loaders/EXRLoader";
import { Radio } from "./components/Radio";
import { KeyController } from "./components/KeyController";
import LoadModels from "./components/LoadModels";
import Map from "./components/Map";
import { initGallery } from "./components/Gallery";
import { initWalking } from "./components/Walk";

import Stats from "three/examples/jsm/libs/stats.module";
import { CSS2DRenderer } from "three/examples/jsm/renderers/CSS2DRenderer";
import { Label } from "./components/Label";

// init

let canvasOpacity = 0;
let masterVolume = 0;
let userMasterVolume = 1;

let mainScene = true;
let animationId = null;

let audioListener, radio;

//clock
const clock = new THREE.Clock();
let clockDelta = 0;

//UI
const ui = document.getElementById("ui-overlay");
ui.style.opacity = 0;
const loading = document.getElementById("loading-ui");
const loadingBar = document.getElementById("loading-progress-bar");
const label = document.getElementById("percent-label");

// 创建场景
const scene = new THREE.Scene();

const views = {
  initial: {
    position: new THREE.Vector3(8.293392663817713, 0.9684970742699351, -0.9550345429690823),
    target: new THREE.Vector3(-0.201778797347881, 0.9684970742699346, -0.6685701553086006),
    rotation: { x: -3.1415926535897913, y: 1.5370882511125965, z: 3.1415926535897913 },
  },
  bird: {
    position: new THREE.Vector3(8.235335122366386, 4.242677609471434, 8.33579619176957),
    target: new THREE.Vector3(-1.109421568848016, -0.15493393637654054, 1.5811852750454813),
    rotation: { x: -0.5781005268685262, y: 0.8510471543550494, z: 0.45612259179335446 },
  },
  site: {
    position: new THREE.Vector3(51.68035481584416, 125.12445197421708, 171.28165081880508),
    target: new THREE.Vector3(51.68035481584321, -18.076599925662254, 10.650816622739168),
    rotation: { x: -0.7280944347375482, y: 4.42448991616426e-15, z: 3.94439593921158e-15 },
  },
  circulation: {
    position: new THREE.Vector3(-0.7385658679348559, 12.961917057364918, 3.8791893506833475),
    target: new THREE.Vector3(-0.7385658679206739, 0.16480295152246077, -0.37822790122314204),
    rotation: { x: -3.1415926535897913, y: 1.5370882511125998, z: 3.1415926535897913 },
  },
  management: {
    position: new THREE.Vector3(8.75597136481374, 2.2207821290902223, 4.520406957422583),
    target: new THREE.Vector3(-0.12654340383555313, 0.6091176667237317, -0.7149313691742281),
    rotation: { x: -0.29863697008735374, y: 1.0181921187492864, z: 0.25626309808956865 },
  },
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
});

// 创建相机
const camera = new THREE.PerspectiveCamera(
  60, //视角
  window.innerWidth / window.innerHeight, //宽高比
  0.1, //近平面
  1000 //远平面
);

// 初始化相机位置
camera.position.copy(views.initial.position);

// 创建渲染器
const canvas = document.getElementById("canvas");
const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, logarithmicDepthBuffer: true, alpha: true, stencil: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// clipping setup
const Empty = Object.freeze([]);
const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.5);
renderer.clippingPlanes = Empty;

//创建CSS2DRenderer渲染器
const css2dRenderer = new CSS2DRenderer();
css2dRenderer.setSize(window.innerWidth, window.innerHeight);
css2dRenderer.domElement.style.position = "absolute";
css2dRenderer.domElement.style.top = "0px";
document.getElementById("css2d-canvas").appendChild(css2dRenderer.domElement);

// 添加相机的轨道控制器
const cameraControl = new OrbitControls(camera, renderer.domElement); //这里监听的是canvas，也可以监听body等各种东西，但监听的东西需要设置宽高
cameraControl.enableDamping = true;
cameraControl.dampingFactor = 0.2;
// cameraControl.enablePan = false;
cameraControl.maxPolarAngle = Math.PI / 2; //默认值Math.PI
cameraControl.zoomToCursor = true;
cameraControl.target.copy(views.initial.target);
cameraControl.maxDistance = 250;

//stats
// 创建性能监视器
// let stats = new Stats();

// // 设置监视器面板，传入面板id（0: fps, 1: ms, 2: mb）
// stats.setMode(0);

// // 设置监视器位置
// stats.domElement.style.position = "absolute";
// stats.domElement.style.left = "0px";
// stats.domElement.style.top = "0px";

//加载地图
let satellite = true;
const toggleMap = Map(scene, satellite);

//加载标注
const { border, positionLabels, animateLabel, roomLabels, entranceSigns } = Label(camera, renderer);
scene.add(positionLabels);
scene.add(roomLabels);
scene.add(entranceSigns);

//键盘控制
const keyController = new KeyController();

//副场景
const { animate: animateGallery, galleryAnimationId } = initGallery();
const galleryCanvas = document.getElementById("gallery-canvas");

// 加载rhino模型
const { waterInstances, update: stencilUpdate } = LoadModels(scene);

//加载漫游动画
const { walkUpdate, exitWalking } = initWalking(scene, renderer, camera, cameraControl);

//UI按钮

const overviewBtn = document.getElementById("overview");
const overviewpanel = document.getElementById("panel-container");
let showOverview = false;
let showManageData = false;

const walkBtn = document.getElementById("walk");
const startBtn = document.getElementById("startWalking");
const pauseBtn = document.getElementById("pauseWalking");
const continueBtn = document.getElementById("continueWalking");
const exitBtn = document.getElementById("exitWalking");

const designBtn = document.getElementById("design");
const galleryBtn = document.getElementById("gallery");
const positionBtn = document.getElementById("postionAnalysis");
const functionBtn = document.getElementById("functionAndCirculation");

const floorsArray = Array.from(document.getElementsByClassName("floorBtn"));
floorsArray.forEach((btn) => {
  btn.style.display = "none";
});

const managementBtn = document.getElementById("managementData");

const manageDataPanel = document.querySelectorAll(".manage-panel");

// 通用函数封装
function switchFunc({ button, swithToMain = true, showPositionLabel = false, cameraView = null, exit = true, showFloorLabel = false }) {
  switchButton(button);

  if (showOverview) {
    if (button === overviewBtn) {
      switchButton();
    }
    overviewpanel.classList.remove("show");
    showOverview = false;
  } else if (button === overviewBtn) {
    overviewpanel.classList.add("show");
    showOverview = true;
  }
  if (showManageData) {
    if (button === managementBtn) {
      switchButton();
    }
    manageDataPanel.forEach((panel) => {
      panel.style.display = "none";
    });

    showManageData = false;
  } else if (button === managementBtn) {
    manageDataPanel.forEach((panel) => {
      panel.style.display = "block";
    });
    showManageData = true;
  }

  switchScene(swithToMain);
  if (exit) {
    exitWalking();
  }
  if (cameraView) {
    new TWEEN.Tween(camera.position)
      .to(cameraView.position, 2000)
      .easing(TWEEN.Easing.Quadratic.Out)
      .onUpdate(() => {
        cameraControl.target = cameraView.target;
      })
      .onComplete(() => {
        camera.rotation.set(cameraView.rotation.x, cameraView.rotation.y, cameraView.rotation.z);
        if (showFloorLabel) {
          showFloor(1);
        }
      })
      .start();
  }
  if (showPositionLabel) {
    scene.add(border);
    positionLabels.children.forEach((tag) => {
      tag.element.classList.add("visible");
    });
  } else {
    scene.remove(border);
    positionLabels.children.forEach((tag) => {
      tag.element.classList.remove("visible");
    });
  }

  if (showFloorLabel) {
    floorsArray.forEach((btn) => {
      btn.style.display = "block";
    });
    renderer.clippingPlanes = [plane];
    floorsArray[1].classList.add("active");
    plane.constant = 0.5;
  } else {
    floorsArray.forEach((btn) => {
      btn.style.display = "none";
    });
    renderer.clippingPlanes = Empty;
    hideAllRooms();
  }
}

// overview
overviewBtn.addEventListener("click", () => {
  switchFunc({ button: overviewBtn, cameraView: showOverview ? views.initial : views.bird });
});

// walk
walkBtn.addEventListener("click", () => {
  switchFunc({ button: walkBtn, exit: false });
});

startBtn.addEventListener("click", () => {
  switchFunc({ button: walkBtn, exit: false });
});

// design
designBtn.addEventListener("click", () => {
  switchFunc({ button: designBtn });
});

// gallery
galleryBtn.addEventListener("click", () => {
  switchFunc({ button: designBtn, swithToMain: false });
});

// positionAnalysis
positionBtn.addEventListener("click", () => {
  switchFunc({ button: designBtn, cameraView: views.site, showPositionLabel: true });
});

// functionAndCirculation

functionBtn.addEventListener("click", () => {
  switchFunc({ button: designBtn, cameraView: views.circulation, showFloorLabel: true });
});

const constants = [0, 0.5, 1, 1.5, 1.9, 2.3];

floorsArray.forEach((btn, i) => {
  btn.addEventListener("click", () => {
    floorsArray.forEach((bt) => {
      if (bt === btn) {
        bt.classList.add("active");
      } else {
        bt.classList.remove("active");
      }
    });
    hideAllRooms();

    new TWEEN.Tween(plane)
      .to({ constant: constants[i] }, 500)
      .easing(TWEEN.Easing.Quadratic.Out)
      .onComplete(() => {
        showFloor(i);
      })
      .start();

    new TWEEN.Tween(camera.position)
      .to(views.circulation.position, 500)
      .easing(TWEEN.Easing.Quadratic.Out)
      .onUpdate(() => {
        cameraControl.target = views.circulation.target;
        camera.rotation.set(-3.1415926535897913, 1.5370882511125998, 3.1415926535897913);
      })
      .start();
  });
});

function hideAllRooms() {
  roomLabels.children.forEach((group) => {
    group.children.forEach((label) => {
      label.element.classList.remove("visible");
    });
  });
  entranceSigns.children.forEach((label) => {
    label.element.classList.remove("visible");
  });
}

function showFloor(i) {
  roomLabels.children[i].children.forEach((label) => {
    label.element.classList.add("visible");
  });
  if (i === 1) {
    entranceSigns.children.forEach((label) => {
      label.element.classList.add("visible");
    });
  }
}

// management
managementBtn.addEventListener("click", () => {
  switchFunc({ button: managementBtn, cameraView: views.management });
});

const hoverBtns = [
  overviewBtn,
  walkBtn,
  designBtn,
  galleryBtn,
  positionBtn,
  functionBtn,
  managementBtn,
  startBtn,
  pauseBtn,
  continueBtn,
  exitBtn,
  ...floorsArray,
];

//切换场景
function switchScene(swithToMain) {
  if (mainScene === swithToMain) return;
  if (mainScene) {
    mainScene = false;
    progress.style.display = "flex";
    cancelAnimationFrame(animationId);
    canvas.style.display = "none";
    galleryCanvas.style.display = "block";
    animateGallery();
  } else {
    mainScene = true;
    progress.style.display = "none";
    cancelAnimationFrame(galleryAnimationId);
    canvas.style.display = "block";
    galleryCanvas.style.display = "none";
    animateMainScene();
  }
}

//切换active按钮
function switchButton(button) {
  hoverBtns.forEach((btn) => {
    if (btn === button) {
      btn.classList.add("active");
    } else {
      btn.classList.remove("active");
    }
  });
}

// 渲染函数
function animateMainScene() {
  animationId = requestAnimationFrame(animateMainScene);

  //相机orbit
  cameraControl.update();

  //渲染场景
  renderer.render(scene, camera);
  css2dRenderer.render(scene, camera);

  // 音频
  radio.update();

  //键盘
  keyController.update();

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

  //stencil
  stencilUpdate();

  //npc
  walkUpdate();

  //label
  animateLabel();

  //stats
  // stats.update();
}

function fadeInAnimation() {
  // fade in
  let delta = clock.getDelta(); // 秒
  clockDelta += delta;

  if (canvasOpacity < 1) {
    requestAnimationFrame(fadeInAnimation);
    canvasOpacity += clockDelta * 0.01;
    canvas.style.opacity = canvasOpacity;
    ui.style.opacity = canvasOpacity;
    masterVolume += clockDelta * 0.01;
  } else {
    //fadein完成后添加按钮hover音效
    const hoverSound = new Audio("assets/sound/hover.mp3");
    hoverSound.volume = 0.05;

    hoverBtns.forEach((btn) => {
      btn.addEventListener("mouseenter", () => {
        hoverSound.currentTime = 0;
        hoverSound.play();
      });
    });

    //fadein加载完成后修改按钮cursor
    const btns = document.querySelectorAll("button");
    btns.forEach((btn) => (btn.style.cursor = "pointer"));
  }
}

//加载完资源管理

THREE.DefaultLoadingManager.onStart = function (url, itemsLoaded, itemsTotal) {
  // console.log("Started loading file: " + url + ".\nLoaded " + itemsLoaded + " of " + itemsTotal + " files.");
};

THREE.DefaultLoadingManager.onLoad = function () {
  console.log("Loading Complete!");
  loading.style.opacity = "0";

  //initAudio
  if (!radio) {
    audioListener = new THREE.AudioListener();
    camera.add(audioListener);
    radio = new Radio({
      audioListener: audioListener,
      controller: keyController,
    });
  }

  //加载完成后启动场景动画
  fadeInAnimation();
  animateMainScene();
};

THREE.DefaultLoadingManager.onProgress = function (url, itemsLoaded, itemsTotal) {
  const percent = ((itemsLoaded / itemsTotal) * 100).toFixed(1) + "%";
  loadingBar.style.width = percent;
  label.innerHTML = percent;
  // console.log("Loading file: " + url + ".\nLoaded " + itemsLoaded + " of " + itemsTotal + " files.");
};

THREE.DefaultLoadingManager.onError = function (url) {
  console.log("There was an error loading " + url);
};

// 监听窗口变化
window.addEventListener("resize", () => {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const aspect = width / height;

  // 重置画布宽高比
  renderer.setSize(width, height);
  css2dRenderer.setSize(width, height);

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

// 将监视器添加到页面中
// document.body.appendChild(stats.domElement);

//双击后相机移动到点击的位置
function onDbClick(event) {
  event.preventDefault();
  const vector = new THREE.Vector3(); //三维坐标对象
  vector.set(
    (event.clientX / window.innerWidth) * 2 - 1, // 将屏幕 X 坐标转换为 WebGL 的 -1 到 1 范围
    -(event.clientY / window.innerHeight) * 2 + 1, // 将屏幕 Y 坐标转换为 WebGL 的 -1 到 1 范围（Y 值需要取反）
    0.5
  );
  vector.unproject(camera); // 将标准化设备坐标转换为世界坐标

  // 创建raycaster，从相机位置发射到点击位置
  const raycaster = new THREE.Raycaster(
    camera.position,
    vector.sub(camera.position).normalize() // 计算从相机到点击点的方向向量并归一化
  );

  const intersects = raycaster.intersectObjects(scene.children);

  if (intersects.length > 0) {
    const selected = intersects[0]; //取第一个物体
    if (!selected.object.userData.enableDoubleClickToMove) return;
    const target = selected.point; // 获取交点的世界坐标

    //计算当前相机的观察方向（target 是 OrbitControls 的目标点）
    const viewDirection = new THREE.Vector3().subVectors(cameraControl.target, camera.position).normalize();

    // 相机飞行到点击位置附近
    const offset = new THREE.Vector3(0, 0.15, 0); // 保持距离偏移
    const targetPosition = target.clone().add(offset);

    //计算新的orbitControl的target位置（根据target和viewDirection算出来）使相机保持原来的视角方向
    const targetLookAt = new THREE.Vector3().addVectors(targetPosition, viewDirection.clone());
    targetLookAt.y = targetPosition.y; //优化了一下相机俯视情况飞下来的视角问题

    new TWEEN.Tween(camera.position)
      .to({ x: targetPosition.x, y: targetPosition.y, z: targetPosition.z }, 1000)
      .easing(TWEEN.Easing.Quadratic.Out)
      .onUpdate(() => {
        cameraControl.target = targetLookAt; // 更新 OrbitControls 的目标点，以保持视角一致
      })
      .start();
  }
}
window.addEventListener("dblclick", onDbClick, false);

//检查点击的位置
function onDocumentMouseDown(event) {
  event.preventDefault();
  const vector = new THREE.Vector3(); //三维坐标对象
  vector.set((event.clientX / window.innerWidth) * 2 - 1, -(event.clientY / window.innerHeight) * 2 + 1, 0.5);
  vector.unproject(camera);
  const raycaster = new THREE.Raycaster(camera.position, vector.sub(camera.position).normalize());
  const intersects = raycaster.intersectObjects(scene.children);
  if (intersects.length > 0) {
    const selected = intersects[0]; //取第一个物体
    console.log("坐标:", [selected.point.x, selected.point.y, selected.point.z]);
  }
}
// window.addEventListener("click", onDocumentMouseDown, false);
