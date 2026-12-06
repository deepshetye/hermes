const { withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const APP_ICON_SOURCE = path.join(
  __dirname,
  '../assets/images/Assets.xcassets/AppIcon.appiconset',
);
const ANDROID_ICON_SOURCE = path.join(__dirname, '../assets/images/android');

function copyDirSync(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirSync(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

/** Overlays custom iOS AppIcon + Android mipmap icons during `expo prebuild`. */
function withNativeAppIcons(config) {
  config = withDangerousMod(config, [
    'ios',
    async (cfg) => {
      if (!fs.existsSync(APP_ICON_SOURCE)) return cfg;

      const projectName = cfg.modRequest.projectName;
      const dest = path.join(
        cfg.modRequest.platformProjectRoot,
        projectName,
        'Images.xcassets',
        'AppIcon.appiconset',
      );

      fs.rmSync(dest, { recursive: true, force: true });
      copyDirSync(APP_ICON_SOURCE, dest);
      return cfg;
    },
  ]);

  config = withDangerousMod(config, [
    'android',
    async (cfg) => {
      if (!fs.existsSync(ANDROID_ICON_SOURCE)) return cfg;

      const resRoot = path.join(
        cfg.modRequest.platformProjectRoot,
        'app',
        'src',
        'main',
        'res',
      );

      for (const folder of fs.readdirSync(ANDROID_ICON_SOURCE)) {
        if (!folder.startsWith('mipmap')) continue;

        const srcFolder = path.join(ANDROID_ICON_SOURCE, folder);
        const destFolder = path.join(resRoot, folder);
        if (!fs.statSync(srcFolder).isDirectory()) continue;

        fs.mkdirSync(destFolder, { recursive: true });

        for (const file of fs.readdirSync(srcFolder)) {
          if (!file.endsWith('.png')) continue;
          const srcFile = path.join(srcFolder, file);
          // Expo/Android expect ic_launcher naming.
          fs.copyFileSync(srcFile, path.join(destFolder, 'ic_launcher.png'));
          fs.copyFileSync(srcFile, path.join(destFolder, 'ic_launcher_round.png'));
        }
      }

      return cfg;
    },
  ]);

  return config;
}

module.exports = withNativeAppIcons;
