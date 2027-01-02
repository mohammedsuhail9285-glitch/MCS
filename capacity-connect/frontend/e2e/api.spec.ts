import { expect, test } from '@playwright/test';

/** P0 exit journey plus security/P1 invariants against a live persistent backend. */
test('P0: registration → target role → assessment → Skill Twin → recommendation → practical verification → readiness', async ({ request }) => {
  const email = `e2e.${Date.now()}@example.org`;
  const reg = await request.post('auth/register', { data: {
    email, password: 'JourneyPass123', full_name: 'E2E Journey Learner', phone: '', locale: 'en',
  } });
  expect(reg.ok(), await reg.text()).toBeTruthy();
  const studentToken = (await reg.json()).access_token as string;
  const student = { Authorization: `Bearer ${studentToken}` };

  const trainerLogin = await request.post('auth/login', { data: {
    email: 'demo.trainer@capacityconnect.dev', password: 'Demo@Trainer123',
  } });
  expect(trainerLogin.ok()).toBeTruthy();
  const trainer = { Authorization: `Bearer ${(await trainerLogin.json()).access_token as string}` };

  const roles = await request.get('job-roles', { headers: student });
  expect(roles.ok()).toBeTruthy();
  const backend = (await roles.json()).items.find((r: { title: string }) => r.title === 'Backend Engineer');
  expect(backend).toBeTruthy();
  const role = await request.put('students/me/target-role', { headers: student, data: { job_role_id: backend.id } });
  expect(role.ok(), await role.text()).toBeTruthy();
  expect((await role.json()).readiness.readiness_percentage).toBe(0);

  const assessments = await request.get('assessments', { headers: student });
  expect(assessments.ok()).toBeTruthy();
  const quiz = (await assessments.json()).items.find((a: { title: string }) => a.title === 'Python Foundations Quiz');
  expect(quiz).toBeTruthy();
  const answerKey = await request.get(`assessments/${quiz.id}`, { headers: trainer });
  expect(answerKey.ok()).toBeTruthy();
  const key = (await answerKey.json()).questions as {
    id: string; type: string; explanation: string; options: { id: string; is_correct: boolean }[];
  }[];

  const attempt = await request.post(`assessments/${quiz.id}/attempts`, { headers: student });
  expect(attempt.status(), await attempt.text()).toBe(201);
  const attemptId = (await attempt.json()).id as string;
  for (let i = 0; i < 20; i += 1) {
    const next = await request.get(`attempts/${attemptId}/next-question`, { headers: student });
    expect(next.ok()).toBeTruthy();
    const body = await next.json();
    if (body.finished || !body.question) break;
    const q = key.find((x) => x.id === body.question.id)!;
    const data = q.type === 'short_answer'
      ? { question_id: q.id, selected_option_ids: [], text_answer: q.explanation || 'explain the observed problem first' }
      : { question_id: q.id, selected_option_ids: q.options.filter((o) => o.is_correct).map((o) => o.id), text_answer: '' };
    const answer = await request.post(`attempts/${attemptId}/answer`, { headers: student, data });
    expect(answer.ok(), await answer.text()).toBeTruthy();
  }
  const submitted = await request.post(`attempts/${attemptId}/submit`, { headers: student });
  expect(submitted.ok(), await submitted.text()).toBeTruthy();
  expect((await submitted.json()).percentage).toBeGreaterThan(0);
  const twinAfterQuiz = await request.get('skill-twin/me', { headers: student });
  expect(twinAfterQuiz.ok()).toBeTruthy();
  const twin = await twinAfterQuiz.json();
  expect(twin.summary.total_evidence).toBeGreaterThan(0);
  expect(twin.verified_only).toBe(true);

  const gaps = await request.get('skill-gap/me', { headers: student });
  expect(gaps.ok()).toBeTruthy();
  expect((await gaps.json()).gaps.length).toBeGreaterThan(0);

  await request.post('recommendations/refresh', { headers: student });
  const recs = await request.get('recommendations/me', { headers: student });
  expect(recs.ok()).toBeTruthy();
  const recBody = await recs.json();
  expect(recBody.source).toBe('persisted');
  const courseRec = recBody.items.find((r: { course_id: string | null }) => r.course_id);
  expect(courseRec).toBeTruthy();
  const enrolled = await request.post(`courses/${courseRec.course_id}/enroll`, { headers: student });
  expect([201, 200]).toContain(enrolled.status());
  const enrollments = await request.get('enrollments/me', { headers: student });
  expect((await enrollments.json()).items.some((e: { course_id: string }) => e.course_id === courseRec.course_id)).toBe(true);

  const project = (await assessments.json()).items.find((a: { title: string }) => a.title === 'Backend API Project');
  expect(project).toBeTruthy();
  const projectDetail = await request.get(`assessments/${project.id}`, { headers: trainer });
  const rubric = (await projectDetail.json()).rubric;
  expect(rubric.criteria.length).toBeGreaterThan(0);
  const upload = await request.post(`assessments/${project.id}/submissions`, {
    headers: student,
    multipart: {
      assessment_id: project.id,
      title: 'E2E verified backend API project',
      description: 'End-to-end practical evidence created by the automated journey.',
      file: { name: 'project.txt', mimeType: 'text/plain', buffer: Buffer.from('REST API implementation evidence') },
    },
  });
  expect(upload.status(), await upload.text()).toBe(201);
  const submissionId = (await upload.json()).id as string;

  const evaluate = await request.post(`submissions/${submissionId}/evaluate`, {
    headers: trainer,
    data: {
      status: 'final',
      feedback: 'Meets the published rubric criteria.',
      scores: rubric.criteria.map((c: { id: string; max_score: number }) => ({ criterion_id: c.id, score: c.max_score, feedback: 'Satisfied' })),
    },
  });
  expect(evaluate.ok(), await evaluate.text()).toBeTruthy();
  expect((await evaluate.json()).evidence_created).toBeGreaterThan(0);

  const twinAfterRubric = await request.get('skill-twin/me', { headers: student });
  expect((await twinAfterRubric.json()).summary.total_evidence).toBeGreaterThan(twin.summary.total_evidence);
  const readiness = await request.get('students/me/role-readiness', { headers: student });
  expect(readiness.ok()).toBeTruthy();
  const readinessBody = await readiness.json();
  expect(readinessBody.selected).toBe(true);
  expect(readinessBody.verified_only).toBe(true);
  expect(readinessBody.readiness_percentage).toBeGreaterThan(0);
  expect(readinessBody.last_calculated_at).toBeTruthy();

  const simulation = await request.post('simulations', { headers: student, data: {
    name: 'E2E read-only simulation',
    selections: [{ course_id: courseRec.course_id }],
  } });
  expect(simulation.status(), await simulation.text()).toBe(201);
  expect((await simulation.json()).evidence_created).toBe(0);

  const rbac = await request.post('assessments', { headers: student, data: { title: 'Forbidden assessment' } });
  expect(rbac.status()).toBe(403);

  const publish = await request.post('portfolios/me/publish', { headers: student, data: {
    display_name: 'E2E Journey Learner', consent: true,
  } });
  expect(publish.status(), await publish.text()).toBe(201);
  const slug = (await publish.json()).slug as string;
  const publicPortfolio = await request.get(`public/portfolios/${slug}`);
  expect(publicPortfolio.ok()).toBeTruthy();
  expect((await publicPortfolio.json()).notice).toContain('student-approved');
  await request.post('portfolios/me/revoke', { headers: student });
  expect((await request.get(`public/portfolios/${slug}`)).status()).toBe(404);
});
