import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

describe('UsersController', () => {
  let controller: UsersController;
  let mockUsersService: jest.Mocked<UsersService>;

  beforeEach(async () => {
    const mockUsersServiceMethods = {
      findAll: jest.fn(),
      findById: jest.fn(),
      updateUser: jest.fn(),
      deleteUser: jest.fn(),
      blockUser: jest.fn(),
      unblockUser: jest.fn(),
      promoteToAdmin: jest.fn(),
      demoteFromAdmin: jest.fn(),
      findWithFilters: jest.fn(),
      getUserStatistics: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersService,
          useValue: mockUsersServiceMethods,
        },
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);
    mockUsersService = module.get(UsersService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
