// deno-lint-ignore-file no-explicit-any
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';

type InviteRequest = {
  invitedEmail: string;
  invitedByName: string;
  inviteUrl: string;
  groupName: string;
};

serve(async (request) => {
  if (request.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const body = (await request.json()) as InviteRequest;
  if (!body.invitedEmail || !body.inviteUrl || !body.groupName) {
    return new Response(JSON.stringify({ error: 'Missing required fields.' }), { status: 400 });
  }

  /**
   * Replace this block with your email provider API (Resend/Sendgrid/Postmark).
   * Keep provider secret in Supabase function secrets.
   */
  const previewPayload = {
    to: body.invitedEmail,
    subject: `You're invited to ${body.groupName}`,
    html: `<p>${body.invitedByName || 'A friend'} invited you to join ${body.groupName}.</p>
<p><a href="${body.inviteUrl}">Accept invite</a></p>`,
  };

  return new Response(JSON.stringify({ ok: true, previewPayload }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
});
