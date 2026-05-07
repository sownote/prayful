type DedupeInput = {
  localReminderEnabled: boolean;
  remotePushType: 'daily-reminder' | 'prayer-request-reminder' | 'realtime-update';
};

/**
 * If local reminders are enabled for deterministic delivery, suppress duplicate
 * remote reminders of the same intent.
 */
export function shouldSuppressRemotePush(input: DedupeInput): boolean {
  if (!input.localReminderEnabled) {
    return false;
  }
  return (
    input.remotePushType === 'daily-reminder' ||
    input.remotePushType === 'prayer-request-reminder'
  );
}
