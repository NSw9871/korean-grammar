#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""단어 배열(order) 40문항 — 정답 유일성·난이도 곡선 검증 스크립트

1) 각 order 문항의 조건(cond)을 품사 토큰으로 나누고, 카드별 품사 주석(work/order_design.json 의 ann)을 붙여
   조건을 만족하는 카드 배열이 정확히 하나(정답 answer)뿐인지 전수 탐색(backtracking)으로 확인한다.
2) '어절 형태' 규칙을 함께 적용한다(학교 문법 기준):
   - 조사는 체언(명사·대명사·수사) 뒤에 온다. (이다·이시다 같은 서술격 조사도 같다)
   - 조사 이형태 호응: 이/가, 은/는, 을/를, 과/와, 아/야, 이다/다, 으로/로 (앞말 받침에 따라 갈린다)
   - 관형사·활용형(관형형)은 뒤에 체언이 와야 한다. (문장 끝 서술어 자리에 못 온다)
   - 용언의 서술형·명령형·청유형은 문장 끝에만, 연결형·부사형은 뒤에 용언이 와야 한다.
   - 의존 명사(단위성 의존 명사 포함)는 관형사·관형형·수사의 수식을 받는다.
3) 난이도 곡선(표시 단계 1~10 기초 / 11~25 중급 / 26~40 심화)의 카드 수·함정 수 기준을 검사한다.
4) index.html 의 order 문항이 이 설계 파일과 일치하는지도 확인한다.

