import type { Socket } from 'socket.io';
import { conversationRoom } from '../../../infrastructure/realtime/rooms';
import { encodeId } from '../../../shared/utils/idObfuscation';
import { isConversationParticipant } from '../application/conversationParticipant';
import { readConversationId, readMarkRead, readTyping } from '../domain/payloads';
import { userOf } from './connectionGuard';

/**
 * Private conversations. Being in the room is the permission: only
 * `join-conversation` lets somebody in, after checking the conversation.
 *
 * Messages themselves are never taken from a connection. They are sent with
 * POST /api/conversations/:id/messages, which stores them and tells the room.
 */
export const listenToConversations = (socket: Socket): void => {
  const { id: userId } = userOf(socket);
  const isInside = (conversationId: string): boolean => socket.rooms.has(conversationRoom(conversationId));

  socket.on('join-conversation', async (value: unknown) => {
    try {
      const conversationId = readConversationId(value);
      if (!conversationId || !(await isConversationParticipant(conversationId, userId))) {
        socket.emit('error', { message: 'Conversation not found' });
        return;
      }
      await socket.join(conversationRoom(conversationId));
    } catch {
      socket.emit('error', { message: 'Error joining conversation' });
    }
  });

  socket.on('leave-conversation', (value: unknown) => {
    const conversationId = readConversationId(value);
    if (conversationId) void socket.leave(conversationRoom(conversationId));
  });

  socket.on('typing', (value: unknown) => {
    const typing = readTyping(value);
    if (!typing || !isInside(typing.conversationId)) return;
    socket.to(conversationRoom(typing.conversationId)).emit('user-typing', {
      conversationId: encodeId(typing.conversationId),
      userId,
      isTyping: typing.isTyping,
    });
  });

  socket.on('mark-read', (value: unknown) => {
    const read = readMarkRead(value);
    if (!read || !isInside(read.conversationId)) return;
    socket.to(conversationRoom(read.conversationId)).emit('messages-read', {
      conversationId: encodeId(read.conversationId),
      messageIds: read.messageIds,
      readBy: userId,
    });
  });
};
