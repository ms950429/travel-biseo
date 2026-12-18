// 근거표 CSV → data/items.json, data/countries.json (개발 설계서 4장)
// 근거표를 고친 뒤 `node scripts/build-data.mjs`로 다시 만든다. 손으로 JSON을 고치지 않는다.
// 근거표에서 빠진 항목은 기존 items.json에 retired: true로 남긴다(개발 설계서 11장 4번).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "docs", "항목근거표");
const out = path.join(root, "data");

function parseCsv(text) {
  text = text.replace(/^﻿/, "");
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field.replace(/\r$/, "")); rows.push(row); row = []; field = ""; }
    else field += c;
  }
  if (field || row.length) { row.push(field.replace(/\r$/, "")); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.some((v) => v.trim() !== ""));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? "").trim()])));
}

const KEY = { 국가: "country", 동반: "companion", 스타일: "style" };
// 선택지 이름 자체에 "·"가 들어 있어(친구·연인, 관광·맛집) "·"로 바로 나누지 않고 알려진 이름으로 맞춘다.
const OPTIONS = {
  country: ["일본", "중국", "베트남", "미국", "인도네시아"],
  companion: ["혼자", "친구·연인", "아이 동반 가족", "부모님 동반 가족"],
  style: ["관광·맛집", "휴양", "쇼핑", "액티비티"],
};

function splitValues(key, text, id) {
  const values = [];
  let rest = text;
  while (rest) {
    const hit = OPTIONS[key].filter((o) => rest.startsWith(o)).sort((a, b) => b.length - a.length)[0];
    if (!hit) throw new Error(`${id}: 알 수 없는 값 "${rest}"`);
    values.push(hit);
    rest = rest.slice(hit.length).replace(/^\s*·\s*/, "");
  }
  return values;
}

/** "국가: 일본 + 스타일: 쇼핑" → { country: ["일본"], style: ["쇼핑"] } (기능명세서 4장 19번) */
function parseCond(text, id) {
  if (text === "공통") return {};
  const cond = {};
  for (const part of text.split("+").map((s) => s.trim())) {
    const m = part.match(/^(국가|지역|동반|스타일)\s*:\s*(.+)$/);
    if (!m) throw new Error(`${id}: 적용 조건을 읽을 수 없음 "${text}"`);
    if (m[1] === "지역") {
      if (m[2].trim() !== "발리") throw new Error(`${id}: 알 수 없는 지역 "${m[2]}"`);
      cond.bali = true;
    } else cond[KEY[m[1]]] = splitValues(KEY[m[1]], m[2].trim(), id);
  }
  return cond;
}

const itemRows = parseCsv(fs.readFileSync(path.join(src, "항목.csv"), "utf8"));
const items = itemRows.map((r, i) => {
  const m = r["권장 시점"].match(/^D-(\d+)$/);
  if (!m) throw new Error(`${r.ID}: 권장 시점을 읽을 수 없음 "${r["권장 시점"]}"`);
  return {
    id: r.ID,
    name: r["항목명"],
    days_before: Number(m[1]),
    cond: parseCond(r["적용 조건"], r.ID),
    why: r["왜 지금 (알림 한 줄)"],
    ...(r["무엇인가요"] ? { what: r["무엇인가요"] } : {}), // 무엇인지 설명이 필요한 항목만(S-07)
    source: r["공식 출처"],
    order: i + 1,
  };
});

// 근거표에서 빠진 항목은 retired로 남긴다
const itemsPath = path.join(out, "items.json");
if (fs.existsSync(itemsPath)) {
  const ids = new Set(items.map((x) => x.id));
  for (const old of JSON.parse(fs.readFileSync(itemsPath, "utf8"))) {
    if (!ids.has(old.id)) items.push({ ...old, retired: true, order: items.length + 1 });
  }
}

const countries = parseCsv(fs.readFileSync(path.join(src, "국가별입국요건.csv"), "utf8")).map((r) => ({
  country: r["국가"],
  passport_text: r["여권 요건 (화면 문구)"],
  medicine_url: r["의약품 출처"],
  official_url: r["공식 출처"],
}));

fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(itemsPath, JSON.stringify(items, null, 2) + "\n");
fs.writeFileSync(path.join(out, "countries.json"), JSON.stringify(countries, null, 2) + "\n");
console.log(`items ${items.length}개 (retired ${items.filter((x) => x.retired).length}), countries ${countries.length}개`);
