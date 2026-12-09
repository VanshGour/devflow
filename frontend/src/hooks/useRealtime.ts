import { Client } from '@stomp/stompjs';
import { useEffect, useRef } from 'react';
import type { ActivityItem, NotificationItem, Sprint, TaskItem } from '../types';

interface UseRealtimeProps {
  projectId: number | null;
  userId: number | null;
  onTaskEvent: (event: { type: string; task?: TaskItem; taskId?: number; sprint?: Sprint }) => void;
  onActivity: (activity: ActivityItem) => void;
  onNotification: (notification: NotificationItem) => void;
  onConnectionChange?: (connected: boolean) => void;
}

export function useRealtime({
  projectId,
  userId,
  onTaskEvent,
  onActivity,
  onNotification,
  onConnectionChange,
}: UseRealtimeProps) {
  const callbacksRef = useRef({ onTaskEvent, onActivity, onNotification, onConnectionChange });
  callbacksRef.current = { onTaskEvent, onActivity, onNotification, onConnectionChange };

  useEffect(() => {
    if (!userId) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const brokerURL = `${protocol}//${window.location.host}/ws`;

    const client = new Client({
      brokerURL,
      reconnectDelay: 3000,
      onConnect: () => {
        callbacksRef.current.onConnectionChange?.(true);
        if (projectId) {
          client.subscribe(`/topic/projects/${projectId}`, (msg) => {
            try {
              const payload = JSON.parse(msg.body);
              callbacksRef.current.onTaskEvent(payload);
            } catch {
              // ignore malformed message
            }
          });
        }
        client.subscribe('/topic/activity', (msg) => {
          try {
            callbacksRef.current.onActivity(JSON.parse(msg.body));
          } catch {
            // ignore
          }
        });
        client.subscribe(`/topic/notifications/${userId}`, (msg) => {
          try {
            callbacksRef.current.onNotification(JSON.parse(msg.body));
          } catch {
            // ignore
          }
        });
      },
      onDisconnect: () => callbacksRef.current.onConnectionChange?.(false),
      onWebSocketClose: () => callbacksRef.current.onConnectionChange?.(false),
    });

    client.activate();
    return () => {
      callbacksRef.current.onConnectionChange?.(false);
      client.deactivate();
    };
  }, [projectId, userId]);
}
