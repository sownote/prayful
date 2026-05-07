import { Linking } from 'react-native';

type CreateInviteInput = {
  groupIdOrKey: string;
  invitedEmail: string;
  invitedByUserId: string;
};

export type InvitePayload = {
  inviteToken: string;
  inviteUrl: string;
  invitedEmail: string;
  invitedByUserId: string;
  groupIdOrKey: string;
};

function generateInviteToken() {
  return `inv-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createInvitePayload(input: CreateInviteInput): InvitePayload {
  const token = generateInviteToken();
  const base = 'prayerapp://invite';
  const inviteUrl = `${base}?token=${encodeURIComponent(token)}`;
  return {
    inviteToken: token,
    inviteUrl,
    invitedEmail: input.invitedEmail.toLowerCase(),
    invitedByUserId: input.invitedByUserId,
    groupIdOrKey: input.groupIdOrKey,
  };
}

/**
 * Placeholder client-side email handoff.
 * Replace with backend edge function call that sends real transactional email.
 */
export async function sendInviteEmail(payload: InvitePayload) {
  const subject = encodeURIComponent('You are invited to a prayer group');
  const body = encodeURIComponent(
    `You have been invited to join a prayer group.\n\nOpen invite:\n${payload.inviteUrl}`
  );
  const mailto = `mailto:${payload.invitedEmail}?subject=${subject}&body=${body}`;
  await Linking.openURL(mailto);
}
