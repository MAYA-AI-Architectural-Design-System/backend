import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThanOrEqual } from 'typeorm';
import { Chat } from './chat.entity';
import { Message } from './message.entity';
import { User } from '../users/user.entity';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import * as FormData from 'form-data';

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(Chat) private chatRepo: Repository<Chat>,
    @InjectRepository(Message) private msgRepo: Repository<Message>,
    private configService: ConfigService,
  ) {}

  async getAllChats(user: User): Promise<any[]> {
    // Only return chats belonging to the authenticated user
    const chats = await this.chatRepo.find({
      where: { user: { id: user.id } },
      order: { createdAt: 'DESC' },
    });
    return chats.map((chat) => ({
      id: chat.id,
      title: chat.title,
      createdAt: chat.createdAt,
    }));
  }

  async getChat(chatId: string, user: User): Promise<any> {
    // Find chat belonging to the authenticated user
    const chat = await this.chatRepo.findOne({
      where: { id: chatId, user: { id: user.id } },
      relations: ['messages'],
    });
    if (!chat) throw new NotFoundException('Chat not found');

    // Sort messages by createdAt date
    const sortedMessages = [...(chat.messages || [])].sort((a, b) => {
      const tA = a.createdAt || new Date(0);
      const tB = b.createdAt || new Date(0);
      if (tA < tB) return -1;
      if (tA > tB) return 1;
      return 0;
    });

    return {
      id: chat.id,
      title: chat.title,
      createdAt: chat.createdAt,
      messages: sortedMessages.map((msg) => ({
        id: msg.id,
        type: msg.type,
        content: msg.content,
        timestamp: msg.createdAt || '',
        aiImageUrl: msg.aiImageUrl,
        uploadedImageUrl: msg.uploadedImageUrl,
      })),
    };
  }

  async createChat(title: string, user: User): Promise<any> {
    const chat = this.chatRepo.create({
      title: title || 'New Chat',
      user: user,
    });
    const saved = await this.chatRepo.save(chat);
    return {
      id: saved.id,
      title: saved.title,
      createdAt: saved.createdAt,
      messages: [],
    };
  }

  async updateChatTitle(
    chatId: string,
    newTitle: string,
    user: User,
  ): Promise<any> {
    const chat = await this.chatRepo.findOne({
      where: { id: chatId, user: { id: user.id } },
    });
    if (!chat) throw new NotFoundException('Chat not found');
    chat.title = newTitle;
    const saved = await this.chatRepo.save(chat);
    return {
      id: saved.id,
      title: saved.title,
      createdAt: saved.createdAt,
    };
  }

  async deleteChat(chatId: string, user: User): Promise<void> {
    const chat = await this.chatRepo.findOne({
      where: { id: chatId, user: { id: user.id } },
    });
    if (!chat) throw new NotFoundException('Chat not found');
    await this.chatRepo.delete(chatId);
  }

  async sendMessage(
    chatId: string,
    content: string,
    user: User,
    input_image?: Express.Multer.File,
  ): Promise<any> {
    const chat = await this.chatRepo.findOne({
      where: { id: chatId, user: { id: user.id } },
    });
    if (!chat) throw new NotFoundException('Chat not found');

    // Generate AI response with image if requested
    let aiImageUrl: string | null = null;
    let uploadedImageUrl: string | null = null;
    let aiContent = `AI response to: ${content}`;

    // Check if user is requesting image generation or if an image was uploaded
    if (
      content.toLowerCase().includes('generate') ||
      content.toLowerCase().includes('image') ||
      content.toLowerCase().includes('create') ||
      input_image // Check if we have an actual image file
    ) {
      try {
        // Send the image directly to Python backend without any base64 conversion
        const imageResult = await this.generateImageWithPythonBackend(
          content,
          input_image ? input_image.buffer : null,
        );

        if (imageResult.outputImageUrl) {
          aiImageUrl = imageResult.outputImageUrl;
          aiContent = 'I have generated an image based on your request.';
        }

        // Use the input image URL returned by Python backend
        if (imageResult.inputImageUrl) {
          uploadedImageUrl = imageResult.inputImageUrl;
        }

        if (!imageResult.outputImageUrl) {
          aiContent = 'Sorry, I was unable to generate an image at this time.';
        }
      } catch (error) {
        console.error('Image generation failed:', error);
        aiContent =
          'Sorry, there was an error generating the image. Please try again.';
      }
    }

    // Create user message with the URL from Python backend
    const message = this.msgRepo.create({
      chat: chat,
      type: 'user',
      content: content,
      uploadedImageUrl: uploadedImageUrl || undefined,
    });

    const savedMessage = await this.msgRepo.save(message);

    const aiResponse = this.msgRepo.create({
      chat: chat,
      type: 'assistant',
      content: aiContent,
      aiImageUrl: aiImageUrl || undefined,
    });

    const savedAiResponse = await this.msgRepo.save(aiResponse);

    return {
      userMessage: {
        id: savedMessage.id,
        type: savedMessage.type,
        content: savedMessage.content,
        timestamp: savedMessage.createdAt,
        uploadedImageUrl: savedMessage.uploadedImageUrl,
      },
      aiResponse: {
        id: savedAiResponse.id,
        type: savedAiResponse.type,
        content: savedAiResponse.content,
        timestamp: savedAiResponse.createdAt,
        aiImageUrl: savedAiResponse.aiImageUrl,
      },
    };
  }

  private async generateImageWithPythonBackend(
    prompt: string,
    inputImageBuffer?: Buffer | null,
  ): Promise<{ outputImageUrl: string; inputImageUrl?: string }> {
    try {
      // Use the correct Maya AI endpoint
      const endpoint = 'https://my.mayaai.online/generate/';

      // If we have an input image buffer, we need to send it as a file
      if (inputImageBuffer) {
        // Create form data for file upload
        const form = new FormData();
        form.append('prompt', prompt);
        form.append('image', inputImageBuffer, {
          filename: 'input_image.png',
          contentType: 'image/png',
        });

        try {
          console.log(`Using endpoint: ${endpoint}`);
          console.log('Sending image upload request to Maya AI API:', {
            url: endpoint,
            prompt: prompt,
            imageSize: inputImageBuffer.length,
          });

          const response = await axios.post(endpoint, form, {
            headers: {
              ...form.getHeaders(),
            },
            timeout: 300000, // 5 minutes timeout
          });

          console.log('Maya AI API response:', response.data);

          const responseData = response.data as {
            output_image_url?: string;
            input_image_url?: string;
          };
          if (responseData?.output_image_url) {
            return {
              outputImageUrl: responseData.output_image_url,
              inputImageUrl: responseData.input_image_url || undefined,
            };
          }
        } catch (error) {
          console.error(
            `Endpoint ${endpoint} failed:`,
            error instanceof Error ? error.message : 'Unknown error',
          );
          throw error;
        }
      } else {
        // For text-to-image (no input image), we need to create a simple image or handle differently
        console.log(
          'Text-to-image generation requested, but Python backend requires an input image',
        );
        // For now, we'll create a simple placeholder image or handle this case
        return { outputImageUrl: '' };
      }

      return { outputImageUrl: '' };
    } catch (error) {
      console.error('Maya AI API image generation failed:', error);
      if (axios.isAxiosError(error)) {
        console.error('Response data:', error.response?.data);
        console.error('Response status:', error.response?.status);

        // Provide more specific error messages
        if (error.response?.status === 503) {
          console.error(
            'Service unavailable - Maya AI backend may not be running',
          );
        }
      }
      return { outputImageUrl: '' };
    }
  }

  private getFullImageUrl(localUrl: string): string {
    const baseUrl =
      this.configService.get<string>('frontendURL') || 'http://localhost:3000';
    if (localUrl.startsWith('http')) {
      return localUrl;
    }
    return `${baseUrl}${localUrl}`;
  }

  async getAllChatsForAdmin(
    offset: number = 0,
    limit: number = 10,
    search?: string,
  ): Promise<any[]> {
    const queryBuilder = this.chatRepo
      .createQueryBuilder('chat')
      .leftJoinAndSelect('chat.user', 'user')
      .leftJoinAndSelect('chat.messages', 'messages')
      .orderBy('chat.createdAt', 'DESC');

    if (search) {
      queryBuilder.where(
        '(chat.title ILIKE :search OR user.name ILIKE :search OR user.email ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    const chats = await queryBuilder.skip(offset).take(limit).getMany();

    return chats.map((chat) => ({
      id: chat.id,
      title: chat.title,
      createdAt: chat.createdAt,
      user: {
        id: chat.user.id,
        name: chat.user.name,
        email: chat.user.email,
        isAdmin: chat.user.isAdmin,
        isActive: chat.user.isActive,
      },
      messageCount: chat.messages ? chat.messages.length : 0,
      lastMessageAt:
        chat.messages && chat.messages.length > 0
          ? chat.messages.sort(
              (a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime(),
            )[0].createdAt
          : chat.createdAt,
      status:
        chat.messages && chat.messages.length > 0 ? 'active' : 'completed',
    }));
  }

  async getTotalChatsForAdmin(search?: string): Promise<number> {
    const queryBuilder = this.chatRepo
      .createQueryBuilder('chat')
      .leftJoin('chat.user', 'user');

    if (search) {
      queryBuilder.where(
        '(chat.title ILIKE :search OR user.name ILIKE :search OR user.email ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    return await queryBuilder.getCount();
  }

  async getChatByIdForAdmin(chatId: string): Promise<any> {
    const chat = await this.chatRepo.findOne({
      where: { id: chatId },
      relations: ['messages', 'user'],
    });

    if (!chat) {
      throw new NotFoundException('Chat not found');
    }

    // Sort messages by createdAt date
    const sortedMessages = [...(chat.messages || [])].sort((a, b) => {
      const tA = a.createdAt || new Date(0);
      const tB = b.createdAt || new Date(0);
      if (tA < tB) return -1;
      if (tA > tB) return 1;
      return 0;
    });

    return {
      id: chat.id,
      title: chat.title,
      createdAt: chat.createdAt,
      user: {
        id: chat.user.id,
        name: chat.user.name,
        email: chat.user.email,
        isAdmin: chat.user.isAdmin,
        isActive: chat.user.isActive,
      },
      messages: sortedMessages.map((msg) => ({
        id: msg.id,
        type: msg.type,
        content: msg.content,
        timestamp: msg.createdAt || '',
        aiImageUrl: msg.aiImageUrl,
        uploadedImageUrl: msg.uploadedImageUrl,
      })),
      totalMessages: sortedMessages.length,
      lastMessageAt:
        sortedMessages.length > 0
          ? sortedMessages[sortedMessages.length - 1].createdAt
          : chat.createdAt,
      status: sortedMessages.length > 0 ? 'active' : 'completed',
    };
  }

  async deleteChatForAdmin(
    chatId: string,
  ): Promise<{ message: string; success: boolean }> {
    const chat = await this.chatRepo.findOne({ where: { id: chatId } });
    if (!chat) throw new NotFoundException('Chat not found');

    await this.chatRepo.delete(chatId);
    return { message: 'Chat deleted successfully', success: true };
  }

  async getChatStatistics(): Promise<any> {
    const totalChats = await this.chatRepo.count();

    // Get chats created in last 24 hours as "active"
    const activeChats = await this.chatRepo.count({
      where: {
        createdAt: MoreThanOrEqual(new Date(Date.now() - 24 * 60 * 60 * 1000)),
      },
    });

    // Get chats with messages in last 24 hours
    const recentActiveChats = await this.chatRepo
      .createQueryBuilder('chat')
      .leftJoin('chat.messages', 'messages')
      .where('messages.createdAt >= :date', {
        date: new Date(Date.now() - 24 * 60 * 60 * 1000),
      })
      .getCount();

    // Get total messages
    const totalMessages = await this.msgRepo.count();

    // Get average messages per chat
    const averageMessagesPerChat =
      totalChats > 0 ? (totalMessages / totalChats).toFixed(1) : '0';

    // Get top users by chat count
    const topUsers = await this.chatRepo
      .createQueryBuilder('chat')
      .leftJoin('chat.user', 'user')
      .select('user.id', 'userId')
      .addSelect('user.name', 'userName')
      .addSelect('user.email', 'userEmail')
      .addSelect('COUNT(chat.id)', 'chatCount')
      .groupBy('user.id')
      .addGroupBy('user.name')
      .addGroupBy('user.email')
      .orderBy('chatCount', 'DESC')
      .limit(5)
      .getRawMany();

    return {
      totalChats,
      activeChats: recentActiveChats,
      completedChats: totalChats - recentActiveChats,
      totalMessages,
      averageMessagesPerChat: parseFloat(averageMessagesPerChat),
      topUsers: topUsers.map((user) => ({
        userId: user.userId,
        userName: user.userName,
        userEmail: user.userEmail,
        chatCount: parseInt(user.chatCount),
        lastChat: new Date(), // Would need to be calculated in real implementation
      })),
    };
  }
}
