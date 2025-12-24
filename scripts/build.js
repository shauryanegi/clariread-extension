import * as esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';

const args = process.argv.slice(2);
const browser = args.find(a => ['chrome', 'firefox'].includes(a)) || 'chrome';
const watch = args.includes('--watch');

const entryPoints = [
    'src/content/content.ts',
    'src/background/service.ts',
    'src/panel/panel.ts',
    'src/options/options.ts'
];

const buildOptions = {
    entryPoints,
    bundle: true,
    outdir: 'dist',
    format: 'esm',
    target: 'es2020',
    sourcemap: true,
    minify: !watch,
    define: {
        'process.env.BROWSER': JSON.stringify(browser)
    }
};

async function build() {
    // Clean dist
    if (!fs.existsSync('dist')) {
        fs.mkdirSync('dist');
    } else {
        // Just clear contents so we don't lose the dir
        fs.rmSync('dist', { recursive: true });
        fs.mkdirSync('dist');
    }

    // Copy manifest to dist/manifest.json
    const manifestSrc = `manifest.${browser}.json`;
    fs.copyFileSync(manifestSrc, 'dist/manifest.json');
    console.log(`📋 Copied ${manifestSrc} to dist/manifest.json`);

    // Copy icons
    if (fs.existsSync('icons')) {
        fs.cpSync('icons', 'dist/icons', { recursive: true });
        console.log('🖼️ Copied icons');
    }

    // Copy HTML and CSS
    const copyDirs = ['src/panel', 'src/options'];
    for (const dir of copyDirs) {
        const files = fs.readdirSync(dir);
        const relativeDist = dir.replace('src/', '');
        const targetDir = path.join('dist', relativeDist);

        if (!fs.existsSync(targetDir)) {
            fs.mkdirSync(targetDir, { recursive: true });
        }

        for (const file of files) {
            if (file.endsWith('.html') || file.endsWith('.css')) {
                fs.copyFileSync(path.join(dir, file), path.join(targetDir, file));
            }
        }
    }
    console.log('📄 Copied HTML and CSS');

    if (watch) {
        const ctx = await esbuild.context(buildOptions);
        await ctx.watch();
        console.log('👀 Watching for changes...');
    } else {
        await esbuild.build(buildOptions);
        console.log(`✅ Built for ${browser}`);
    }
}

build().catch(err => {
    console.error(err);
    process.exit(1);
});
