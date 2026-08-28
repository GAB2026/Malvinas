import { readFile, writeFile } from 'node:fs/promises';

const buildFile = new URL(
  '../android/capacitor-cordova-android-plugins/build.gradle',
  import.meta.url,
);

const legacyAgp = "classpath 'com.android.tools.build:gradle:8.13.0'";
const currentAgp = "classpath 'com.android.tools.build:gradle:9.0.1'";
const contents = await readFile(buildFile, 'utf8');

if (contents.includes(currentAgp)) {
  process.exit(0);
}

if (!contents.includes(legacyAgp)) {
  throw new Error(
    'Capacitor generated an unexpected Android Gradle Plugin version. ' +
      'Review capacitor-cordova-android-plugins/build.gradle before building.',
  );
}

await writeFile(buildFile, contents.replace(legacyAgp, currentAgp));
console.log('Updated generated Capacitor module to Android Gradle Plugin 9.0.1.');