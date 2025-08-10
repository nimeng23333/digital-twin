import * as THREE from "three";
import * as TWEEN from "three/examples/jsm/libs/tween.module";
import { PathGeometry, PathPointList } from "three.path";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import { PositionalAudio } from "three";

// 全局变量
let npcMixer, npc, walkAction, standAction, roadTexture;
let pathCurve, pathToShow;
let walkDuration = 10; //走完时间，秒
let elapsedTime = 0;
let currentTween;

let pointArr = [],
  points = [];
let pathPoints = null;

// 状态变量
let isWalking = false;
let isWalkingPaused = false;
let isShowingWalkingPath = false;

const clock = new THREE.Clock();

// 按钮
const startBtn = document.getElementById("startWalking");
const pauseBtn = document.getElementById("pauseWalking");
const continueBtn = document.getElementById("continueWalking");
const exitBtn = document.getElementById("exitWalking");
const walkBtn = document.getElementById("walk");

export function initWalking(scene, renderer, camera, orbitControls) {
  startBtn.addEventListener("click", startWalking);
  pauseBtn.addEventListener("click", pauseWalking);
  continueBtn.addEventListener("click", continueWalking);
  exitBtn.addEventListener("click", exitWalking);

  pauseBtn.style.display = "none";
  continueBtn.style.display = "none";
  exitBtn.style.display = "none";

  // 动画循环
  function walkUpdate() {
    const delta = clock.getDelta();

    // 更新Tween动画
    if (TWEEN) TWEEN.update();

    // 更新动画混合器
    if (npcMixer) npcMixer.update(delta);

    // 如果正在漫游且未暂停，更新NPC位置和相机
    if (isWalking && !isWalkingPaused) {
      updateNPCPosition(delta);
      updateCameraBehindNPC();
    }

    // 更新材质贴图
    if (roadTexture) roadTexture.offset.y += 0.01;
  }

  // 开始漫游
  function startWalking() {
    if (isShowingWalkingPath || isWalking) return;

    pauseBtn.style.display = "flex";
    exitBtn.style.display = "flex";

    // 初始化路径点
    initPathPoints();

    // 渲染路径
    renderPath();

    // 加载NPC模型
    loadNPC(() => {
      // 隐藏NPC，展示
      npc.visible = false;
      npc.scale.set(0.1, 0.1, 0.1);
      // 展示
      showWalkingPath(() => {
        // 设置NPC位置
        npc.position.copy(points[0]);

        // 显示NPC
        npc.visible = true;

        // 重置时间
        elapsedTime = 0;
        walkDuration = pathCurve.getLength() / 0.6; // 设置运动速度：0.6单位/秒

        // 初始视角飞入
        updateCameraBehindNPC(true, () => {
          //切换动作
          fadeAction(standAction, walkAction);

          // 更新状态
          isWalking = true;
          isWalkingPaused = false;
        });
      });
    });
  }

  // 暂停漫游
  function pauseWalking() {
    continueBtn.style.display = "flex";
    pauseBtn.style.display = "none";

    isWalkingPaused = true;

    if (isShowingWalkingPath) {
      currentTween.pause();
      return;
    }

    // 停止行走动画，切换为站立
    fadeAction(walkAction, standAction);
  }

  // 继续漫游
  function continueWalking() {
    continueBtn.style.display = "none";
    pauseBtn.style.display = "flex";

    if (isShowingWalkingPath) {
      currentTween.resume();
      isWalkingPaused = false;
      return;
    }

    updateCameraBehindNPC(true, () => {
      // 更新状态
      isWalkingPaused = false;

      // 切换回行走动画
      fadeAction(standAction, walkAction);
    });
  }

  // 退出漫游
  function exitWalking() {
    walkBtn.classList.remove("active");

    if (isShowingWalkingPath) {
      currentTween.stop();
    }

    pauseBtn.style.display = "none";
    continueBtn.style.display = "none";
    exitBtn.style.display = "none";

    // 销毁漫游资源
    if (pathToShow) {
      scene.remove(pathToShow);
      pathToShow = null;
    }

    if (npc) {
      // 动画处理
      standAction && npcMixer && npcMixer.uncacheClip(standAction);
      standAction && npcMixer && npcMixer.uncacheAction(standAction, npc);
      walkAction && npcMixer && npcMixer.uncacheClip(walkAction);
      walkAction && npcMixer && npcMixer.uncacheAction(walkAction, npc);
      npcMixer && npcMixer.uncacheRoot(npc);

      scene.remove(npc);
      npc = null;
    }

    // 还原标志位
    isWalking = false;
    isWalkingPaused = false;
    isShowingWalkingPath = false;
  }

  // 初始化路径点
  function initPathPoints() {
    // 定义路径点
    pointArr = [
      [7.184036613682666, 0.10834100200960789, 0.758261053881157],
      [3.6897508351884216, 0.2405132177625301, 0.8058660290955141],
      [2.0612820141094375, 0.24699006974697096, 0.7568678292085239],
      [2.297283772849566, 0.2469900697469712, -0.35447375392043395],
      [-0.6486264561303117, 0.2469900697469712, -0.4088441102478602],
      [-0.5379908283407877, 0.24699006974697116, -0.1172958387172274],
      [-0.14740154893134783, 0.24699006974697116, -0.07968895531052808],
      [0.8344565269970987, 0.786546521078265, -0.08616128053703989],
      [1.7438039417156241, 0.8369903564453125, -0.05883847060986611],
      [1.6531201852963708, 0.8369903564453128, -1.5563636232343427],
    ];

    points = [];
    for (let i = 0; i < pointArr.length; i++) {
      points.push(new THREE.Vector3(pointArr[i][0], pointArr[i][1] + 0.01, pointArr[i][2]));
    }

    pathCurve = new THREE.CatmullRomCurve3(points, false, "catmullrom", 0);
  }

  // 渲染路径
  function renderPath() {
    // 移除旧路径
    if (pathToShow) {
      scene.remove(pathToShow);
    }
    // 箭头的png作为材质
    const textureLoader = new THREE.TextureLoader();

    roadTexture = textureLoader.load("/assets/textures/arrow/arrow-down-sign-to-navigate.png");
    roadTexture.rotation = Math.PI / 2;
    roadTexture.center.set(0.5, 0.5);

    // 贴图在水平方向上允许重复
    roadTexture.wrapT = THREE.RepeatWrapping;

    // 向异性
    roadTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const material = new THREE.MeshPhongMaterial({
      map: roadTexture,
      color: "red",
      transparent: true,
      depthWrite: false,
      //   blending: THREE.AdditiveBlending, //明亮区域增强，黑色变透明，适合发光粒子系统（像星星、激光、魔法）霓虹灯光、炫酷HUD界面、漏光效果或能量爆发
    });

    // 确定一个向上的向量
    const up = new THREE.Vector3(0, 1, 0);

    // 创建路径点的集合
    pathPoints = new PathPointList();

    // 设置集合属性
    pathPoints.set(pathCurve.getPoints(1000), 0.5, 2, up, false);

    // 创建路径几何体
    const geometry = new PathGeometry();
    // 更新几何体的属性
    geometry.update(pathPoints, {
      width: 0.1,
      arrow: false,
    });

    // 创建路径的网格模型
    pathToShow = new THREE.Mesh(geometry, material);

    // 添加到场景
    scene.add(pathToShow);
  }

  // 加载NPC模型
  function loadNPC(callback) {
    const gltfLoader = new GLTFLoader();
    gltfLoader.load("/assets/models/character/Xbot.glb", function (gltf) {
      npc = gltf.scene;
      scene.add(npc);

      npc.traverse(function (object) {
        if (object.isMesh) object.castShadow = true;
      });

      npcMixer = new THREE.AnimationMixer(npc);

      //截取动画
      standAction = npcMixer.clipAction(gltf.animations.find((a) => a.name === "idle"));
      walkAction = npcMixer.clipAction(gltf.animations.find((a) => a.name === "walk"));

      standAction.setEffectiveWeight(1.0);
      walkAction.setEffectiveWeight(1.0);

      standAction.setLoop(THREE.LoopRepeat);
      walkAction.setLoop(THREE.LoopRepeat);

      standAction.play();
      callback && callback();
    });
  }

  // 展示路径全貌
  function showWalkingPath(callback) {
    isShowingWalkingPath = true;

    // 模拟相机移动
    const positions = [
      new THREE.Vector3(12, 5.5, 0),
      new THREE.Vector3(10, 5.5, 7.5),
      new THREE.Vector3(-1.76, 4.5, 9.5),
      new THREE.Vector3(-10.5, 1.5, -0.5),
      new THREE.Vector3(0.5, 7.3, -10.8),
      new THREE.Vector3(10.5, 5, -11.5),
    ];

    let index = 0;

    function flyToNext() {
      if (index === positions.length) {
        isShowingWalkingPath = false;
        TWEEN.removeAll(); // 移除所有当前运行的 tween
        callback && callback();
        return;
      }

      const target = positions[index];
      currentTween = new TWEEN.Tween(camera.position)
        .to(target, 2000)
        .easing(TWEEN.Easing.Quadratic.Out)
        .onUpdate(() => {
          orbitControls.target = pathCurve.getPoint(0.5);
        })
        .onComplete(flyToNext)
        .start();
      index++;
    }

    flyToNext();
  }

  // 更新NPC位置
  function updateNPCPosition(delta) {
    // 更新时间
    elapsedTime += delta;
    let t = elapsedTime / walkDuration;

    // 若到达终点
    if (t >= 1) {
      t = 1;
      exitWalking();
      return;
    }

    // 取当前点和注视点
    const npcPoint = pathCurve.getPointAt(t);
    const eyePoint = pathCurve.getPointAt(Math.min(t + 0.01, 1));

    npc.position.copy(npcPoint);
    npc.lookAt(eyePoint.x, eyePoint.y, eyePoint.z);
  }

  // 更新相机位置
  function updateCameraBehindNPC(fly = false, callback) {
    if (!npc) return;

    // 计算目标位置（NPC后方）
    const offset = new THREE.Vector3(0, 0.4, -1);
    // 转换为相对NPC世界矩阵的坐标

    // npc.matrixWorld 可能在刚加载完模型时还没有准备好。
    // npc.updateMatrixWorld(true)，确保矩阵是最新的，否则会导致showPath后的第一个updateCameraBehindeNPC位置不对，会闪现。
    npc.updateMatrixWorld(true);
    const targetCameraPosition = offset.applyMatrix4(npc.matrixWorld);

    if (fly) {
      // 平滑移动相机
      const tween = new TWEEN.Tween(camera.position)
        .to(targetCameraPosition, 1000)
        .easing(TWEEN.Easing.Quadratic.Out)
        .onUpdate(() => {
          // 更新控制器的目标为NPC的位置
          const walkerPosition = npc.position.clone();

          orbitControls.target = new THREE.Vector3(walkerPosition.x, walkerPosition.y + 0.18, walkerPosition.z);
        })
        .onComplete(() => {
          callback && callback();
        })
        .start();
    } else {
      // 不使用TWEEN
      camera.position.set(targetCameraPosition.x, targetCameraPosition.y, targetCameraPosition.z);

      // 更新控制器的目标为NPC的位置
      const walkerPosition = npc.position.clone();

      orbitControls.target = new THREE.Vector3(walkerPosition.x, walkerPosition.y + 0.18, walkerPosition.z);

      callback && callback();
    }
  }

  // 切换动作
  function fadeAction(curAction, newAction) {
    // 淡出当前动画
    curAction && curAction.fadeOut && curAction.fadeOut(0.3);

    // 重置并淡入新的动画
    newAction.reset();
    newAction.setEffectiveWeight(1);
    newAction.play();
    newAction.fadeIn(0.3);
  }

  return { walkUpdate, exitWalking };
}
