type RealtimeEventName =
  | 'prayer_request.updated'
  | 'prayer_request_update.created'
  | 'group_membership.updated'
  | 'group_invite.updated';

type RealtimeHandler<T = unknown> = (payload: T) => void;

type Subscription = {
  unsubscribe: () => void;
};

/**
 * Placeholder realtime client. Replace with Supabase channel subscriptions.
 */
export function subscribeToRealtimeEvent<T = unknown>(
  _event: RealtimeEventName,
  _handler: RealtimeHandler<T>
): Subscription {
  return {
    unsubscribe: () => {
      return;
    },
  };
}
