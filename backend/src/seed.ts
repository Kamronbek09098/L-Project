import { DataSource, DataSourceOptions } from 'typeorm';
import * as bcrypt from 'bcrypt';
import TypeormConfig from './core/configs/typeorm.config';
import { User, Gender } from './features/auth/entities/user.entity';
import { Role } from './features/auth/entities/role.entity';
import { Permission } from './features/auth/entities/permission.entity';
import { RolePermission } from './features/auth/entities/role-permission.entity';
import { UserRole } from './features/auth/entities/user-role.entity';

const Permissions: Record<string, string[]> = {
  user: ['create', 'get-all', 'get', 'update', 'delete', 'add-role', 'remove-role', 'set-permission', 'remove-permission'],
  role: ['create', 'get', 'update', 'delete', 'add-permission', 'remove-permission'],
  permission: ['create', 'get-all', 'update', 'delete'],
  language: ['create', 'update', 'delete'],
  'part-of-speech': ['create', 'update', 'delete', 'add-property-category', 'remove-property-category'],
  'property-category': ['create', 'update', 'delete'],
  property: ['create', 'update', 'delete'],
  dictionary: ['create', 'update', 'delete'],
  word: ['create', 'update', 'delete'],
  meaning: ['create', 'update', 'delete', 'add-domain', 'remove-domain', 'add-property', 'remove-property', 'add-relation', 'remove-relation'],
  example: ['create', 'update', 'delete'],
  collocation: ['create', 'update', 'delete'],
  'pronunciation-category': ['create', 'update', 'delete'],
  pronunciation: ['create', 'update', 'delete'],
  domain: ['create', 'update', 'delete'],
  translation: ['create', 'update', 'delete'],
  'word-list-category': ['create', 'get-all', 'update', 'delete'],
  'word-list': ['create', 'get-all', 'get', 'update', 'delete', 'add-word', 'remove-word'],
  'relation-rule': ['create', 'update', 'delete'],
};

async function Seed() {
  const dataSource = new DataSource(TypeormConfig as DataSourceOptions);
  await dataSource.initialize();
  const manager = dataSource.manager;

  let role = await manager.findOneBy(Role, { title: 'admin' });
  if (!role) {
    role = await manager.save(manager.create(Role, { title: 'admin', description: 'Full access' }));
  }

  for (const [resource, actions] of Object.entries(Permissions)) {
    for (const action of actions) {
      let permission = await manager.findOneBy(Permission, { resource: resource, action: action });
      if (!permission) {
        permission = await manager.save(manager.create(Permission, { resource: resource, action: action }));
      }

      if (!(await manager.existsBy(RolePermission, { roleId: role.id, permissionId: permission.id }))) {
        await manager.save(manager.create(RolePermission, { roleId: role.id, permissionId: permission.id }));
      }
    }
  }

  let user = await manager.findOneBy(User, { username: 'admin' });
  if (!user) {
    user = await manager.save(
      manager.create(User, {
        username: 'admin',
        firstName: 'Admin',
        lastName: 'Admin',
        gender: Gender.Male,
        birthDate: '2000-01-01',
        password: await bcrypt.hash('admin123', 10),
        phoneNumber: '+998900000000',
      }),
    );
  }

  if (!(await manager.existsBy(UserRole, { userId: user.id, roleId: role.id }))) {
    await manager.save(manager.create(UserRole, { userId: user.id, roleId: role.id }));
  }

  await dataSource.destroy();
  console.log('Admin is ready: admin / admin123');
}

Seed();
