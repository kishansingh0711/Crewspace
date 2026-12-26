import { EventEmitter } from "events";
const g = globalThis as unknown as { crewBus?: EventEmitter };
export const bus = g.crewBus ?? (g.crewBus = new EventEmitter());
bus.setMaxListeners(0);
