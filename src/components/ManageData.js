import * as echarts from "echarts";

//入园人数
let total = 15953;
let current = 6500;
const capacity = 10000;

//查询天气 调用openweathermap api

//https://home.openweathermap.org/api_keys
const apiKey = "83e5177d0c265906e275b85e9730b71d"; // 替换为你的 API Key
let centerLng = 104.065,
  centerLat = 30.428;

fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${centerLat}&lon=${centerLng}&appid=${apiKey}&units=metric`)
  .then((response) => response.json())
  .then((data) => {
    document.getElementById("temp").textContent = data.main.temp.toFixed(1);
    document.getElementById("humidity").textContent = data.main.humidity;
    document.getElementById("feelTemp").textContent = data.main.feels_like.toFixed(1);
    document.getElementById("pressure").textContent = data.main.pressure;
  })
  .catch((error) => {
    console.error("天气数据获取失败:", error);
  });

//eCharts饼图
const visitorChartContainer = document.getElementById("visitor-volume-chart");
const visitorChart = echarts.init(visitorChartContainer, null, {
  renderer: "canvas",
  useDirtyRect: false,
});

let visitorOption;

visitorOption = {
  title: {
    text: "实时占用率",
    left: "center",
    top: 0,
    textStyle: {
      color: "#ccc",
      fontWeight: "bold",
      fontSize: 14,
    },
  },
  series: [
    {
      name: "Access From",
      type: "pie",
      top: "20%",
      color: ["#ff7300", "#1e2a38"],
      radius: ["40%", "90%"],
      avoidLabelOverlap: false,
      label: {
        show: true,
        position: "center",
        formatter: ((current / capacity) * 100).toFixed(1) + "%",
        color: "#fff",
        fontSize: 24,
        fontWeight: "bold",
      },
      labelLine: {
        show: false,
      },

      data: [{ value: current }, { value: capacity - current }],
    },
  ],
};

if (visitorOption && typeof visitorOption === "object") {
  visitorChart.setOption(visitorOption);
}

//能源图表

const energyChartContainer = document.getElementById("energy-chart");
const energyChart = echarts.init(energyChartContainer);
let energyOption;

energyOption = {
  title: {
    text: "电力消耗时段分布图",
    textStyle: {
      color: "#ccc",
      fontWeight: "bold",
      fontSize: 14,
    },
  },
  tooltip: {
    trigger: "axis",
    axisPointer: {
      type: "cross",
    },
  },
  toolbox: {
    show: true,
    feature: {
      saveAsImage: {},
    },
  },
  xAxis: {
    type: "category",
    boundaryGap: false,
    // prettier-ignore
    data: ['00:00', '01:15', '02:30', '03:45', '05:00', '06:15', '07:30', '08:45', '10:00', '11:15', '12:30', '13:45', '15:00', '16:15', '17:30', '18:45', '20:00', '21:15', '22:30', '23:45'],
  },
  yAxis: {
    type: "value",
    axisLabel: {
      formatter: "{value} W",
    },
    axisPointer: {
      snap: true,
    },
  },
  visualMap: {
    show: false,
    dimension: 0,
    pieces: [
      {
        lte: 6,
        color: "green",
      },
      {
        gt: 6,
        lte: 17,
        color: "red",
      },
      {
        gt: 17,
        color: "green",
      },
    ],
  },
  series: [
    {
      name: "耗电量",
      type: "line",
      smooth: true,
      // prettier-ignore
      data: [100, 100, 100, 100, 100, 300, 550, 500, 550, 700, 780, 790, 700, 600, 650, 750, 700, 600, 200, 100],
    },
  ],
};

energyOption && energyChart.setOption(energyOption);

window.addEventListener("resize", visitorChart.resize);
window.addEventListener("resize", energyChart.resize);

function updateDigits(containerId, number) {
  const container = document.getElementById(containerId);
  const newDigits = number.toString().padStart(5, "0").split("");

  // 初始化数字盒子
  if (container.children.length === 0) {
    newDigits.forEach((digit) => {
      const box = document.createElement("div");
      box.className = "digit-box";

      const boxbg = document.createElement("div");
      boxbg.className = "digit-box-bg";

      const digitFront = document.createElement("div");
      digitFront.className = "digit-front";
      digitFront.textContent = digit;

      box.appendChild(boxbg);
      box.appendChild(digitFront);
      container.appendChild(box);
    });
  } else {
    newDigits.forEach((digit, index) => {
      const box = container.children[index];
      const digitFront = box.querySelector(".digit-front");

      if (digitFront.textContent !== digit) {
        // 添加动画类
        box.classList.add("flip-anim");

        // 延迟更新数字，在动画中途
        setTimeout(() => {
          digitFront.textContent = digit;
        }, 300); // 动画一半时更新

        // 移除动画类以便下次触发
        setTimeout(() => {
          box.classList.remove("flip-anim");
        }, 600); // 动画结束后清除
      }
    });
  }
}

function refreshData() {
  // 总人数递增
  let inNum = Math.floor(Math.random() * 30);
  total += inNum;

  // 实时人数波动
  const change = inNum - Math.floor(Math.random() * 40);
  current += change;

  // 限制实时人数在 0 到 capacity 之间
  current = Math.max(0, Math.min(current, capacity));

  updateDigits("total", total);
  updateDigits("current", current);
  updateDigits("capacity", capacity);

  // 更新图表中心文字和数据
  visitorChart.setOption({
    series: [
      {
        label: {
          formatter: ((current / capacity) * 100).toFixed(1) + "%",
        },
        data: [{ value: current }, { value: capacity - current }],
      },
    ],
  });
}

refreshData();
setInterval(refreshData, 3000);

//展厅状态切换
document.addEventListener("DOMContentLoaded", function () {
  const statusElements = document.querySelectorAll(".status span");

  statusElements.forEach((el) => {
    el.addEventListener("click", function () {
      if (el.classList.contains("idle")) {
        el.classList.remove("idle");
        el.classList.add("occupied");
        el.textContent = "展出";
      } else if (el.classList.contains("occupied")) {
        el.classList.remove("occupied");
        el.classList.add("idle");
        el.textContent = "空闲";
      }
    });
  });
});

//双击编辑功能
let currentEditingDiv = null;

// Function to enable editing
function enableEditing(div) {
  if (currentEditingDiv && currentEditingDiv !== div) {
    saveCurrentEdit();
  }

  // Prevent duplicate input
  if (div.querySelector("input")) return;

  const originalText = div.textContent.trim();
  const input = document.createElement("input");
  input.type = "text";
  input.value = originalText;
  input.className = "inline-input";

  div.textContent = "";
  div.appendChild(input);
  input.focus();

  currentEditingDiv = div;

  // Prevent click inside input from triggering document click
  input.addEventListener("click", (e) => e.stopPropagation());
}

// Save current edit
function saveCurrentEdit() {
  if (!currentEditingDiv) return;

  const input = currentEditingDiv.querySelector("input");
  if (input) {
    const newText = input.value.trim();
    currentEditingDiv.textContent = newText;
    currentEditingDiv = null;
  }
}

// Attach click listeners to editable fields
document.querySelectorAll(".editable").forEach((div) => {
  div.addEventListener("dblclick", (e) => {
    e.stopPropagation(); // Prevent bubbling to document
    enableEditing(div);
  });
});

// Save when clicking outside
document.addEventListener("click", () => {
  saveCurrentEdit();
});
