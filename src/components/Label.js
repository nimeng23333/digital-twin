import * as THREE from "three";
import { CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer";

const borderPath = [
  [-6.691511, -4.913347, 0.054878],
  [-7.191521, -4.413313, 0.068491],
  [-7.191521, 5.536687, 0.34123],
  [-6.691521, 6.036687, 0.349232],
  [5.082935, 6.036672, 0.214919],
  [6.082935, 5.036672, 0.190155],
  [6.082935, -3.913328, 0.070615],
  [5.082935, -4.913328, 0.057072],
  [-6.691511, -4.913347, 0.054878],
];
borderPath.forEach((cord) => ([cord[1], cord[2]] = [cord[2], cord[1]]));

// ====================== 标签数据 ======================
const positionData = [
  ["中国西部国际博览城", "tag", 129.816, 0, 64.269],
  ["天府国际会议中心", "tag", 106.881, -1, -6.033],
  ["四川名人馆", "tag strong", 0.206, 2.477, 1.12],
  ["秦皇湖", "tag", 73.531, -1, -26.63],
  ["天府大道", "tag", 51.619, -1, 23.892],
];

// ====================== 一层入口标识 ======================
const entranceData = [
  [
    ["主入口", "sign", 6.674, 0.11, 0.783],
    ["sign", 6.172, 0.112, 0.775],
    [5.375, 0.15, 0.824],
  ],
  [
    ["商业入口", "sign", -7.94, 0.249, -1.99],
    ["sign", -7.336, 0.246, -2.01],
    [-6.824, 0.245, -1.992],
  ],
  [
    ["商业入口", "sign", -7.886, 0.175, 0.656],
    ["sign", -7.333, 0.173, 0.639],
    [-6.532, 0.197, 0.645],
  ],
  [
    ["绿谷入口", "sign", -1.424, 0.298, -6.449],
    ["sign", -1.42, 0.292, -6.149],
    [-1.409, 0.265, -5.34],
  ],
  [
    ["绿谷入口", "sign", -1.995, 0.05, 5.154],
    ["sign", -1.98, 0.053, 5.016],
    [-1.988, 0.056, 4.66],
  ],
];

// ====================== 楼层房间数据 ======================

const floorData = {
  B1: [
    ["餐饮服务", "room commercial", -3.2, 0, 3.2],
    ["餐饮服务", "room commercial", -3.2, 0, 2],
    ["餐饮服务", "room commercial", -5, 0, 1.9],
    ["餐饮服务", "room commercial", -3.2, 0, -1],
    ["餐饮服务", "room commercial", -5, 0, -2],
    ["餐饮服务", "room commercial", -3.9, 0, -3.5],
    ["纪念品店", "room commercial", 1.5, 0, -0.5],
    ["学术报告厅", "room exhibition", 1.6, 0, -2],
    ["艺术互动展", "room exhibition", 0.1, 0, 2],
    ["沉浸体验展", "room exhibition", 2.15, 0, 2],
  ],
  F1: [
    ["文创体验店", "room commercial", -3.4, 1, -3],
    ["文创体验店", "room commercial", -3.4, 1, -0.5],
    ["文创体验店", "room commercial", -3.4, 1, 2],
    ["咖啡厅", "room commercial", 2, 1, 2.65],
    ["临展厅", "room exhibition", 1.55, 1, -1.6],
    ["门厅", "room exhibition", 1.55, 1, 0],
    ["交流中心", "room exhibition", 0.7, 1, 1.7],
  ],
  F2: [
    ["文轩概念店", "room commercial", -3.5, 1.5, 0],
    ["名人星谷", "room exhibition", 1.2, 1.5, 0],
    ["展厅", "room exhibition", 1.2, 1.5, -2],
    ["展厅", "room exhibition", 1.2, 1.5, 2.2],
  ],
  F3: [
    ["文创体验店", "room commercial", -3.5, 2, 0],
    ["展厅", "room exhibition", 1.2, 2, -2],
    ["展厅", "room exhibition", 1.2, 2, 2.2],
  ],
  F3_2: [["非遗工坊", "room commercial", -3.5, 2.5, 0]],
  F4: [
    ["研学区", "room business", -3.7, 2.5, -3],
    ["办公区", "room business", -3.7, 2.5, 0],
    ["展厅", "room exhibition", 1.2, 2, -2.5],
    ["展厅", "room exhibition", 1.2, 2, 2.2],
  ],
};

// ====================== shader ======================

const vertexShader = `
varying vec2 vUv;
varying vec3 vNormal;
void main() {
    vUv = uv;
    vNormal = normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const fragmentShader = `
uniform vec3 color1;
uniform float time;
varying vec2 vUv;
varying vec3 vNormal;
void main() {
//顶面和底面都为透明
    if(vNormal.z == 1.0 || vNormal.z == -1.0 || vUv.y == 0.0) {
        discard;
    } else {
        // gl_FragColor = vec4(color1, mix(1.0, 0.0, vUv.y));//透明度根据竖直方向渐变

        // 基础透明度渐变
        float baseOpacity = mix(1.0, 0.0, vUv.y);
    
        // 脉冲动画：周期性变化
        float pulse = 0.7 + 0.3 * sin(time * 2.0); // 可调频率
        float finalOpacity = baseOpacity * pulse;
    
        gl_FragColor = vec4(color1, finalOpacity);
    }
}`;


// ====================== Label主函数 ======================

function Label(camera, renderer) {
  //border
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, //双面可见
    transparent: true, //开启透明度
    depthTest: false, //关闭深度测试
    uniforms: {
      color1: { value: new THREE.Color("#FFC000") }, //围栏颜色
      time: { value: 0.0 },
    },
    vertexShader,
    fragmentShader,
  });

  const material2 = material.clone();
  material2.uniforms.color1.value = new THREE.Color("white");

  const wallMesh = creatWallByPath({
    path: borderPath,
    material,
    height: 3,
  });

  const border = new THREE.Group();
  border.position.z = -1.1;
  border.position.y = -0.2;
  border.add(wallMesh);

  //label
  const positionLabels = new THREE.Group();
  const roomLabels = new THREE.Group();
  const entranceSigns = new THREE.Group();

  // 添加区位标签
  positionData.forEach(([text, className, x, y, z]) => {
    positionLabels.add(createLabelObj(text, className, new THREE.Vector3(x, y, z)));
  });

  // 添加入口标识
  entranceData.forEach(([label, icon, target]) => {
    const labelObj = createLabelObj(label[0], label[1], new THREE.Vector3(label[2], label[3], label[4]));
    const iconObj = createIconObj(icon[0], new THREE.Vector3(icon[1], icon[2], icon[3]));
    iconObj.userData.target = new THREE.Vector3(target[0], target[1], target[2]);

    entranceSigns.add(labelObj);
    entranceSigns.add(iconObj);
  });

  // 添加房间标签
  Object.values(floorData).forEach((floor) => {
    const group = new THREE.Group();
    floor.forEach(([text, className, x, y, z]) => {
      group.add(createLabelObj(text, className, new THREE.Vector3(x, y, z)));
    });
    roomLabels.add(group);
  });

  function animateLabel() {
    wallMesh.material.uniforms.time.value += 0.05;

    entranceSigns.children.forEach((child) => {
      if (child.userData.target) {
        updateTriangleRotation(child, child.userData.target, camera, renderer);
      }
    });
  }

  return { border, positionLabels, animateLabel, roomLabels, entranceSigns };
}

// ====================== 工具函数 ======================

//通过path构建墙体
function creatWallByPath({ height = 10, path = [], material, expand = true }) {
  let verticesByTwo = null;
  // 1.处理路径数据  每两个顶点为为一组
  if (expand) {
    // 1.1向y方向拉伸顶点
    verticesByTwo = path.reduce((arr, [x, y, z]) => {
      return arr.concat([
        [
          [x, y, z],
          [x, y + height, z],
        ],
      ]);
    }, []);
  } else {
    // 1.2 已经处理好路径数据
    verticesByTwo = path;
  }
  // 2.解析需要渲染的四边形 每4个顶点为一组
  const verticesByFour = verticesByTwo.reduce((arr, item, i) => {
    if (i === verticesByTwo.length - 1) return arr;
    return arr.concat([[item, verticesByTwo[i + 1]]]);
  }, []);
  // 3.将四边形面转换为需要渲染的三顶点面
  const verticesByThree = verticesByFour.reduce((arr, item) => {
    const [[point1, point2], [point3, point4]] = item;
    return arr.concat(...point2, ...point1, ...point4, ...point1, ...point3, ...point4);
  }, []);
  const geometry = new THREE.BufferGeometry();
  // 4. 设置position
  const vertices = new Float32Array(verticesByThree);
  geometry.setAttribute("position", new THREE.BufferAttribute(vertices, 3));
  // 5. 设置uv 6个点为一个周期 [0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 1, 1]

  // 5.1 以18个顶点为单位分组
  const pointsGroupBy18 = new Array(verticesByThree.length / 3 / 6).fill(0).map((item, i) => {
    return verticesByThree.slice(i * 3 * 6, (i + 1) * 3 * 6);
  });
  // 5.2 按uv周期分组
  const pointsGroupBy63 = pointsGroupBy18.map((item, i) => {
    return new Array(item.length / 3).fill(0).map((it, i) => item.slice(i * 3, (i + 1) * 3));
  });
  // 5.3根据BoundingBox确定uv平铺范围
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  const rangeX = max.x - min.x;
  const uvs = [].concat(
    ...pointsGroupBy63.map((item) => {
      const point0 = item[0];
      const point5 = item[5];
      const distance = new THREE.Vector3(...point0).distanceTo(new THREE.Vector3(...point5)) / (rangeX / 10);
      return [0, 1, 0, 0, distance, 1, 0, 0, distance, 0, distance, 1];
    })
  );
  geometry.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(uvs), 2));
  // 更新法线
  // geometry.computeVertexNormals();
  const meshMat =
    material ||
    new THREE.MeshBasicMaterial({
      color: "white",
      side: THREE.DoubleSide,
      opacity: 0.5,
      transparent: true,
    });
  return new THREE.Mesh(geometry, meshMat);
}

// 新建标签
function createLabelObj(text, classname, vector) {
  let labelContainer = document.createElement("div");
  labelContainer.className = classname;
  labelContainer.textContent = text;
  let pointLabel = new CSS2DObject(labelContainer);
  pointLabel.position.set(vector.x, vector.y, vector.z);
  return pointLabel;
}

function createIconObj(classname, vector) {
  let labelContainer = document.createElement("div");
  labelContainer.className = classname;

  let iconContainer = document.createElement("div");
  iconContainer.className = "icon-container";

  let icon = document.createElement("div");
  icon.className = "icon";

  labelContainer.appendChild(iconContainer);
  iconContainer.appendChild(icon);

  let pointLabel = new CSS2DObject(labelContainer);
  pointLabel.position.set(vector.x, vector.y, vector.z);
  return pointLabel;
}

//计算元素的旋转度数
function updateTriangleRotation(triangleObject, targetPosition, camera, renderer) {
  const triangleScreenPos = toScreenPosition(triangleObject.position, camera, renderer);
  const targetScreenPos = toScreenPosition(targetPosition, camera, renderer);

  const dx = targetScreenPos.x - triangleScreenPos.x;
  const dy = targetScreenPos.y - triangleScreenPos.y;

  const angleRad = Math.atan2(dy, dx);
  const angleDeg = angleRad * (180 / Math.PI);

  triangleObject.element.children[0].style.transform = `rotate(${angleDeg}deg)`;
}

// 将 3D 坐标转换为屏幕坐标
function toScreenPosition(pos, camera, renderer) {
  const vector = pos.clone().project(camera);
  const widthHalf = renderer.domElement.clientWidth / 2;
  const heightHalf = renderer.domElement.clientHeight / 2;

  return {
    x: vector.x * widthHalf + widthHalf,
    y: -vector.y * heightHalf + heightHalf,
  };
}

export { Label };
