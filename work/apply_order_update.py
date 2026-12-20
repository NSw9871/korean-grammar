#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""order_design.json 의 단어 배열(order) 40문항 설계를 apps/korean-grammar/index.html 의 STAGES에 반영한다.
- 기존 파일은 work/index_before_order_difficulty.html 로 백업한다(이미 있으면 덮어쓰지 않음).
- STAGES JSON은 현재 파일과 같은 형식(json.dumps indent=1, ensure_ascii=False)으로 다시 쓴다.
"""
import json
import os
import re
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
HTML_PATH = os.path.join(HERE, "..", "index.html")
DESIGN_PATH = os.path.join(HERE, "order_design.json")
BACKUP_PATH = os.path.join(HERE, "index_before_order_difficulty.html")

FIELDS = ("cards", "answer", "cond", "exp", "base")


def main():
    html = open(HTML_PATH, encoding="utf-8").read()
    m = re.search(r"const STAGES = (\[.*?\n\]);\n", html, re.S)
    if not m:
        print("STAGES를 찾지 못했습니다.")
        return 1
    stages = json.loads(m.group(1))
    design = json.load(open(DESIGN_PATH, encoding="utf-8"))["items"]

    if not os.path.isfile(BACKUP_PATH):
        shutil.copyfile(HTML_PATH, BACKUP_PATH)
        print("백업:", BACKUP_PATH)

    updated = 0
    for st in stages:
        for it in st["items"]:
            if it.get("type") != "order":
                continue
            d = design.get(it["id"])
            if not d:
                print("설계 누락:", it["id"])
                return 1
            for k in FIELDS:
                it[k] = d[k]
            updated += 1
    if updated != 40:
        print("order 문항 수가 40이 아닙니다:", updated)
        return 1

    new_json = json.dumps(stages, ensure_ascii=False, indent=1)
    html2 = html[:m.start(1)] + new_json + html[m.end(1):]
    open(HTML_PATH, "w", encoding="utf-8").write(html2)
    print("반영 완료: order 문항 %d개 · 파일 크기 %d → %d" % (updated, len(html), len(html2)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
