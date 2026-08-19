import { adminClient, getServiceRoleKey, requireAuth } from '../_shared/auth.ts';
import { handleCors } from '../_shared/cors.ts';
import { errorResponse, okResponse } from '../_shared/errors.ts';

type Mode = 'preview' | 'warn' | 'run';

type RequestBody = {
  mode?: Mode;
  challenge_id?: string | null;
  now?: string | null;
};

type ChallengeRow = {
  id: string;
  name: string;
  status: string | null;
  created_by: string;
  stake_type: string;
  stake_description: string | null;
  sessions_per_week: number | null;
  reckoning_enabled: boolean | null;
  reckoning_day: number | null;
  reckoning_hour: number | null;
};

type MemberRow = {
  id: string;
  challenge_id: string;
  user_id: string;
  sessions_completed: number | null;
  total_penalties: number | null;
  fraud_status: string | null;
  users: {
    display_name: string | null;
    username: string | null;
    push_token: string | null;
  } | null;
};

type QueueRow = {
  id: string;
  member_id: string;
  user_id: string;
  status: string;
  penalty_id: string | null;
  warned_at: string | null;
  processed_at: string | null;
  sessions_completed: number;
  sessions_missed: number;
};

type QueueJoinedRow = {
  id: string;
  challenge_id: string;
  member_id: string;
  user_id: string;
  week_start: string;
  week_number: number;
  sessions_required: number;
  sessions_completed: number;
  sessions_missed: number;
  status: string;
  warning_at: string;
  warned_at: string | null;
  reckoning_at: string;
  penalty_id: string | null;
  users: {
    display_name: string | null;
    username: string | null;
    push_token: string | null;
  } | null;
};

type PenaltyRow = {
  id: string;
  user_id: string;
};

type MemberPenaltyStateRow = {
  total_penalties: number | null;
  fraud_status: string | null;
};

function getActorLabel(user: QueueJoinedRow['users']) {
  return user?.display_name?.trim() || user?.username?.trim() || 'Pack member';
}

function getWeekNumber(date: Date) {
  const utcDate = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = utcDate.getUTCDay() || 7;
  utcDate.setUTCDate(utcDate.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utcDate.getUTCFullYear(), 0, 1));
  return Math.ceil((((utcDate.getTime() - yearStart.getTime()) / 86_400_000) + 1) / 7);
}

function getNextReckoningWindow(now: Date, reckoningDay: number | null, reckoningHour: number | null) {
  const targetDay = Math.max(0, Math.min(6, reckoningDay ?? 0));
  const targetHour = Math.max(0, Math.min(23, reckoningHour ?? 20));
  const reckoningAt = new Date(now);
  const daysUntil = (targetDay - now.getDay() + 7) % 7;

  reckoningAt.setDate(now.getDate() + daysUntil);
  reckoningAt.setHours(targetHour, 0, 0, 0);

  if (reckoningAt.getTime() <= now.getTime()) {
    reckoningAt.setDate(reckoningAt.getDate() + 7);
  }

  const warningAt = new Date(reckoningAt.getTime() - 2 * 60 * 60 * 1000);
  const weekStart = new Date(reckoningAt);
  weekStart.setDate(reckoningAt.getDate() - 6);
  weekStart.setHours(0, 0, 0, 0);

  return {
    reckoningAt,
    warningAt,
    weekStart,
    weekNumber: getWeekNumber(weekStart),
  };
}

function buildPenaltyDescription(challenge: ChallengeRow, sessionsMissed: number) {
  const missLabel = `${sessionsMissed} missed session${sessionsMissed === 1 ? '' : 's'}`;
  const customDescription = challenge.stake_description?.trim();

  switch (challenge.stake_type) {
    case 'ice_cream':
      return customDescription || `Sunday reckoning: ${missLabel}. Buy the pack ice cream.`;
    case 'squats_reel':
      return customDescription || `Sunday reckoning: ${missLabel}. Post the 50 squats reel.`;
    case 'custom_vote':
    default:
      return customDescription || `Sunday reckoning: ${missLabel}. Settle the custom pack tax.`;
  }
}

