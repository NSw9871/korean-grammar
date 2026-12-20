#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2026-12-20 답 노출(스포일러) 수정 + blank 발문 통일 + 군더더기 정리.

- 모든 blank 문항의 발문(q)을 '다음 빈 칸에 들어갈 말을 채우세요.'로 통일한다.
- 발문·지문에 정답이 그대로 노출되던 blank 문항(s4q3, s6q3, s8q3, s25q3, s27q3, s34q3, s50q3)을 고친다.
- 지문 속 설명에 정답 단서가 그대로 보이던 문항(s2q3, s3q3, s24q3, s33q3, s37q3)을 다듬는다.
- 발문이 정답/선지 제거 힌트를 주던 mc 문항(s1q1, s3q1, s26q1, s35q1, s40q1)을 간결하게 고친다.
"""
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
HTML_PATH = HERE.parent / "index.html"
html = HTML_PATH.read_text(encoding="utf-8")

m = re.search(r"const STAGES = (\[.*?\n\]);\n", html, re.S)
assert m, "STAGES not found"
data = json.loads(m.group(1))
by_id = {it["id"]: it for s in data for it in s["items"]}

BLANK_Q = "다음 빈 칸에 들어갈 말을 채우세요."

# 1) blank 발문 통일
n_blank = 0
for s in data:
    for it in s["items"]:
        if it["type"] == "blank":
            it["q"] = BLANK_Q
            n_blank += 1

# 2) 문항별 수정
by_id["s1q1"]["q"] = "밑줄 친 '읽은'의 품사를 고르세요."
by_id["s3q1"]["q"] = "밑줄 친 '만'의 갈래를 고르세요."
by_id["s26q1"]["q"] = "밑줄 친 '우리'의 갈래를 고르세요."
by_id["s35q1"]["q"] = "밑줄 친 '옛'의 갈래를 고르세요."
by_id["s40q1"]["q"] = "밑줄 친 '의'의 갈래를 고르세요."

by_id["s2q3"]["sent"] = [
    "수식언 가운데 체언만을 꾸미는 것은 ___이며,",
    "주로 용언을 꾸미는 것은 ___이다.",
    "'새 신발'의 '새'와 '아주 빠른'의 '아주'가 그렇게 갈린다.",
]

by_id["s3q3"]["sent"][1] = "다만 서술격 조사 '이다'는 '이고·이니'처럼 활용하므로 ___다."

by_id["s4q3"]["sent"] = [
    "'노력한 만큼 성과를 얻었다'의 '만큼'은 관형사형 '노력한'의 수식을 받으므로 ___이고,",
    "'친구만큼 열심히'의 '만큼'은 체언에 직접 붙어 쓰이므로 ___이다.",
]
by_id["s4q3"]["chips"] = ["의존 명사", "조사", "부사", "수사", "대명사"]
by_id["s4q3"]["a"] = ["의존 명사", "조사"]
by_id["s4q3"]["exp"] = (
    "관형사형 '노력한'의 수식을 받는 '만큼'은 '정도'의 뜻을 더하는 의존 명사이므로 "
    "'노력한 만큼'처럼 앞말과 띄어 쓴다. 반면 '친구만큼'의 '만큼'은 체언 '친구'에 직접 붙어 "
    "비교의 뜻을 더하는 부사격 조사다. 같은 '만큼'이라도 관형어의 수식을 받으면 의존 명사, "
    "체언에 붙으면 조사가 된다."
)
by_id["s4q3"]["base"] = "관형어가 꾸미면 의존 명사, 체언에 붙으면 조사"

by_id["s24q3"]["sent"][0] = "'자전거'처럼 눈으로 보고 만질 수 있는 대상의 이름을 ___라 하고,"

by_id["s25q3"]["sent"][1] = (
    "'사과 세 개'의 '개'처럼 앞말의 수식을 받아 수량을 세는 데 쓰이는 명사를 ___라 한다."
)

by_id["s33q3"]["sent"] = [
    "'숙제를 해 버렸다'의 '버리다'는 앞말의 뜻을 보태는 ___이고,",
    "'꼭 가고 싶다'의 '싶다'는 앞말의 뜻을 보태는 ___이다.",
]

by_id["s37q3"]["sent"] = [
    "'매우'처럼 문장에서 다른 말 하나만을 꾸미는 부사는 ___이고,",
    "'학교에'처럼 체언에 조사가 붙어 꾸미는 구실을 하는 말은 ___이다.",
]

by_id["s50q3"]["sent"][1] = "'새·빨리'처럼 다른 말을 꾸며 주는 품사를 묶어 ___이라 한다."

new_json = json.dumps(data, ensure_ascii=False, indent=1)
html2 = html[:m.start(1)] + new_json + html[m.end(1):]
assert html2 != html
HTML_PATH.write_text(html2, encoding="utf-8")
print("blank q unified:", n_blank)
print("written:", HTML_PATH)
