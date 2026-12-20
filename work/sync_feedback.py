#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""고등 국어 문법 — '의견 남기기' Google Form 응답을 Google Sheets로 옮긴다.

Google Forms API는 폼과 시트를 자동으로 연결(linkedSheetId)해 주지 않으므로,
gog 명령으로 새 응답만 골라 시트에 덧붙인다. 이미 옮긴 응답은 응답 ID로 걸러
여러 번 실행해도 중복이 생기지 않는다.

사용: python3 apps/korean-grammar-web/work/sync_feedback.py
"""
import json
import subprocess
import sys
from datetime import datetime, timedelta, timezone

FORM_ID = "1UO0uqYKS3NT-ixaiIlTVcS0HsvBvhlC0WjrjerQymyQ"
SPREADSHEET_ID = "1rIhW2rMC2Xz8wJFP3uTfKsvQTWPwGL3QK_9qXuwbmTM"
SHEET_TAB = "시트1"
HEADER = ["접수 시각", "이름 (선택)", "의견", "응답 ID"]
KST = timezone(timedelta(hours=9))


def run_gog(args, readonly=False):
    """gog를 실행하고 JSON 결과를 돌려준다."""
    cmd = ["gog"]
    if readonly:
        cmd.append("--readonly")
    cmd += args
    p = subprocess.run(cmd, capture_output=True, text=True)
    out = (p.stdout or "").strip()
    try:
        res = json.loads(out)
    except Exception:
        raise SystemExit(f"gog 출력을 읽지 못했습니다 (exit {p.returncode}): {out[:300]} {p.stderr[:300]}")
    if not res.get("ok"):
        raise SystemExit(f"gog 실패: {res.get('code')} {res.get('message')}")
    return res.get("data") or {}


def list_responses():
    out = []
    page = ""
    while True:
        args = ["forms", "responses", "list", FORM_ID, "--json", "--max", "100"]
        if page:
            args += ["--page", page]
        data = run_gog(args, readonly=True)
        out.extend(data.get("responses") or [])
        page = data.get("nextPageToken") or ""
        if not page:
            break
    return out


def question_titles():
    """questionId -> 질문 제목."""
    data = run_gog(["forms", "get", FORM_ID, "--json"], readonly=True)
    form = data.get("form") or data
    titles = {}
    for item in form.get("items") or []:
        q = (item.get("questionItem") or {}).get("question") or {}
        qid = q.get("questionId")
        if qid:
            titles[qid] = item.get("title") or ""
    return titles


def cell_text(answer):
    vals = []
    for a in (answer.get("textAnswers") or {}).get("answers") or []:
        v = a.get("value")
        if v:
            vals.append(v)
    return ", ".join(vals)


def kst_time(iso):
    if not iso:
        return ""
    try:
        dt = datetime.fromisoformat(iso.replace("Z", "+00:00"))
        return dt.astimezone(KST).strftime("%Y-%m-%d %H:%M")
    except Exception:
        return iso


def existing_rows():
    rng = f"{SHEET_TAB}!A1:D5000"
    data = run_gog(["sheets", "get", SPREADSHEET_ID, rng, "--json"], readonly=True)
    rows = data.get("values")
    if rows is None:
        # gog 결과 모양이 다를 때를 위한 대비
        rows = ((data.get("result") or {}).get("values")) or []
    return rows


def main():
    titles = question_titles()
    responses = list_responses()
    rows = existing_rows()

    # 머리글이 없으면 쓴다
    have_header = bool(rows) and rows[0][:1] == [HEADER[0]]
    if not have_header:
        run_gog(["sheets", "update", SPREADSHEET_ID,
                 f"{SHEET_TAB}!A1:D1", "--values-json",
                 json.dumps([HEADER], ensure_ascii=False)])
        rows = [HEADER] + rows

    done = set(r[-1] for r in rows[1:] if r and len(r) >= 4)

    new_rows = []
    for resp in sorted(responses, key=lambda r: r.get("createTime") or ""):
        rid = resp.get("responseId") or ""
        if not rid or rid in done:
            continue
        name, opinion = "", ""
        for qid, ans in (resp.get("answers") or {}).items():
            title = titles.get(qid, "")
            text = cell_text(ans)
            if "이름" in title:
                name = text
            else:
                opinion = (opinion + "\n" + text).strip() if opinion else text
        new_rows.append([kst_time(resp.get("createTime")), name, opinion, rid])
        done.add(rid)

    if new_rows:
        run_gog(["sheets", "append", SPREADSHEET_ID, f"{SHEET_TAB}!A1",
                 "--values-json", json.dumps(new_rows, ensure_ascii=False),
                 "--input", "RAW"])
    print(f"responses={len(responses)} newly_synced={len(new_rows)}")


if __name__ == "__main__":
    main()
