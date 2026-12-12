const fs = require('node:fs/promises');
const path = require('node:path');
const { withDangerousMod, withMainApplication } = require('@expo/config-plugins');

module.exports = function withCsvDownloads(config) {
  config = withMainApplication(config, (mod) => {
    const source = mod.modResults;
    if (!source.contents.includes('CsvDownloadsPackage.addTo')) {
      const packages = 'return PackageList(this).packages';
      if (source.language !== 'kt' || !source.contents.includes(packages)) {
        throw new Error('Không tìm thấy danh sách ReactPackage trong MainApplication.kt.');
      }
      source.contents = source.contents.replace(packages, `${packages}.apply { CsvDownloadsPackage.addTo(this) }`);
    }
    return mod;
  });
  return withDangerousMod(config, ['android', async (mod) => {
    const packageName = mod.android.package;
    const folder = path.join(mod.modRequest.platformProjectRoot, 'app', 'src', 'main', 'java', ...packageName.split('.'));
    const source = await fs.readFile(path.join(__dirname, 'CsvDownloadsPackage.java'), 'utf8');
    await fs.mkdir(folder, { recursive: true });
    await fs.writeFile(path.join(folder, 'CsvDownloadsPackage.java'), source.replace('package com.project.unigrade;', `package ${packageName};`));
    return mod;
  }]);
};
