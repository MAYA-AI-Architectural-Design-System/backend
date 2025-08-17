import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Chat } from './chat.entity';
import { Message } from './message.entity';
import { ChatsController } from './chat.controller';
import { ChatService } from './chat.service'; // FIXED: was ChatsService

@Module({
  imports: [TypeOrmModule.forFeature([Chat, Message])],
  controllers: [ChatsController],
  providers: [ChatService], // FIXED: was ChatsService
  exports: [ChatService],
})
export class ChatModule {}
