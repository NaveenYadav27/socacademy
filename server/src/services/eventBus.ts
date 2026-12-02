import { EventEmitter } from 'node:events';

export interface SocOperationalEvent {
  type:
    | 'ALERT_CREATED'
    | 'ALERT_UPDATED'
    | 'ALERT_ESCALATED'
    | 'INCIDENT_CREATED'
    | 'INCIDENT_UPDATED'
    | 'INCIDENT_ESCALATED'
    | 'CLOUD_FINDING_CREATED'
    | 'VULNERABILITY_UPDATED'
    | 'HANDOVER_UPDATED'
    | 'SIMULATION_TICK';
  recordId: string;
  summary: string;
  severity?: string;
  timestamp: string;
  meta?: Record<string, unknown>;
}

class SocEventBus extends EventEmitter {
  private recentEvents: SocOperationalEvent[] = [];

  publish(event: SocOperationalEvent): void {
    this.recentEvents.unshift(event);
    if (this.recentEvents.length > 50) {
      this.recentEvents.pop();
    }
    this.emit(event.type, event);
    this.emit('*', event);
  }

  getRecentEvents(limit = 20): SocOperationalEvent[] {
    return this.recentEvents.slice(0, limit);
  }
}

export const socEventBus = new SocEventBus();
