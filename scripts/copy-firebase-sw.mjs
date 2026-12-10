// 서비스 워커가 쓰는 Firebase compat 파일을 node_modules에서 public/firebase로 복사한다.
// package.json의 firebase 버전과 서비스 워커의 Firebase 버전이 항상 같게 하기 위해서다.
// predev·prebuild에서 자동으로 돈다.
import { mkdirSync, copyFileSync } from "node:fs";
import { join } from "node:path";

const src = join("node_modules", "firebase");
const dest = join("public", "firebase");
mkdirSync(dest, { recursive: true });
for (const f of ["firebase-app-compat.js", "firebase-messaging-compat.js"]) {
  copyFileSync(join(src, f), join(dest, f));
}
console.log("firebase compat files copied to public/firebase");
