import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const logoPath = path.join(__dirname, '../icons/logo-premium.png');
const iconsDir = path.join(__dirname, '../icons');

const sizes = [16, 48, 128];

async function generateIcons() {
    if (!fs.existsSync(logoPath)) {
        console.error(`❌ Error: Source logo not found at ${logoPath}`);
        return;
    }

    for (const size of sizes) {
        const outputPath = path.join(iconsDir, `icon${size}.png`);
        await sharp(logoPath)
            .resize(size, size, {
                fit: 'contain',
                background: { r: 0, g: 0, b: 0, alpha: 0 }
            })
            .png()
            .toFile(outputPath);
        console.log(`✅ Generated icon${size}.png`);
    }

    console.log('\n🎉 All icons generated successfully!');
}

generateIcons().catch(console.error);