async function insertSystemMessage(
  db: ReturnType<typeof adminClient>,
  input: {
    challengeId: string;
    userId: string;
    eventType: string;
    content: string;
    metadata: Record<string, unknown>;
  },
) {
  const { error } = await db.from('pack_messages').insert({
    challenge_id: input.challengeId,
    user_id: input.userId,
    message_type: 'system',
    is_system_message: true,
    system_event_type: input.eventType,
    content: input.content,
    metadata: input.metadata,
  });

  if (error) {
    throw new Error(error.message);
  }
}

async function logPushIntent(
  db: ReturnType<typeof adminClient>,
  input: {
    challengeId: string;
    userId: string;
    pushToken: string | null | undefined;
    eventType: string;
    title: string;
    body: string;
    data: Record<string, unknown>;
  },
) {
  const { error } = await db.from('push_notification_log').insert({
    challenge_id: input.challengeId,
    user_id: input.userId,
    push_token: input.pushToken ?? null,
    event_type: input.eventType,
    title: input.title,
    body: input.body,
    data: input.data,
    status: input.pushToken ? 'queued' : 'missing_push_token',
  });

  if (error) {
    throw new Error(error.message);
  }
}

async function requireChallengeAdmin(
  db: ReturnType<typeof adminClient>,
  userId: string,
  challengeId: string,
) {
  const { data, error } = await db
    .from('challenge_members')
    .select('id, role')
    .eq('challenge_id', challengeId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data || data.role !== 'admin') {
    throw errorResponse(403, 'FORBIDDEN', 'Only pack admins can run reckoning actions.');
  }
}

