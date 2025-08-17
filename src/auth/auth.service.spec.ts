import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { MailService } from '../mail/mail.service';
import { User } from '../users/user.entity';

describe('AuthService', () => {
  let service: AuthService;
  let mockUsersService: jest.Mocked<UsersService>;
  let mockJwtService: jest.Mocked<JwtService>;
  let mockMailService: jest.Mocked<MailService>;

  beforeEach(async () => {
    const mockUsersServiceMethods = {
      findByEmail: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      findById: jest.fn(),
    };

    const mockJwtServiceMethods = {
      sign: jest.fn(),
      verify: jest.fn(),
    };

    const mockMailServiceMethods = {
      sendResetPasswordEmail: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UsersService,
          useValue: mockUsersServiceMethods,
        },
        {
          provide: JwtService,
          useValue: mockJwtServiceMethods,
        },
        {
          provide: MailService,
          useValue: mockMailServiceMethods,
        },
        {
          provide: getRepositoryToken(User),
          useValue: {},
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    mockUsersService = module.get(UsersService);
    mockJwtService = module.get(JwtService);
    mockMailService = module.get(MailService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
