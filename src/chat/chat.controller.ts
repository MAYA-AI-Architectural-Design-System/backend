import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Patch,
  Delete,
  UploadedFile,
  UseInterceptors,
  UseGuards,
  InternalServerErrorException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBearerAuth,
  ApiBody,
} from '@nestjs/swagger';
import { ChatService } from './chat.service';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/user.decorator';
import { User } from '../users/user.entity';

@ApiTags('chats')
@Controller('chats')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ChatsController {
  constructor(private readonly chatService: ChatService) {}

  @ApiOperation({ summary: 'Get all chats for the authenticated user' })
  @ApiResponse({
    status: 200,
    description: "List of user's chats",
    schema: {
      example: [
        {
          id: 'uuid',
          title: 'Chat Title',
          createdAt: '2024-01-01T00:00:00.000Z',
        },
      ],
    },
  })
  @Get()
  async getAllChats(@CurrentUser() user: User) {
    return this.chatService.getAllChats(user);
  }

  @ApiOperation({ summary: 'Get a specific chat by ID' })
  @ApiParam({ name: 'chatId', description: 'Chat ID' })
  @ApiResponse({
    status: 200,
    description: 'Chat with messages',
    schema: {
      example: {
        id: 'uuid',
        title: 'Chat Title',
        createdAt: '2024-01-01T00:00:00.000Z',
        messages: [
          {
            id: 'uuid',
            type: 'user',
            content: 'Hello',
            timestamp: '2024-01-01T00:00:00.000Z',
            aiImageUrl: null,
            uploadedImageUrl: null,
          },
        ],
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Chat not found' })
  @Get(':chatId')
  async getChat(@Param('chatId') chatId: string, @CurrentUser() user: User) {
    return this.chatService.getChat(chatId, user);
  }

  @ApiOperation({ summary: 'Create a new chat' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          description: 'Chat title',
          example: 'New Chat',
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Chat created successfully',
    schema: {
      example: {
        id: 'uuid',
        title: 'New Chat',
        createdAt: '2024-01-01T00:00:00.000Z',
        messages: [],
      },
    },
  })
  @Post()
  async createChat(@Body('title') title: string, @CurrentUser() user: User) {
    return this.chatService.createChat(title, user);
  }

  @ApiOperation({ summary: 'Update chat title' })
  @ApiParam({ name: 'chatId', description: 'Chat ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          description: 'New chat title',
          example: 'Updated Chat Title',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Chat title updated successfully',
    schema: {
      example: {
        id: 'uuid',
        title: 'Updated Chat Title',
        createdAt: '2024-01-01T00:00:00.000Z',
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Chat not found' })
  @Patch(':chatId/title')
  async updateChatTitle(
    @Param('chatId') chatId: string,
    @Body('title') title: string,
    @CurrentUser() user: User,
  ) {
    return this.chatService.updateChatTitle(chatId, title, user);
  }

  @ApiOperation({ summary: 'Delete a chat' })
  @ApiParam({ name: 'chatId', description: 'Chat ID' })
  @ApiResponse({ status: 200, description: 'Chat deleted successfully' })
  @ApiResponse({ status: 404, description: 'Chat not found' })
  @Delete(':chatId')
  async deleteChat(@Param('chatId') chatId: string, @CurrentUser() user: User) {
    return this.chatService.deleteChat(chatId, user);
  }

  @ApiOperation({ summary: 'Send a message to a chat' })
  @ApiParam({ name: 'chatId', description: 'Chat ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        content: {
          type: 'string',
          description: 'Message content',
          example: 'Hello, how are you?',
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Message sent successfully',
    schema: {
      example: {
        id: 'uuid',
        title: 'Chat Title',
        createdAt: '2024-01-01T00:00:00.000Z',
        messages: [
          {
            id: 'uuid',
            type: 'user',
            content: 'Hello, how are you?',
            timestamp: '2024-01-01T00:00:00.000Z',
            aiImageUrl: null,
            uploadedImageUrl: null,
          },
          {
            id: 'uuid',
            type: 'assistant',
            content: 'Generated.',
            timestamp: '2024-01-01T00:00:00.000Z',
            aiImageUrl: 'https://example.com/image.jpg',
            uploadedImageUrl: null,
          },
        ],
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Chat not found' })
  @Post(':chatId/message')
  @UseInterceptors(
    FileInterceptor('input_image', {
      limits: {
        fileSize: 50 * 1024 * 1024, // 50MB limit
      },
      fileFilter: (req, file, callback) => {
        // Allow only image files
        if (file.mimetype.startsWith('image/')) {
          callback(null, true);
        } else {
          callback(new Error('Only image files are allowed'), false);
        }
      },
    }),
  )
  async sendMessage(
    @Param('chatId') chatId: string,
    @Body('content') content: string,
    @CurrentUser() user: User,
    @UploadedFile() input_image?: Express.Multer.File,
  ) {
    return this.chatService.sendMessage(chatId, content, user, input_image);
  }

  // Add plural endpoint for frontend compatibility
  @ApiOperation({ summary: 'Send a message to a chat (plural endpoint)' })
  @ApiResponse({
    status: 200,
    description: 'Message sent successfully',
    schema: {
      example: {
        id: 'uuid',
        title: 'Chat Title',
        createdAt: '2024-01-01T00:00:00.000Z',
        messages: [
          {
            id: 'uuid',
            type: 'user',
            content: 'Hello',
            timestamp: '2024-01-01T00:00:00.000Z',
            aiImageUrl: null,
            uploadedImageUrl: null,
          },
          {
            id: 'uuid',
            type: 'assistant',
            content: 'Generated.',
            timestamp: '2024-01-01T00:00:00.000Z',
            aiImageUrl: 'https://example.com/image.jpg',
            uploadedImageUrl: null,
          },
        ],
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Chat not found' })
  @Post(':chatId/messages')
  @UseInterceptors(
    FileInterceptor('input_image', {
      limits: {
        fileSize: 50 * 1024 * 1024, // 50MB limit
      },
      fileFilter: (req, file, callback) => {
        // Allow only image files
        if (file.mimetype.startsWith('image/')) {
          callback(null, true);
        } else {
          callback(new Error('Only image files are allowed'), false);
        }
      },
    }),
  )
  async sendMessagePlural(
    @Param('chatId') chatId: string,
    @Body('content') content: string,
    @CurrentUser() user: User,
    @UploadedFile() input_image?: Express.Multer.File,
  ) {
    return this.chatService.sendMessage(chatId, content, user, input_image);
  }
}