async function loadChallenges(
  db: ReturnType<typeof adminClient>,
  challengeId: string | null,
) {
  let query = db
    .from('challenges')
    .select(
      'id, name, status, created_by, stake_type, stake_description, sessions_per_week, reckoning_enabled, reckoning_day, reckoning_hour',
    )
    .eq('reckoning_enabled', true)
    .eq('status', 'active');

  if (challengeId) {
    query = query.eq('id', challengeId);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as ChallengeRow[];
}

async function syncPreviewForChallenge(
  db: ReturnType<typeof adminClient>,
  challenge: ChallengeRow,
  now: Date,
) {
  const sessionsRequired = Math.max(1, challenge.sessions_per_week ?? 1);
  const window = getNextReckoningWindow(now, challenge.reckoning_day, challenge.reckoning_hour);

  const [{ data: membersData, error: membersError }, { data: existingQueueData, error: queueError }] =
    await Promise.all([
      db
        .from('challenge_members')
        .select(
          'id, challenge_id, user_id, sessions_completed, total_penalties, fraud_status, users(display_name, username, push_token)',
        )
        .eq('challenge_id', challenge.id),
      db
        .from('sunday_reckoning_queue')
        .select(
          'id, member_id, user_id, status, penalty_id, warned_at, processed_at, sessions_completed, sessions_missed',
        )
        .eq('challenge_id', challenge.id)
        .eq('week_start', window.weekStart.toISOString().slice(0, 10)),
    ]);

  if (membersError) {
    throw new Error(membersError.message);
  }
  if (queueError) {
    throw new Error(queueError.message);
  }

  const members = (membersData ?? []) as MemberRow[];
  const existingRows = (existingQueueData ?? []) as QueueRow[];
  const existingByMember = new Map(existingRows.map((row) => [row.member_id, row]));

  const queueRows = members
    .map((member) => {
      const sessionsCompleted = Math.max(0, member.sessions_completed ?? 0);
      const sessionsMissed = Math.max(0, sessionsRequired - sessionsCompleted);
      return {
        member,
        sessionsCompleted,
        sessionsMissed,
      };
    })
    .filter((item) => item.sessionsMissed > 0);

  const shortfallMemberIds = new Set(queueRows.map((item) => item.member.id));

  if (queueRows.length > 0) {
    const { error: upsertError } = await db.from('sunday_reckoning_queue').upsert(
      queueRows.map(({ member, sessionsCompleted, sessionsMissed }) => {
        const existing = existingByMember.get(member.id);
        return {
          challenge_id: challenge.id,
          member_id: member.id,
          user_id: member.user_id,
          week_start: window.weekStart.toISOString().slice(0, 10),
          week_number: window.weekNumber,
          sessions_required: sessionsRequired,
          sessions_completed: sessionsCompleted,
          sessions_missed: sessionsMissed,
          reckoning_at: window.reckoningAt.toISOString(),
          warning_at: window.warningAt.toISOString(),
          status:
            existing?.status === 'processed'
              ? 'processed'
              : existing?.status === 'warned'
                ? 'warned'
                : 'queued',
          penalty_id: existing?.penalty_id ?? null,
          warned_at: existing?.warned_at ?? null,
          processed_at: existing?.processed_at ?? null,
        };
      }),
      {
        onConflict: 'challenge_id,member_id,week_start',
      },
    );

    if (upsertError) {
      throw new Error(upsertError.message);
    }
  }

  const dismissableIds = existingRows
    .filter((row) => !shortfallMemberIds.has(row.member_id) && row.status !== 'processed')
    .map((row) => row.id);

  if (dismissableIds.length > 0) {
    const { error: dismissError } = await db
      .from('sunday_reckoning_queue')
      .update({ status: 'dismissed' })
      .in('id', dismissableIds);

    if (dismissError) {
      throw new Error(dismissError.message);
    }
  }

  return {
    challengeId: challenge.id,
    challengeName: challenge.name,
    weekStart: window.weekStart.toISOString().slice(0, 10),
    weekNumber: window.weekNumber,
    reckoningAt: window.reckoningAt.toISOString(),
    warningAt: window.warningAt.toISOString(),
    candidateCount: queueRows.length,
  };
}

Deno.serve(async (req: Request) => {
  const cors = handleCors(req);
  if (cors) return cors;

  if (req.method !== 'POST') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only POST is supported');
  }

  let body: RequestBody;
  try {
    body = (await req.json()) as RequestBody;
  } catch {
    return errorResponse(400, 'INVALID_JSON', 'Request body must be valid JSON');
  }

  const mode = body.mode;
  if (mode !== 'preview' && mode !== 'warn' && mode !== 'run') {
    return errorResponse(400, 'INVALID_MODE', 'mode must be preview, warn, or run');
  }

  try {
    const db = adminClient();
    const authHeader = req.headers.get('Authorization');
    const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const isServiceRole = bearer !== null && bearer === getServiceRoleKey();

    let actorUserId: string | null = null;
    if (!isServiceRole) {
      actorUserId = await requireAuth(req);
    }

    if (!isServiceRole && !body.challenge_id) {
      return errorResponse(
        400,
        'MISSING_CHALLENGE_ID',
        'Admin-triggered reckoning calls must include challenge_id.',
      );
    }

    if (actorUserId && body.challenge_id) {
      await requireChallengeAdmin(db, actorUserId, body.challenge_id);
    }

    const challenges = await loadChallenges(db, body.challenge_id ?? null);
    const now = body.now ? new Date(body.now) : new Date();

    if (Number.isNaN(now.getTime())) {
      return errorResponse(400, 'INVALID_NOW', 'now must be a valid ISO timestamp');
    }

    const summaries: Record<string, unknown>[] = [];

    for (const challenge of challenges) {
      const previewSummary = await syncPreviewForChallenge(db, challenge, now);
      const weekStart = previewSummary.weekStart as string;

      if (mode === 'preview') {
        summaries.push({
          ...previewSummary,
          warnedCount: 0,
          processedCount: 0,
          penaltyCount: 0,
        });
        continue;
      }

      if (mode === 'warn') {
        const { data: queuedRowsData, error: queuedRowsError } = await db
          .from('sunday_reckoning_queue')
          .select(
            'id, challenge_id, member_id, user_id, week_start, week_number, sessions_required, sessions_completed, sessions_missed, status, warning_at, warned_at, reckoning_at, penalty_id, users(display_name, username, push_token)',
          )
          .eq('challenge_id', challenge.id)
          .eq('week_start', weekStart)
          .eq('status', 'queued');

        if (queuedRowsError) {
          throw new Error(queuedRowsError.message);
        }

        const queuedRows = (queuedRowsData ?? []) as QueueJoinedRow[];

        if (queuedRows.length > 0) {
          const { error: warnError } = await db
            .from('sunday_reckoning_queue')
            .update({ status: 'warned', warned_at: now.toISOString() })
            .in(
              'id',
              queuedRows.map((row) => row.id),
            );

          if (warnError) {
            throw new Error(warnError.message);
          }

          for (const row of queuedRows) {
            const actorLabel = getActorLabel(row.users);
            const message = `${actorLabel} is ${row.sessions_missed} session${row.sessions_missed === 1 ? '' : 's'} short before Sunday reckoning.`;
            await insertSystemMessage(db, {
              challengeId: challenge.id,
              userId: row.user_id,
              eventType: 'reckoning_warning',
              content: message,
              metadata: {
                queue_id: row.id,
                week_start: row.week_start,
                sessions_missed: row.sessions_missed,
              },
            });
            await logPushIntent(db, {
              challengeId: challenge.id,
              userId: row.user_id,
              pushToken: row.users?.push_token,
              eventType: 'reckoning_warning',
              title: 'Sunday Reckoning Warning',
              body: `You are ${row.sessions_missed} session${row.sessions_missed === 1 ? '' : 's'} short for ${challenge.name}.`,
              data: {
                queue_id: row.id,
                challenge_id: challenge.id,
                week_start: row.week_start,
              },
            });
          }
        }

        summaries.push({
          ...previewSummary,
          warnedCount: queuedRows.length,
          processedCount: 0,
          penaltyCount: 0,
        });
        continue;
      }

      const { data: processableRowsData, error: processableRowsError } = await db
        .from('sunday_reckoning_queue')
        .select(
          'id, challenge_id, member_id, user_id, week_start, week_number, sessions_required, sessions_completed, sessions_missed, status, warning_at, warned_at, reckoning_at, penalty_id, users(display_name, username, push_token)',
        )
        .eq('challenge_id', challenge.id)
        .eq('week_start', weekStart)
        .in('status', ['queued', 'warned']);

      if (processableRowsError) {
        throw new Error(processableRowsError.message);
      }

      const processableRows = (processableRowsData ?? []) as QueueJoinedRow[];
      const affectedUserIds = processableRows.map((row) => row.user_id);

      let existingPenaltiesByUser = new Map<string, PenaltyRow>();
      if (affectedUserIds.length > 0) {
        const { data: penaltyRowsData, error: penaltiesError } = await db
          .from('penalties')
          .select('id, user_id')
          .eq('challenge_id', challenge.id)
          .eq('week_start', weekStart)
          .in('user_id', affectedUserIds);

        if (penaltiesError) {
          throw new Error(penaltiesError.message);
        }

        existingPenaltiesByUser = new Map(
          ((penaltyRowsData ?? []) as PenaltyRow[]).map((row) => [row.user_id, row]),
        );
      }

      let createdPenaltyCount = 0;

      for (const row of processableRows) {
        let penaltyId = existingPenaltiesByUser.get(row.user_id)?.id ?? null;
        let createdPenalty = false;

        if (!penaltyId) {
          const { data: penaltyData, error: penaltyError } = await db
            .from('penalties')
            .insert({
              challenge_id: challenge.id,
              user_id: row.user_id,
              member_id: row.member_id,
              week_number: row.week_number,
              week_start: row.week_start,
              sessions_required: row.sessions_required,
              sessions_completed: row.sessions_completed,
              sessions_missed: row.sessions_missed,
              penalty_type: challenge.stake_type,
              penalty_description: buildPenaltyDescription(challenge, row.sessions_missed),
              amount_cents: challenge.stake_type === 'ice_cream' ? 1500 : null,
              status: 'issued',
              resolution_payload: {
                challenge_stake_type: challenge.stake_type,
              },
            })
            .select('id')
            .single();

          if (penaltyError) {
            if ((penaltyError as { code?: string }).code === '23505') {
              const { data: existingPenaltyData, error: existingPenaltyError } = await db
                .from('penalties')
                .select('id')
                .eq('challenge_id', challenge.id)
                .eq('user_id', row.user_id)
                .eq('week_start', row.week_start)
                .single();

              if (existingPenaltyError) {
                throw new Error(existingPenaltyError.message);
              }

              penaltyId = existingPenaltyData.id;
            } else {
              throw new Error(penaltyError.message);
            }
          } else {
            penaltyId = penaltyData.id;
            createdPenalty = true;
            createdPenaltyCount += 1;
          }
        } else {
          existingPenaltiesByUser.set(row.user_id, { id: penaltyId, user_id: row.user_id });
        }

        const { data: memberPenaltyData, error: memberPenaltyError } = await db
          .from('challenge_members')
          .select('total_penalties, fraud_status')
          .eq('id', row.member_id)
          .single();

        if (memberPenaltyError) {
          throw new Error(memberPenaltyError.message);
        }

        const memberState = memberPenaltyData as MemberPenaltyStateRow;
        const nextMemberUpdate: {
          fraud_status: string;
          total_penalties?: number;
        } = {
          fraud_status: 'fraud',
        };

        if (createdPenalty) {
          nextMemberUpdate.total_penalties = Math.max(1, (memberState.total_penalties ?? 0) + 1);
        }

        const { error: memberUpdateError } = await db
          .from('challenge_members')
          .update(nextMemberUpdate)
          .eq('id', row.member_id);

        if (memberUpdateError) {
          throw new Error(memberUpdateError.message);
        }

        if (createdPenalty) {
          const actorLabel = getActorLabel(row.users);
          await insertSystemMessage(db, {
            challengeId: challenge.id,
            userId: row.user_id,
            eventType: 'reckoning_issued',
            content: `${actorLabel} was hit with the ${challenge.stake_type.replace(/_/g, ' ')} tax after Sunday reckoning.`,
            metadata: {
              penalty_id: penaltyId,
              queue_id: row.id,
              week_start: row.week_start,
              sessions_missed: row.sessions_missed,
            },
          });
          await logPushIntent(db, {
            challengeId: challenge.id,
            userId: row.user_id,
            pushToken: row.users?.push_token,
            eventType: 'reckoning_issued',
            title: 'Sunday Reckoning Issued',
            body: `You missed ${row.sessions_missed} session${row.sessions_missed === 1 ? '' : 's'} in ${challenge.name}. Settle your penalty in the app.`,
            data: {
              penalty_id: penaltyId,
              challenge_id: challenge.id,
              week_start: row.week_start,
            },
          });
        }

        const { error: queueUpdateError } = await db
          .from('sunday_reckoning_queue')
          .update({
            status: 'processed',
            penalty_id: penaltyId,
            processed_at: now.toISOString(),
          })
          .eq('id', row.id);

        if (queueUpdateError) {
          throw new Error(queueUpdateError.message);
        }
      }

      summaries.push({
        ...previewSummary,
        warnedCount: 0,
        processedCount: processableRows.length,
        penaltyCount: createdPenaltyCount,
      });
    }

    return okResponse({
      mode,
      challenge_count: summaries.length,
      summaries,
    });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[sunday-reckoning] unexpected error', err);
    return errorResponse(500, 'INTERNAL_ERROR', 'Internal server error');
  }
});
