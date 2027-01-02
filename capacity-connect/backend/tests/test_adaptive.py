from __future__ import annotations

from app.engines.adaptive import choose_next_question, next_difficulty, public_question


def test_difficulty_rules():
    assert next_difficulty(3, 90)[0] == 4 and "increased" in next_difficulty(3, 90)[1]
    assert next_difficulty(3, 40)[0] == 2 and next_difficulty(3, 40)[2] is True
    assert next_difficulty(3, 70)[0] == 3 and "maintained" in next_difficulty(3, 70)[1]
    assert next_difficulty(5, 100)[0] == 5
    assert next_difficulty(1, 0)[0] == 1


def test_no_repeats_and_coverage():
    qs = [{"id": str(i), "difficulty": i, "skill_id": "a" if i < 3 else "b",
           "order_index": i, "prompt": f"q{i}", "type": "mcq", "points": 10,
           "options": [{"id": "x", "label": "x"}]} for i in range(1, 6)]
    picked = choose_next_question(qs, ["1", "2", "3"], 2, ["a"], 10, 3)
    assert picked and picked["id"] not in ("1", "2", "3") and picked["skill_id"] == "b"
    assert choose_next_question(qs, [str(i) for i in range(1, 6)], 2, [], 10, 5) is None
    assert choose_next_question(qs, [], 2, [], 3, 3) is None


def test_public_question_strips_answer_keys():
    q = {"id": "1", "prompt": "p", "type": "mcq", "difficulty": 2, "points": 10,
         "options": [{"id": "a", "label": "A", "is_correct": True}], "hint": "secret hint"}
    assert "is_correct" not in public_question(q)["options"][0]
    assert "hint" not in public_question(q)
    assert public_question(q, with_hint=True)["hint"] == "secret hint"


def test_adaptive_quiz_session_records_history(client, student, trainer):
    a = [x for x in client.get("/api/v1/assessments", headers=student).json()["items"]
         if x["adaptive_enabled"]][0]
    att = client.post(f"/api/v1/assessments/{a['id']}/attempts", headers=student).json()
    assert att["adaptive"] is True
    questions = client.get(f"/api/v1/assessments/{a['id']}", headers=trainer).json()["questions"]
    for i in range(3):
        nq = client.get(f"/api/v1/attempts/{att['id']}/next-question", headers=student).json()["question"]
        assert nq and "is_correct" not in str(nq)
        q = next(q for q in questions if q["id"] == nq["id"])
        correct = [o["id"] for o in q["options"] if o["is_correct"]]
        client.post(f"/api/v1/attempts/{att['id']}/answer", headers=student,
                    json={"question_id": nq["id"], "selected_option_ids": correct, "text_answer": ""})
    state = client.get(f"/api/v1/attempts/{att['id']}", headers=student).json()["adaptive_state"]
    assert len(state["difficulty_history"]) == 3
    assert state["current_difficulty"] == 5
    assert len(set(state["seen_question_ids"])) == 3
