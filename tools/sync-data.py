#!/usr/bin/env python3
"""data/products.json → data/products-data.js 동기화 스크립트.

사용법 (salimpick-links 폴더 기준):
    python3 tools/sync-data.py

- data/products.json 이 유일한 원본(single source of truth)입니다.
- HTTP(GitHub Pages)에서는 app.js가 products.json을 먼저 fetch 합니다.
- file:// 로 index.html을 직접 열 때는 fetch가 막히므로, 이 스크립트가
  만든 data/products-data.js(window.SALIMPICK_PRODUCTS)를 대신 사용합니다.
- 상품을 추가/수정한 뒤에는 반드시 이 스크립트를 실행해 주세요.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent
SRC = BASE / "data" / "products.json"
DST = BASE / "data" / "products-data.js"

REQUIRED = ("id", "episode", "date", "category", "title", "image")


def main() -> int:
    try:
        items = json.loads(SRC.read_text(encoding="utf-8"))
    except FileNotFoundError:
        print(f"[sync-data] 파일이 없습니다: {SRC}", file=sys.stderr)
        return 1
    except json.JSONDecodeError as exc:
        print(f"[sync-data] JSON 오류: {exc}", file=sys.stderr)
        return 1

    if not isinstance(items, list):
        print("[sync-data] products.json 최상위는 배열이어야 합니다.", file=sys.stderr)
        return 1

    errors: list[str] = []
    seen_ids: set[str] = set()
    for idx, item in enumerate(items):
        if not isinstance(item, dict):
            errors.append(f"[{idx}] 항목이 객체가 아닙니다.")
            continue
        for key in REQUIRED:
            if key not in item or item[key] in (None, ""):
                errors.append(f"[{idx}] '{key}' 값이 비어 있습니다.")
        iid = item.get("id")
        if iid in seen_ids:
            errors.append(f"[{idx}] id 중복: {iid}")
        seen_ids.add(iid)

        # 단일 상품은 coupangUrl, 다중 상품(#11 등)은 links 배열(각 항목 label+url) 중 하나는 있어야 합니다.
        coupang_url = item.get("coupangUrl")
        links = item.get("links")
        if isinstance(links, list) and len(links) > 0:
            for lidx, link in enumerate(links):
                if not isinstance(link, dict):
                    errors.append(f"[{idx}] links[{lidx}] 항목이 객체가 아닙니다.")
                    continue
                for key in ("label", "url"):
                    if not str(link.get(key) or "").strip():
                        errors.append(f"[{idx}] links[{lidx}].{key} 값이 비어 있습니다.")
        elif not coupang_url:
            errors.append(f"[{idx}] 'coupangUrl' 또는 'links' 값이 비어 있습니다.")

    if errors:
        print("[sync-data] 검증 실패:", file=sys.stderr)
        for e in errors:
            print("  -", e, file=sys.stderr)
        return 1

    body = json.dumps(items, ensure_ascii=False, indent=2)
    js = (
        "/* 자동 생성 파일 — 직접 수정하지 마세요.\n"
        " * 원본: data/products.json  ·  갱신: python3 tools/sync-data.py\n"
        " * HTTP 배포에서는 products.json을 fetch 하고, file:// 직접 열기에서만 이 파일을 사용합니다. */\n"
        f"window.SALIMPICK_PRODUCTS = {body};\n"
    )
    DST.write_text(js, encoding="utf-8")
    print(f"[sync-data] {len(items)}개 항목 → {DST.relative_to(BASE)} 갱신 완료")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
