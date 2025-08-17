import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  let controller: AuthController;
  let mockAuthService: jest.Mocked<AuthService>;
  let mockConfigService: jest.Mocked<ConfigService>;

  beforeEach(async () => {
    const mockAuthServiceMethods = {
      login: jest.fn(),
      signup: jest.fn(),
      adminSignup: jest.fn(),
      forgotPassword: jest.fn(),
      resetPassword: jest.fn(),
      googleLogin: jest.fn(),
      githubLogin: jest.fn(),
    };

    const mockConfigServiceMethods = {
      get: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: mockAuthServiceMethods,
        },
        {
          provide: ConfigService,
          useValue: mockConfigServiceMethods,
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    mockAuthService = module.get(AuthService);
    mockConfigService = module.get(ConfigService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
