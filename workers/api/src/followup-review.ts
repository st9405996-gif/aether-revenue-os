type FollowupReviewDatabase = D1Database;

type DueFollowup = {
  step_id: string;
  sequence_id: string;
  email_draft_id: string;
  recipient_email: string;
  scheduled_at: string;
};

export async function collectDueFollowupReviews(
  db: FollowupReviewDatabase,
  now = new Date().toISOString()
): Promise<{ queued: number; suppressed: number }> {
  const due = await db.prepare(
    `SELECT st.id AS step_id, st.sequence_id, st.email_draft_id,
            seq.recipient_email, st.scheduled_at
       FROM followup_steps st
       JOIN followup_sequences seq ON seq.id = st.sequence_id
      WHERE st.status = 'scheduled'
        AND st.scheduled_at IS NOT NULL
        AND st.scheduled_at <= ?
        AND seq.status = 'active'
        AND NOT EXISTS (
          SELECT 1 FROM followup_review_queue q
           WHERE q.followup_step_id = st.id
        )
      ORDER BY st.scheduled_at ASC
      LIMIT 50`
  ).bind(now).all<DueFollowup>();

  let queued = 0;
  let suppressed = 0;
  for (const step of due.results ?? []) {
    const email = step.recipient_email.trim().toLowerCase();
    const domain = email.split("@").pop() ?? "";
    const [emailSuppression, domainSuppression] = await Promise.all([
      db.prepare("SELECT id FROM suppression_list WHERE email = ? COLLATE NOCASE LIMIT 1")
        .bind(email).first(),
      db.prepare(
        "SELECT id FROM suppression_domains WHERE lower(?) = lower(domain) OR lower(?) LIKE '%.' || lower(domain) LIMIT 1"
      ).bind(domain, domain).first()
    ]);

    if (emailSuppression || domainSuppression) {
      const timestamp = now;
      await db.batch([
        db.prepare("UPDATE followup_sequences SET status='suppressed', updated_at=? WHERE id=? AND status='active'")
          .bind(timestamp, step.sequence_id),
        db.prepare("UPDATE followup_steps SET status='cancelled', updated_at=? WHERE sequence_id=? AND status IN ('approved','scheduled')")
          .bind(timestamp, step.sequence_id),
        db.prepare(
          "INSERT INTO audit_logs (id, actor_email, action, target_type, target_id, details_json, created_at) VALUES (?, 'revenue-os-scheduler', 'followup.suppressed.before_review', 'followup_sequence', ?, ?, ?)"
        ).bind(crypto.randomUUID(), step.sequence_id, JSON.stringify({
          reason: emailSuppression ? "email_suppressed" : "domain_suppressed",
          step_id: step.step_id
        }), timestamp)
      ]);
      suppressed++;
      continue;
    }

    const result = await db.prepare(
      "INSERT OR IGNORE INTO followup_review_queue (id, followup_step_id, sequence_id, email_draft_id, recipient_email, due_at, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'pending_review', ?, ?)"
    ).bind(
      crypto.randomUUID(), step.step_id, step.sequence_id, step.email_draft_id,
      email, step.scheduled_at, now, now
    ).run();

    if (result.meta.changes) {
      await db.prepare(
        "INSERT INTO audit_logs (id, actor_email, action, target_type, target_id, details_json, created_at) VALUES (?, 'revenue-os-scheduler', 'followup.due_for_human_review', 'followup_step', ?, ?, ?)"
      ).bind(crypto.randomUUID(), step.step_id, JSON.stringify({
        sequence_id: step.sequence_id,
        email_draft_id: step.email_draft_id,
        outbound_action: "none"
      }), now).run();
      queued++;
    }
  }

  return { queued, suppressed };
}
