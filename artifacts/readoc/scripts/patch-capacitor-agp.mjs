import { readFile, writeFile } from 'node:fs/promises';

const file = new URL('../android/capacitor-cordova-android-plugins/build.gradle', import.meta.url);
const source = await readFile(file, 'utf8');
const legacy = "classpath 'com.android.tools.build:gradle:8.13.0'";
const current = "classpath 'com.android.tools.build:gradle:9.0.1'";
if (!source.includes(legacy) && !source.includes(current)) {
  throw new Error('Unexpected Capacitor Android Gradle plugin version; review before building.');
}
await writeFile(file, source.replace(legacy, current));
