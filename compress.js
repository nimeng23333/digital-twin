import fs from "fs";
import path from "path";
import sharp from "sharp";

const inputFolder = "./src/images";
const outputFolder = "./src/compressedImages";
const quality = 100;

async function compressImages() {
  if (!fs.existsSync(outputFolder)) {
    fs.mkdirSync(outputFolder);
  }

  const files = await fs.promises.readdir(inputFolder);

  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    const inputPath = path.join(inputFolder, file);
    const outputPath = path.join(outputFolder, file);

    if ([".jpg", ".jpeg", ".png", ".webp"].includes(ext)) {
      try {
        await sharp(inputPath)
          .resize({ width: 2048 }) // 按宽度缩小，保持比例
          .toFormat("jpg")
          .jpeg({ quality })
          .toFile(outputPath);
        console.log(`✅ 压缩完成: ${file}`);
      } catch (err) {
        console.error(`❌ 错误: ${file} -> ${err}`);
      }
    }
  }
}

compressImages();
