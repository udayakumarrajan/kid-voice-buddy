import { randomUUID } from "node:crypto";
import { AccessToken, RoomAgentDispatch, RoomConfiguration, TrackSource } from "livekit-server-sdk";
import { AGENT_NAME } from "../agentName.ts";

/** A pass into one new private room that holds only this child and the voice agent. */
export async function createRoomToken(livekit: { apiKey: string; apiSecret: string }): Promise<string> {
  const token = new AccessToken(livekit.apiKey, livekit.apiSecret, { identity: `child-${randomUUID()}`, ttl: "5m" });
  token.addGrant({
    roomJoin: true, room: `buddy-${randomUUID()}`,
    canSubscribe: true, canPublish: true, canPublishData: true, canPublishSources: [TrackSource.MICROPHONE],
  });
  token.roomConfig = new RoomConfiguration({
    emptyTimeout: 30, departureTimeout: 10, maxParticipants: 2,
    agents: [new RoomAgentDispatch({ agentName: AGENT_NAME })],
  });
  return token.toJwt();
}
