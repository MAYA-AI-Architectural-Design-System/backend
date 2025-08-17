import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import helmet from 'helmet';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import * as express from 'express';
import * as path from 'path';

const cookieParser = require('cookie-parser');

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Trust proxy for proper IP detection behind load balancers/proxies
  app.getHttpAdapter().getInstance().set('trust proxy', 1);

  // Increase payload size limits for base64 images
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));

  app.use(helmet());
  app.use(cookieParser());

  // Configure file upload limits for multipart/form-data
  app.use(express.raw({ limit: '50mb' }));

  // app.use(
  //   rateLimit({
  //     windowMs: 15 * 60 * 1000, // 15 minutes
  //     max: 100, // limit each IP to 100 requests per windowMs
  //     message: 'Too many requests from this IP, please try again later.',
  //     standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  //     legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  //     // Use a custom key generator that handles X-Forwarded-For properly
  //     keyGenerator: (req) => {
  //       // Use X-Forwarded-For if available, otherwise use the direct IP
  //       return req.headers['x-forwarded-for']?.toString().split(',')[0] || req.ip || req.connection.remoteAddress || 'unknown';
  //     },
  //     // Skip rate limiting for certain paths if needed
  //     skip: (req) => {
  //       // Skip rate limiting for health checks and static files
  //       return req.path === '/health' || req.path.startsWith('/uploads/') || req.path.startsWith('/ai_images/');
  //     }
  //   })
  // );

  app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));
  app.use('/ai_images', express.static(path.join(process.cwd(), 'ai_images')));
  app.use(
    '/project-exports',
    express.static(path.join(process.cwd(), 'public', 'project-exports')),
  );

  // CORS configuration for multiple origins
  const allowedOrigins = [
    process.env.FRONTEND_URL || 'https://www.mayaai.online/',
    'http://127.0.0.1:9101', // Flutter app development
    'http://localhost:9101', // Flutter app alternative
    'http://127.0.0.1:7431',

    'http://localhost:3001', // React development
    'http://localhost:3000', // Alternative local development
    'http://127.0.0.1:5968', // Flutter VM Service
    'http://127.0.0.1:9100', // Flutter DevTools
  ];

  app.enableCors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps or Postman)
      if (!origin) return callback(null, true);

      if (allowedOrigins.indexOf(origin) !== -1) {
        callback(null, true);
      } else {
        console.log('CORS blocked origin:', origin);
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Cookie',
      'X-Requested-With',
      'Accept',
      'Origin',
    ],
    exposedHeaders: ['Content-Range', 'X-Content-Range'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('Maya AI API')
    .setDescription(
      `
      Maya AI Backend API
    `,
    )
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Enter JWT token',
        in: 'header',
      },
      'JWT-auth', // This name here is important for references
    )
    .addTag('auth', 'Authentication endpoints')
    .addTag('admin', 'Admin panel endpoints (Admin access required)')
    .addTag('users', 'User management endpoints')
    .addTag('projects', 'Project management endpoints')
    .addTag('chats', 'Chat system endpoints')
    .addTag('downloads', 'File download endpoints')
    .build();

  const document = SwaggerModule.createDocument(app, config);

  SwaggerModule.setup('api', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: 'none',
      filter: true,
      showRequestDuration: true,
      syntaxHighlight: {
        activate: true,
        theme: 'monokai',
      },
    },
    customSiteTitle: 'Maya AI API Documentation',
    customCss: `
      .swagger-ui .topbar { display: none }
      .swagger-ui .info .title { color: #3b82f6; font-size: 2.5em; }
      .swagger-ui .info .description { font-size: 1.1em; line-height: 1.6; }
      .swagger-ui .auth-wrapper { background: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0; }
      .swagger-ui .auth-wrapper h3 { color: #1e40af; margin-bottom: 10px; }
      .swagger-ui .auth-wrapper p { margin: 5px 0; }
      .swagger-ui .auth-wrapper code { background: #e2e8f0; padding: 2px 6px; border-radius: 4px; }
    `,
    customJs: `
      window.onload = function() {
        // Add custom instructions
        const infoDiv = document.querySelector('.info');
        if (infoDiv) {
          const authInstructions = document.createElement('div');
          authInstructions.className = 'auth-wrapper';
          authInstructions.innerHTML = \`
            <h3>🔐 How to Test Admin Endpoints</h3>
            <p><strong>Step 1:</strong> Create an admin user using <code>POST /admin/auth/signup</code></p>
            <p><strong>Step 2:</strong> Login using <code>POST /admin/auth/login</code> with your admin credentials</p>
            <p><strong>Step 3:</strong> Copy the token from the response</p>
            <p><strong>Step 4:</strong> Click the "Authorize" button (🔒) at the top right</p>
            <p><strong>Step 5:</strong> Enter: <code>Bearer YOUR_TOKEN_HERE</code></p>
            <p><strong>Step 6:</strong> Click "Authorize" and now you can test all admin endpoints!</p>
            <p><em>Note: Admin endpoints will return 401 Unauthorized without a valid admin token.</em></p>
          \`;
          infoDiv.appendChild(authInstructions);
        }
      };
    `,
  });

  await app.listen(process.env.PORT || 3000);
}
bootstrap();
