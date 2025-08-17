import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { UsersService } from '../users/users.service';
import * as bcrypt from 'bcrypt';

async function seedAdmin() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const usersService = app.get(UsersService);

  try {
    // Create admin user
    const adminPassword = await bcrypt.hash('Admin123!', 12);
    const admin = await usersService.create({
      name: 'Admin User',
      email: 'admin@mayaai.com',
      password: adminPassword,
      isAdmin: true,
      isActive: true,
    });

    console.log('✅ Admin user created:', admin.email);

    // Create regular user
    const userPassword = await bcrypt.hash('User123!', 12);
    const user = await usersService.create({
      name: 'Regular User',
      email: 'user@mayaai.com',
      password: userPassword,
      isAdmin: false,
      isActive: true,
    });

    console.log('✅ Regular user created:', user.email);

    console.log('\n🎉 Seed data created successfully!');
    console.log('\n📋 Login Credentials:');
    console.log('Admin - Email: admin@mayaai.com, Password: Admin123!');
    console.log('User - Email: user@mayaai.com, Password: User123!');
    console.log('\n🔗 Test the admin panel at: http://localhost:3000/api');
  } catch (error) {
    console.error('❌ Error seeding data:', error.message);
  } finally {
    await app.close();
  }
}

seedAdmin();