통과 기준: 모든 문항의 유효 배열 수 == 1 이고 그 배열이 answer 와 같을 것.
"""
import json
import os
import re
import sys
from itertools import permutations

HERE = os.path.dirname(os.path.abspath(__file__))
HTML_PATH = os.path.join(HERE, "..", "index.html")
DESIGN_PATH = os.path.join(HERE, "order_design.json")

PRIMARY = {"명사", "대명사", "수사", "관형사", "부사", "조사", "감탄사", "동사", "형용사"}
SUPERS = {
    "명사": ["체언", "불변어"], "대명사": ["체언", "불변어"], "수사": ["체언", "불변어"],
    "관형사": ["수식언", "불변어"], "부사": ["수식언", "불변어"],
    "조사": ["관계언", "불변어"], "감탄사": ["독립언", "불변어"],
    "동사": ["용언", "가변어"], "형용사": ["용언", "가변어"],
}
FORMS = {"서술형", "관형형", "연결형", "부사형", "명령형", "청유형"}
# 조사 이형태: 카드 글자 -> ('C' 받침 있는 말 뒤 | 'V' 받침 없는 말 뒤 | 'L' 받침 ㄹ 포함 | 'N' ㄹ 제외 받침)
HARMONY = {
    "이": "C", "가": "V", "은": "C", "는": "V", "을": "C", "를": "V",
    "과": "C", "와": "V", "아": "C", "야": "V",
    "다": "V", "으로": "N", "로": "L",  # '이다'는 받침 유무와 관계없이 쓴다("학생이다"·"의사이다")
}


def norm(t):
    return t.replace(" ", "").strip()


def parse_ann(ann):
    """'품사>하위>세부|활용형태' -> (labels set, form)"""
    form = None
    body = ann
    if "|" in ann:
        body, form = ann.split("|", 1)
        form = form.strip()
    parts = [p.strip() for p in body.split(">") if p.strip()]
    if parts[0] not in PRIMARY:
        raise ValueError("알 수 없는 품사: " + ann)
    if form is not None and form not in FORMS:
        raise ValueError("알 수 없는 활용형태: " + ann)
    labels = {norm(p) for p in parts}
    labels.update(norm(p) for p in SUPERS[parts[0]])
    return labels, form


def has_batchim(word):
    ch = word[-1]
    code = ord(ch) - 0xAC00
    if 0 <= code < 11172:
        return (code % 28) != 0
    return False  # 한글 음절이 아니면 받침 없음으로 본다


def jong(word):
    ch = word[-1]
    code = ord(ch) - 0xAC00
    if 0 <= code < 11172:
        return (code % 28)
    return 0


def harmony_ok(particle, prev_word):
    req = HARMONY.get(particle)
    if req is None:
        return True
    if prev_word is None:
        return False
    j = jong(prev_word)
    if req == "C":
        return j != 0
    if req == "V":
        return j == 0
    if req == "L":  # 로: 받침 없음 또는 ㄹ
        return j == 0 or j == 8
    if req == "N":  # 으로: 받침 있음, ㄹ 제외
        return j != 0 and j != 8
    return True


def enumerate_valid(cards, anns, cond, k):
    tokens = [norm(t) for t in cond.split("+")]
    labels, forms = [], []
    for a in anns:
        l, f = parse_ann(a)
        labels.append(l)
        forms.append(f)
    n = len(cards)
    if len(tokens) != k:
        return None, "조건 토큰 수(%d)와 정답 카드 수(%d) 불일치" % (len(tokens), k)

    # 토큰별 후보 카드
    cand = [[i for i in range(n) if tokens[s] in labels[i]] for s in range(k)]
    valid = []

    def ok_prefix(seq, s):
        i = seq[-1]
        f = forms[i]
        # 활용형태 규칙
        if f == "관형형":
            if s + 1 >= k:
                return False
            return True  # 다음 자리에서 체언 여부 확인(아래에서 검사)
        if f in ("서술형", "명령형", "청유형"):
            if s != k - 1:
                return False
        if f in ("연결형", "부사형"):
            return True  # 다음 카드 검사에서 용언 여부 확인
        return True

    def ok_pair(prev_i, cur_i, s):
        """prev_i: s-1 자리 카드, cur_i: s 자리 카드"""
        pf, cf = forms[prev_i], forms[cur_i]
        pl, cl = labels[prev_i], labels[cur_i]
        # 관형형은 뒤에 체언
        if pf == "관형형" and "체언" not in cl:
            return False
        # 연결형·부사형은 뒤에 용언
        if pf in ("연결형", "부사형") and "용언" not in cl:
            return False
        # 조사는 앞에 체언
        if "조사" in cl or (cl & {"격조사", "보조사", "접속조사"}):
            if "체언" not in pl:
                return False
            if not harmony_ok(cards[cur_i], cards[prev_i]):
                return False
        return True

    def check_full(seq):
        # 관형사 연쇄는 체언으로 끝나야 한다
        for s, i in enumerate(seq):
            if "관형사" in labels[i]:
                t = s
                while t < k and ("관형사" in labels[seq[t]] or forms[seq[t]] == "관형형"):
                    t += 1
                if t >= k or "체언" not in labels[seq[t]]:
                    return False
            # 의존 명사는 앞에 수식어(관형사·수사·관형형)가 와야 한다
            if "의존명사" in labels[i]:
                if s == 0:
                    return False
                p = seq[s - 1]
                if not (("관형사" in labels[p]) or ("수사" in labels[p]) or forms[p] == "관형형"):
                    return False
            # 서술격 조사는 체언 뒤
            if "서술격조사" in labels[i]:
                if s == 0 or "체언" not in labels[seq[s - 1]]:
                    return False
        return True

    def dfs(s, used, seq):
        if s == k:
            if check_full(seq):
                valid.append(tuple(seq))
            return
        for i in cand[s]:
            if i in used:
                continue
            if not ok_prefix(seq + [i], s):
                continue
            if s > 0 and not ok_pair(seq[-1], i, s):
                continue
            # 의존 명사 자리에서 앞 카드 수식 조건 조기 검사
            if "의존명사" in labels[i]:
                p = seq[-1] if s > 0 else None
                if p is None or not (("관형사" in labels[p]) or ("수사" in labels[p]) or forms[p] == "관형형"):
                    continue
            # 서술격 조사 앞 체언 조기 검사
            if "서술격조사" in labels[i]:
                if s == 0 or "체언" not in labels[seq[-1]]:
                    continue
            dfs(s + 1, used | {i}, seq + [i])

    dfs(0, set(), [])
    return valid, None


def main():
    design = json.load(open(DESIGN_PATH, encoding="utf-8"))
    items = design["items"]
    html = open(HTML_PATH, encoding="utf-8").read()
    m = re.search(r"const STAGES = (\[.*?\n\]);\n", html, re.S)
    if not m:
        print("FAIL: index.html 에서 STAGES 를 찾지 못함")
        return 1
    stages = json.loads(m.group(1))
    order_ids = []
    pos_of = {}
    for pos, st in enumerate(stages, 1):
        for it in st["items"]:
            if it["type"] == "order":
                order_ids.append(it["id"])
                pos_of[it["id"]] = (pos, st["id"], st["title"])
    fails = []
    print("=" * 96)
    print("단어 배열(order) 40문항 — 정답 유일성 · 난이도 곡선 검사")
    print("=" * 96)

    if set(order_ids) != set(items.keys()):
        fails.append("설계 파일의 문항 ID 집합과 index.html order 문항이 다름: %s" %
                     sorted(set(order_ids) ^ set(items.keys())))

    by_id = {it["id"]: it for st in stages for it in st["items"]}
    rows = []
    for iid in order_ids:
        it = by_id[iid]
        d = items.get(iid)
        if d is None:
            fails.append(iid + ": 설계 없음")
            continue
        cards, ans, cond = d["cards"], d["answer"], d["cond"]
        anns = d["ann"]
        pos, sid, title = pos_of[iid]
        # 기본 무결성
        if len(cards) != len(set(cards)):
            fails.append(iid + ": 카드 글자 중복")
        if len(anns) != len(cards):
            fails.append(iid + ": 카드 수와 주석 수 불일치")
        if sorted(ans) != list(range(len(ans))):
            fails.append(iid + ": answer 가 0..k-1 순서가 아님")
        k = len(ans)
        valid, err = enumerate_valid(cards, anns, cond, k)
        if err:
            fails.append(iid + ": " + err)
            continue
        unique = (len(valid) == 1 and list(valid[0]) == ans)
        if not unique:
            fails.append(iid + ": 유효 배열 %d개 (정답 일치 %s): %s" %
                         (len(valid), (list(valid[0]) == ans) if valid else False,
                          [ [cards[i] for i in v] for v in valid[:5] ]))
        # index.html 문항과의 일치
        for key in ("cards", "answer", "cond", "exp", "base"):
            if it.get(key) != d.get(key):
                fails.append(iid + ": index.html " + key + " 값이 설계와 다름")
        # 표시 단계(위치) 기준 밴드
        if pos <= 10:
            band = "기초"
            ok_band = (4 <= k <= 5) and (1 <= len(cards) - k <= 2)
        elif pos <= 25:
            band = "중급"
            ok_band = (5 <= k <= 6) and (len(cards) - k >= 2)
        else:
            band = "심화"
            ok_band = (5 <= k <= 7) and (2 <= len(cards) - k <= 3)
        if not ok_band:
            fails.append(iid + ": %s 밴드 기준 위반 (정답 %d장, 함정 %d장)" % (band, k, len(cards) - k))
        # 수관형사 표기 규칙(35단계 외에는 cond·cards 에 '수관형사' 금지)
        if not iid.startswith("s35q") and ("수관형사" in cond or any("수관형사" in c for c in cards)):
            fails.append(iid + ": 35단계 외 문항에 '수관형사' 표기")
        # 함정 카드가 조건 토큰에 전혀 안 걸리는지(정보용)
        tokens = [norm(t) for t in cond.split("+")]
        trap_hits = []
        for i in range(k, len(cards)):
            lab, _f = parse_ann(anns[i])
            hit = [t for t in set(tokens) if t in lab]
            if hit:
                trap_hits.append(cards[i] + "→" + "/".join(sorted(hit)))
        rows.append((pos, iid, band, k, len(cards) - k, cond,
                     "유일" if unique else "중복", "; ".join(trap_hits) if trap_hits else "-",
                     " / ".join(cards[i] for i in ans)))

    print("%-3s %-6s %-4s %-4s %-4s %-8s %s" % ("단계", "문항", "구분", "정답", "함정", "유일성", "조건 → 정답 문장"))
    print("-" * 96)
    for pos, iid, band, k, tr, cond, uq, hits, sent in rows:
        print("%-4d %-6s %-4s %-4d %-4d %-8s %s" % (pos, iid, band, k, tr, uq, cond))
        print("     정답: %s   | 잡히는 함정: %s" % (sent, hits))
    print("-" * 96)
    # 밴드별 요약
    for band in ("기초", "중급", "심화"):
        rs = [r for r in rows if r[2] == band]
        ks = [r[3] for r in rs]
        ts = [r[4] for r in rs]
        print("%s: %d문항 · 정답 카드 %d~%d장 · 함정 %d~%d장" %
              (band, len(rs), min(ks), max(ks), min(ts), max(ts)))
    print("=" * 96)
    if fails:
        print("실패 %d건:" % len(fails))
        for f in fails:
            print("  FAIL:", f)
        return 1
    print("총 %d문항 전수 유일성 검사 통과 — ALL PASS" % len(rows))
    return 0


if __name__ == "__main__":
    sys.exit(main())
