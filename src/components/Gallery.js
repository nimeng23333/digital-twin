import * as THREE from "three";
import * as TWEEN from "three/examples/jsm/libs/tween.module";

export function initGallery() {
  //vite脚手架下
  // 自动导入 src/images 下的所有图片
  // 在 Vite 中，import.meta.glob 并不能直接读取 public 文件夹里的资源，因为 Vite 是为编译阶段服务的，而 public/ 是在打包时直接复制到最终输出目录，不参与模块解析。
  // 正确做法是：把图片放到 src/assets/images 里
  const imageModules = import.meta.glob("../compressedImages/*.jpg", { eager: true });

  const imagePaths = Object.values(imageModules).map((mod) => mod.default || mod);

  let scene, camera, renderer, group, tiltWrapper, raycaster;
  let picwidth,
    picHeight,
    picGap = 0;
  let winWidth, winHeight;
  let currentIndex = -1;
  let dots;
  let animationId = null;

  //滚轮节流
  let lastScrollTime = 0;
  const scrollDelay = 300; // 设置滚轮触发间隔（毫秒）

  // 将鼠标坐标用向量保存
  const pointer = new THREE.Vector2();

  //图片彩色灰度过渡shader
  const crossFadeShader = {
    uniforms: {
      texture1: { value: null }, // 灰度
      texture2: { value: null }, // 彩色
      mixRatio: { value: 0.0 }, // 混合因子
    },
    vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
    fragmentShader: `
    uniform sampler2D texture1;
    uniform sampler2D texture2;
    uniform float mixRatio;
    varying vec2 vUv;

    void main() {
      vec4 gray = texture2D(texture1, vUv);
      vec4 color = texture2D(texture2, vUv);
      gl_FragColor = mix(gray, color, mixRatio);
    }
  `,
  };

  // 初始化场景
  function init() {
    winHeight = window.innerHeight;
    winWidth = window.innerWidth;
    picHeight = Math.round((winHeight / 3) * 2);
    picGap = winWidth / 50;

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(70, winWidth / winHeight, 1, 5000);
    camera.position.z = 1000;

    const canvas = document.getElementById("gallery-canvas");
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    renderer.setSize(winWidth, winHeight);
    document.body.appendChild(renderer.domElement);

    group = new THREE.Group();
    tiltWrapper = new THREE.Group();

    // 创建射线
    raycaster = new THREE.Raycaster();

    loadImages();

    //事件监听
    canvas.addEventListener("mousemove", onPointerMove);
    canvas.addEventListener("click", onClick);
    canvas.addEventListener("wheel", onWheel);
    window.addEventListener("resize", windowResize);

    createProgressDots();
  }

  // 加载图片
  const loader = new THREE.TextureLoader();

  function loadImages() {
    let loadedCount = 0;

    imagePaths.forEach((src, i) => {
      loader.load(src, (texture) => {
        // 创建灰度纹理
        const grayCanvas = toGrayscale(texture.image);
        const grayTexture = new THREE.CanvasTexture(grayCanvas); //从Canvas元素中创建纹理贴图。
        //用 CanvasTexture 的好处是可以动态地更新内容，比如实时生成灰度图、绘制文字、甚至从视频流中提取帧画面。

        const picAspect = texture.image.width / texture.image.height;
        picwidth = picHeight * picAspect;

        const geometry = new THREE.PlaneGeometry(picwidth, picHeight);

        const material = new THREE.ShaderMaterial({
          ...crossFadeShader,
          uniforms: {
            texture1: { value: grayTexture },
            texture2: { value: texture },
            mixRatio: { value: 0.0 },
          },
        });

        const mesh = new THREE.Mesh(geometry, material);

        mesh.userData.index = i;
        mesh.userData.bgColor = getBgColor(texture.image);

        mesh.userData.aspect = picAspect;
        group.add(mesh);

        loadedCount++;
        if (loadedCount === imagePaths.length) {
          tiltWrapper.add(group);
          scene.add(tiltWrapper);

          //排序并设置positionX
          let prev = 0;
          group.children.sort((a, b) => a.userData.index - b.userData.index);
          group.children.forEach((mesh) => {
            mesh.position.x = prev + picGap + mesh.geometry.parameters.width / 2; // 当前中心点
            mesh.userData.posX = -mesh.position.x;
            prev = mesh.position.x + mesh.geometry.parameters.width / 2;
          });
          switchImg(0);
          updateDot(0);
        }
      });
    });
  }

  function onPointerMove(event) {
    // 鼠标倾斜控制
    const tiltX = (event.clientX / window.innerWidth - 0.5) * 0.02;
    const tiltY = (event.clientY / window.innerHeight - 0.5) * 0.02;
    tiltWrapper.rotation.y = tiltX;
    tiltWrapper.rotation.x = tiltY;

    //鼠标移动及坐标转化为x:-1到1 y:-1到1
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;

    //通过摄像机和鼠标位置更新射线
    raycaster.setFromCamera(pointer, camera);

    //计算物体和射线的焦点
    const intersects = raycaster.intersectObjects(group.children);
    // 手动设置鼠标形状
    if (intersects.length > 0 && intersects[0].object.userData.index !== currentIndex) {
      document.body.style.cursor = "pointer";
    } else {
      document.body.style.cursor = "default";
    }
  }

  function onClick() {
    const intersects = raycaster.intersectObjects(group.children);

    if (intersects.length > 0) {
      const index = intersects[0].object.userData.index;

      switchImg(index);
      //更换indicator
      updateDot(index);
    }
  }

  function onWheel(event) {
    const now = Date.now();
    if (now - lastScrollTime < scrollDelay) return; // 跳过过于频繁的滚轮事件
    lastScrollTime = now;

    event.preventDefault();

    let targetIndex = currentIndex;

    if (event.deltaY > 0) {
      // 向下滚动 → 下一张
      targetIndex = Math.min(currentIndex + 1, group.children.length - 1);
    } else {
      // 向上滚动 → 上一张
      targetIndex = Math.max(currentIndex - 1, 0);
    }

    if (targetIndex !== currentIndex) {
      switchImg(targetIndex);
      //更换indicator
      updateDot(targetIndex);
    }
  }

  function windowResize() {
    winHeight = window.innerHeight;
    winWidth = window.innerWidth;
    const aspect = winWidth / winHeight;

    // 重置画布宽高比
    renderer.setSize(winWidth, winHeight);

    // 重置相机宽高比
    camera.aspect = aspect;
    // 更新相机投影矩阵
    camera.updateProjectionMatrix();

    picHeight = (winHeight / 3) * 2;
    picGap = winWidth / 50;

    let prev = 0;

    group.children.forEach((mesh) => {
      const aspect = mesh.userData.aspect;
      const width = picHeight * aspect;

      mesh.scale.set(width / mesh.geometry.parameters.width, picHeight / mesh.geometry.parameters.height, 1); // 保证缩放一致(mesh一旦被创建它的width和height只能通过scale来处理，不能直接修改mesh.geometry的width和height或者mesh的width和height。要不然就销毁当前geometry重新创建。)

      mesh.position.x = prev + picGap + width / 2; // 当前中心点
      mesh.userData.posX = -mesh.position.x;
      if (mesh.userData.isDomainImage) {
        group.position.x = mesh.userData.posX;
      }
      prev = mesh.position.x + width / 2;
    });
  }

  //图片切换效果（包含左右移动图片、domain图片放大、domain图片变色）
  function switchImg(index) {
    const mesh = group.children.filter((item) => item.userData.index === index)[0];
    scrollToImage(index, mesh);

    //放大图片及改变颜色
    changeDomainImage(index);

    //修改背景颜色
    const targetColor = new THREE.Color(mesh.userData.bgColor);
    if (!scene.background) {
      scene.background = new THREE.Color(targetColor);
    } else {
      new TWEEN.Tween(scene.background).to({ r: targetColor.r, g: targetColor.g, b: targetColor.b }, 500).easing(TWEEN.Easing.Quadratic.InOut).start();
    }

    //修改标记
    currentIndex = index;
  }

  function scrollToImage(index, mesh) {
    if (currentIndex === index) return;

    TWEEN.removeAll();

    const targetX = mesh.userData.posX;

    //x方向（左右）平移
    const tween = new TWEEN.Tween(group.position).to({ x: targetX }, 500).easing(TWEEN.Easing.Quadratic.InOut).start();
  }

  function changeDomainImage(index) {
    if (currentIndex === index) return;

    group.children.forEach((mesh) => {
      if (mesh.userData.index !== index && mesh.userData.isDomainImage) {
        //图片复原
        new TWEEN.Tween(mesh.position).to({ z: 0 }, 500).easing(TWEEN.Easing.Quadratic.InOut).start();

        //彩色图片向灰度图片过渡
        new TWEEN.Tween(mesh.material.uniforms.mixRatio).to({ value: 0.0 }, 500).easing(TWEEN.Easing.Quadratic.InOut).start();

        //修改状态标志
        mesh.userData.isDomainImage = false;
      } else if (mesh.userData.index === index) {
        //图片放大效果（实际上是改变z轴位置）
        new TWEEN.Tween(mesh.position).to({ z: 300 }, 500).easing(TWEEN.Easing.Quadratic.InOut).start();

        //灰度图片向彩色图片过渡
        new TWEEN.Tween(mesh.material.uniforms.mixRatio).to({ value: 1.0 }, 500).easing(TWEEN.Easing.Quadratic.InOut).start();

        mesh.userData.isDomainImage = true;
      }
    });
  }

  //从texture获取灰度
  function toGrayscale(image) {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    canvas.width = image.width;
    canvas.height = image.height;

    ctx.drawImage(image, 0, 0); //把图片绘制到 Canvas 上
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height); //从 Canvas 中获取图像的像素数据
    const data = imgData.data; //data 是一个一维数组，每四个元素代表一个像素的 RGBA 值：[R, G, B, A, R, G, B, A, ...]

    //遍历所有像素
    for (let i = 0; i < data.length; i += 4) {
      const gray = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114; //0.299 是红色通道权重，0.587 是绿色通道权重，0.114 是蓝色通道权重。因为人眼对绿色更敏感，因此权重最高。
      data[i] = data[i + 1] = data[i + 2] = gray; //将每个像素的 R、G、B 都设置为这个灰度值，实现“去色”效果。
    }

    ctx.putImageData(imgData, 0, 0); //将处理后的像素数据重新写入到 Canvas 上
    return canvas;
  }

  // 背景色提取(提取当前图片的平均颜色作为背景色)
  function getBgColor(img) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 20; // 小尺寸，提高性能
    const ctx = canvas.getContext("2d");

    // 绘制图片到 canvas
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;

    // 平均 RGB 计算
    let r = 0,
      g = 0,
      b = 0;
    const pixelCount = imageData.length / 4;

    for (let i = 0; i < imageData.length; i += 4) {
      r += imageData[i]; // R
      g += imageData[i + 1]; // G
      b += imageData[i + 2]; // B
    }

    r = Math.floor(r / pixelCount);
    g = Math.floor(g / pixelCount);
    b = Math.floor(b / pixelCount);

    return new THREE.Color(`rgb(${r},${g},${b})`);
  }

  // 渲染循环
  function animate(time) {
    animationId = requestAnimationFrame(animate);

    //渲染场景
    renderer.render(scene, camera);

    if (TWEEN) TWEEN.update(time); // 时间同步驱动 Tween
  }

  const hoverSound = new Audio("assets/sound/hover.mp3");
  hoverSound.volume = 0.1;

  // 创建进度点
  function createProgressDots() {
    const progress = document.getElementById("progress");
    let hover = null;
    imagePaths.forEach((img, i) => {
      const dotContainer = document.createElement("div");
      const dot = document.createElement("div");

      const thumbnail = document.createElement("img");
      dotContainer.appendChild(dot);
      dotContainer.appendChild(thumbnail);

      dotContainer.className = "dot-container";
      dot.className = "progress-dot";
      dot.dataset.index = i; // 保存索引
      thumbnail.src = img;
      thumbnail.className = "thumbnail";

      //点击事件
      dot.addEventListener("click", () => {
        animateDotProgress(currentIndex, i);
        switchImg(i);
      });
      //悬停事件
      dot.addEventListener("mouseenter", (event) => {
        hoverSound.currentTime = 0;
        hoverSound.play();
        hover = setTimeout(() => {
          thumbnail.classList.add("showThumbnail");
        }, 100);
      });
      // 离开元素取消timeout
      dot.addEventListener("mouseleave", () => {
        clearTimeout(hover);
        thumbnail.classList.remove("showThumbnail");
      });
      progress.appendChild(dotContainer);
    });
    dots = document.querySelectorAll(".progress-dot");
    updateDot(0); // 初始化高度设置
  }

  function animateDotProgress(fromIndex, toIndex) {
    if (fromIndex === toIndex) return;
    //判断方向
    const step = fromIndex < toIndex ? 1 : -1;
    let index = fromIndex + step;
    function stepUpdate() {
      updateDot(index, toIndex);
      if (index !== toIndex) {
        index += step;
        setTimeout(stepUpdate, 70); // 可调整节奏快慢
      }
    }

    stepUpdate();
  }

  function updateDot(activeIndex, destination = -1) {
    dots.forEach((dot, i) => {
      if (destination !== -1 && i === destination) {
        dot.style.height = "45px";
        dot.classList.add("active");
      } else {
        const distance = Math.abs(activeIndex - i);
        const heightOffset = Math.max(0, 30 - distance * 10);
        dot.style.height = `${15 + heightOffset}px`;
        dot.classList.remove("active");
        if (distance === 0) dot.classList.add("active");
      }
    });
  }

  init();

  return { animate, galleryAnimationId: animationId };
}
