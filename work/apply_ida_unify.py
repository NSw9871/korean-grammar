#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2026-12-20 서술격 조사 '이다' 표기 통일.

사용자 요청: "여기서 서술격조사가 '다'로 되어 있는데, 특별히 문법적으로 어색하지 않으면
서술격조사는 '이다'로 표기하자" (s4q4 카드: 오늘 | 이 | 좋은 | 기회 | 다)

- s4q4 order 카드 '다' → '이다', 해설도 '이다' 기준으로 수정.
- 체언 뒤에서 서술격 조사 '다'로 줄여 쓴 곳(기회다·명사다·동사다·조사다 등)을 '이다'로 통일.
- 받침 호응 비교 문항 s43q4('이다/다')는 문항 의도(함정 카드 '다')를 그대로 유지.
- order_design.json 의 exp/base(및 s4q4 cards)도 같은 규칙으로 맞춘다.
"""
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
HTML_PATH = HERE.parent / "index.html"
DESIGN_PATH = HERE / "order_design.json"

# 체언 뒤 '다'로 줄여 쓴 서술격 조사 토큰 → '이다' 표기
TOKEN_MAP = {
    "1개다": "1개이다", "9품사다": "9품사이다", "가변어다": "가변어이다", "갈래다": "갈래이다",
    "감탄사다": "감탄사이다", "개다": "개이다", "격조사다": "격조사이다", "경우다": "경우이다",
    "관형사다": "관형사이다", "관형어다": "관형어이다", "기회다": "기회이다", "다의어다": "다의어이다",
    "단서다": "단서이다", "단어다": "단어이다", "대명사다": "대명사이다", "동사다": "동사이다",
    "동음이의어다": "동음이의어이다", "명사다": "명사이다", "목적어다": "목적어이다",
    "문장부사다": "문장부사이다", "보조사다": "보조사이다", "부사다": "부사이다", "부사어다": "부사어이다",
    "불변어다": "불변어이다", "서수사다": "서수사이다", "서술어다": "서술어이다",
    "수관형사다": "수관형사이다", "수사다": "수사이다", "원리다": "원리이다", "전체다": "전체이다",
    "주어다": "주어이다", "지시관형사다": "지시관형사이다", "지시대명사다": "지시대명사이다",
    "층위다": "층위이다", "형용사다": "형용사이다", "하나다": "하나이다", "조사다": "조사이다",
    "어미다": "어미이다",
}
TOKEN_RE = re.compile(
    r"(?<![가-힣A-Za-z0-9])(" + "|".join(sorted(map(re.escape, TOKEN_MAP), key=len, reverse=True)) + r")(?![가-힣A-Za-z0-9])"
)
# 괄호·따옴표로 끝난 말 뒤의 '다' (관형사(수관형사)다, 조사 '아'다, '아/야'다 등)
CLOSE_RE = re.compile(r"([)\]'”’])\s*다(?=[\s.,?!]|$)")
# 두 문장은 문맥에 맞게 직접 다듬는다.
EXACT = {
    # s42q3 해설: "'의'와 '이다'다" → '이다'이다 꼴이 어색해 문장을 다듬는다
    "보조사는 뜻을 더하기만 하고, 관형격·서술격 조사는 각각 '의'와 '이다'다.":
        "보조사는 뜻을 더하기만 하고, 관형격 조사는 '의', 서술격 조사는 '이다'로 쓴다.",
    # 빈칸 문항의 서술격 조사 '다' (s3q3, s9q3) → '이다'
    "활용하므로 ___다.": "활용하므로 ___이다.",
    "꾸미므로 ___다.": "꾸미므로 ___이다.",
    # s4q4 cards/exp 는 아래에서 문항 단위로 직접 처리
}


def convert(s):
    if not isinstance(s, str):
        return s, 0
    orig = s
    n = 0
    for k, v in EXACT.items():
        if k in s:
            s = s.replace(k, v)
            n += 1
    s2, c = TOKEN_RE.subn(lambda m: TOKEN_MAP[m.group(0)], s)
    s, n = s2, n + c
    s2, c = CLOSE_RE.subn(lambda m: m.group(1) + "이다", s)
    s, n = s2, n + c
    return s, (n if s != orig else 0)


def walk_strings(o, fn):
    if isinstance(o, str):
        return fn(o)
    if isinstance(o, list):
        return [walk_strings(v, fn) for v in o]
    if isinstance(o, dict):
        return {k: walk_strings(v, fn) for k, v in o.items()}
    return o


def convert_tree(o, changes, where):
    if isinstance(o, str):
        new, n = convert(o)
        if new != o:
            changes.append((where, o, new))
        return new
    if isinstance(o, list):
        return [convert_tree(v, changes, where + "[%d]" % i) for i, v in enumerate(o)]
    if isinstance(o, dict):
        return {k: convert_tree(v, changes, where + "." + k) for k, v in o.items()}
    return o


def main():
    html = HTML_PATH.read_text(encoding="utf-8")
    m = re.search(r"const STAGES = (\[.*?\n\]);\n", html, re.S)
    assert m, "STAGES not found"
    data = json.loads(m.group(1))
    by_id = {it["id"]: it for s in data for it in s["items"]}

    # ---------- 문항 단위 특별 처리 ----------
    # s4q4: 카드 '다' → '이다'
    s4q4 = by_id["s4q4"]
    assert s4q4["cards"] == ["오늘", "이", "좋은", "기회", "다", "좋다", "은"], s4q4["cards"]
    s4q4["cards"] = ["오늘", "이", "좋은", "기회", "이다", "좋다", "은"]
    s4q4["exp"] = (
        "'오늘이 좋은 기회이다'가 조건에 맞는 문장이다. '오늘'은 주격 조사 '이'가 붙어 명사로 쓰였고"
        "('오늘 출발한다'에서는 부사), '이'는 주격 조사, '좋은'은 형용사 '좋다'가 관형사형 어미 '-은'으로 "
        "활용해 명사 '기회'를 꾸미는 말(품사는 형용사), '이다'는 체언 '기회' 뒤에 붙은 서술격 조사이다. "
        "'좋다'는 활용하지 않은 기본형이라 '기회' 앞에 바로 올 수 없고, '은'은 보조사여서 주격 조사 자리에 "
        "들어갈 수 없다."
    )

    # ---------- 전체 문자열 변환 ----------
    changes = []
    new_data = convert_tree(data, changes, "stages")

    # s43q4 는 받침 호응 비교 문항: 함정 카드 '다'와 해설의 '다' 비교 설명은 그대로 둔다.
    n43 = next(s for s in new_data if s["id"] == 43)
    it43 = next(i for i in n43["items"] if i["id"] == "s43q4")
    assert it43["cards"] == ["그녀", "는", "아직", "학생", "이다", "다", "가", "을"], it43["cards"]
    assert "'다'도 서술격 조사이지만 받침이 있는 '학생' 뒤에는 '이다'를 쓰므로 호응하지 않는다." in it43["exp"]
    assert it43["base"] == "서술격 조사 '이다/다'의 받침 호응"
    # '이다'는 서술격 조사이다. (조사다 → 조사이다) 등 토큰 변환은 적용되되 '다' 비교 문장은 유지된다.

    new_json = json.dumps(new_data, ensure_ascii=False, indent=1)
    html2 = html[:m.start(1)] + new_json + html[m.end(1):]
    HTML_PATH.write_text(html2, encoding="utf-8")

    # ---------- order_design.json ----------
    design = json.loads(DESIGN_PATH.read_text(encoding="utf-8"))
    items = design["items"]
    d_changes = []
    for iid, d in items.items():
        if iid == "s43q4":
            # exp/base 의 일반 토큰 변환만 적용 (cards/cond/ann 유지)
            for k in ("exp", "base"):
                new_v, n = convert(d[k])
                if new_v != d[k]:
                    d_changes.append((iid + "." + k, d[k], new_v))
                d[k] = new_v
            continue
        for k in ("exp", "base"):
            new_v, n = convert(d[k])
            if new_v != d[k]:
                d_changes.append((iid + "." + k, d[k], new_v))
            d[k] = new_v
    # s4q4 cards 도 index.html 과 일치시킨다
    assert items["s4q4"]["cards"] == ["오늘", "이", "좋은", "기회", "다", "좋다", "은"], items["s4q4"]["cards"]
    items["s4q4"]["cards"] = ["오늘", "이", "좋은", "기회", "이다", "좋다", "은"]
    items["s4q4"]["exp"] = s4q4["exp"]
    DESIGN_PATH.write_text(json.dumps(design, ensure_ascii=False, indent=1), encoding="utf-8")

    # ---------- 결과 요약 ----------
    print("index.html 변경 문자열:", len(changes))
    print("order_design.json 변경 문자열:", len(d_changes))
    changed_ids = sorted(set(c[0].split(".")[0].replace("stages[", "").rstrip("]") for c in changes))
    print("바뀐 항목 수:", len(changed_ids))
    HTML_PATH.write_text(html2, encoding="utf-8")


if __name__ == "__main__":
    main()
