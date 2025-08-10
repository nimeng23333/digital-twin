import * as THREE from "three";

export default function Map(scene, satelliteMap = false, tileSize = 50, radius = 10, level = 16) {
  const serverURL = {
    OSMMap: "https://tile.openstreetmap.org/",
    EsriSatelliteMap: "https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/",
  };
  let centerLng = 104.065, centerLat = 30.428;

  const group = new THREE.Group();

  // 经纬度转 Web Mercator
  function LonLat2WebMercator(lng, lat) {
    const x = (lng / 180.0) * 20037508.3427892;
    lat = Math.max(Math.min(lat, 85.05112), -85.05112);
    const y = (20037508.3427892 * Math.log(Math.tan(Math.PI / 4 + ((Math.PI / 180.0) * lat) / 2))) / Math.PI;
    return { x, y };
  }

  // Web Mercator 转瓦片编号
  function WebMercator2Tileimage(x, y) {
    const r = 20037508.3427892;
    const size = Math.pow(2, level) * 256;
    const imgx = ((r + x) * size) / (r * 2);
    const imgy = ((r - y) * size) / (r * 2);
    const col = Math.floor(imgx / 256);
    const row = Math.floor(imgy / 256);
    const offset = { x: imgx % 256, y: imgy % 256 };
    return {
      position: { x: imgx, y: imgy },
      tileinfo: { x: col, y: row, level },
      offset,
    };
  }

  // 加载瓦片图像
  function loadImageTile(xno, yno, callback) {
    const url = satelliteMap ? `${serverURL.EsriSatelliteMap}${level}/${yno}/${xno}` : `${serverURL.OSMMap}${level}/${xno}/${yno}.png`;
    const loader = new THREE.TextureLoader();
    loader.crossOrigin = "anonymous";
    loader.load(
      url,
      (texture) => {
        const geometry = new THREE.PlaneGeometry(tileSize, tileSize);
        const material = new THREE.MeshBasicMaterial({
          map: texture,
          transparent: true,
          side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(geometry, material);
        callback(mesh);
      },
      undefined,
      (err) => {
        console.warn(`瓦片加载失败: ${url}`, err);
      }
    );
  }

  // 添加瓦片到场景
  function addTileToScene(mesh, x, z) {
    mesh.position.set(x, 0, z);
    mesh.rotation.x = -Math.PI / 2;
    group.add(mesh);
  }

  // 计算瓦片偏移位置
  function addTileToSceneHelper(tileX, tileY, centerX, centerY) {
    const dx = tileX - centerX;
    const dy = tileY - centerY;
    const x = tileSize * dx;
    const y = tileSize * dy;
    return (mesh) => addTileToScene(mesh, x, y);
  }

  // 加载地图瓦片（按距离排序）
  function loadMap(centerX, centerY) {
    const tiles = [];
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dy = -radius; dy <= radius; dy++) {
        const dist = Math.sqrt(dx * dx + dy * dy);
        tiles.push({ x: centerX + dx, y: centerY + dy, dist });
      }
    }

    tiles.sort((a, b) => a.dist - b.dist); // 优先加载中心附近瓦片

    tiles.forEach(({ x, y }) => {
      loadImageTile(x, y, addTileToSceneHelper(x, y, centerX, centerY));
    });
  }

  function moveGroup() {
    group.position.set(10, -1, 23);
  }

  // 初始化地图
  function init() {
    group.clear()
    const webMercator = LonLat2WebMercator(centerLng, centerLat);
    const tilePos = WebMercator2Tileimage(webMercator.x, webMercator.y);
    loadMap(tilePos.tileinfo.x, tilePos.tileinfo.y);
    moveGroup();
    scene.add(group);
  }

  init();

  // 暴露切换地图源的方法
  return {
    toggleMapSource(newSatelliteMap) {
      satelliteMap = newSatelliteMap;
      init();
    },
  };
}

//加载一块地图tile的示例

// import * as THREE from "three";

// export default function Map(scene, width = 1000, height = 1000) {
//   const textureLoader = new THREE.TextureLoader();

//   // OpenStreetMap 瓦片图像
//   const mapTileUrl = 'https://tile.openstreetmap.org/13/6834/3195.png';

//   // 加载底图纹理
//   textureLoader.load(
//     mapTileUrl,
//     (texture) => {
//       texture.encoding = THREE.sRGBEncoding;
//       texture.anisotropy = 16;

//       const geometry = new THREE.PlaneGeometry(width, height);
//       console.log(geometry)
//       const material = new THREE.MeshBasicMaterial({ map: texture });

//       const mapMesh = new THREE.Mesh(geometry, material);
//       mapMesh.rotation.x = -Math.PI / 2;
//       mapMesh.position.y = 0.01;
//       scene.add(mapMesh);
//     },
//     undefined,
//     (err) => {
//       console.error("底图加载失败：", err);
//     }
//   );
// }

// // 根据当前位置初始化地图
// function init() {
//   navigator.geolocation.getCurrentPosition((position) => {

//     centerLng = position.coords.longitude;
//     centerLat = position.coords.latitude;
//     console.log(centerLng, centerLat)

//     const webMercator = LonLat2WebMercator(centerLng, centerLat);
//     const tilePos = WebMercator2Tileimage(webMercator.x, webMercator.y);

//     loadMap(tilePos.tileinfo.x, tilePos.tileinfo.y);
//   }, (err) => {
//     console.error("定位失败，使用默认坐标", err);
//     centerLng = 104.06; // 默认成都
//     centerLat = 30.67;
//     const webMercator = LonLat2WebMercator(centerLng, centerLat);
//     const tilePos = WebMercator2Tileimage(webMercator.x, webMercator.y);
//     loadMap(tilePos.tileinfo.x, tilePos.tileinfo.y);
//   });
// }
