// prisma/seed.ts
import { PrismaClient, UserStatus } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const SALT_ROUNDS = 10;

async function hash(password: string) {
  return bcrypt.hash(password, SALT_ROUNDS);
}

async function main() {
  // -------------------------------------------------------------------------
  // 1. Roles
  // -------------------------------------------------------------------------
  const roleDefs = [
    { name: 'SUPERADMIN', code: 'SUPERADMIN', description: 'Full system access', isSystem: true },
    { name: 'ADMIN', code: 'ADMIN', description: 'Manages users, roles, and permissions', isSystem: true },
    { name: 'TEACHER', code: 'TEACHER', description: 'Manages classes, assignments, and grades' },
    { name: 'STUDENT', code: 'STUDENT', description: 'Views and submits coursework' },
    { name: 'DEPARTMENT_ADMINISTRATOR', code: 'DEPARTMENT_ADMINISTRATOR', description: 'Manages a specific department' },
  ];

  const roles: Record<string, { id: number }> = {};
  for (const r of roleDefs) {
    const role = await prisma.rbacRole.upsert({
      where: { code: r.code },
      update: { name: r.name, description: r.description, isSystem: r.isSystem ?? false },
      create: {
        name: r.name,
        code: r.code,
        description: r.description,
        isSystem: r.isSystem ?? false,
      },
    });
    roles[r.code] = role;
  }

  // -------------------------------------------------------------------------
  // 2. Menus (with one parent -> children example)
  // -------------------------------------------------------------------------
  const dashboard = await prisma.menu.upsert({
    where: { slug: 'dashboard' },
    update: {},
    create: { name: 'Dashboard', slug: 'dashboard', path: '/dashboard', icon: 'layout-dashboard', sortOrder: 1 },
  });

  const userMgmt = await prisma.menu.upsert({
    where: { slug: 'user-management' },
    update: {},
    create: { name: 'User Management', slug: 'user-management', icon: 'users', menuType: 'GROUP', sortOrder: 2 },
  });

  const usersMenu = await prisma.menu.upsert({
    where: { slug: 'users' },
    update: {},
    create: { name: 'Users', slug: 'users', path: '/users', parentId: userMgmt.id, sortOrder: 1 },
  });

  const rolesMenu = await prisma.menu.upsert({
    where: { slug: 'roles' },
    update: {},
    create: { name: 'Roles', slug: 'roles', path: '/roles', parentId: userMgmt.id, sortOrder: 2 },
  });

  const classes = await prisma.menu.upsert({
    where: { slug: 'classes' },
    update: {},
    create: { name: 'Classes', slug: 'classes', path: '/classes', icon: 'graduation-cap', sortOrder: 3 },
  });

  const assignments = await prisma.menu.upsert({
    where: { slug: 'assignments' },
    update: {},
    create: { name: 'Assignments', slug: 'assignments', path: '/assignments', icon: 'file-text', sortOrder: 4 },
  });

  const grades = await prisma.menu.upsert({
    where: { slug: 'grades' },
    update: {},
    create: { name: 'Grades', slug: 'grades', path: '/grades', icon: 'award', sortOrder: 5 },
  });

  const departments = await prisma.menu.upsert({
    where: { slug: 'departments' },
    update: {},
    create: { name: 'Departments', slug: 'departments', path: '/departments', icon: 'building', sortOrder: 6 },
  });

  // -------------------------------------------------------------------------
  // 3. Role -> Menu permissions (per your example: view/add/edit/delete)
  // -------------------------------------------------------------------------
  const fullAccess = { canView: true, canCreate: true, canUpdate: true, canDelete: true };
  const viewOnly = { canView: true, canCreate: false, canUpdate: false, canDelete: false };

  async function grant(roleId: number, menuId: number, perms: typeof fullAccess) {
    await prisma.roleMenuPermission.upsert({
      where: { roleId_menuId: { roleId, menuId } },
      update: perms,
      create: { roleId, menuId, ...perms },
    });
  }

  const superAdminRole = roles.SUPERADMIN;
  const adminRole = roles.ADMIN;
  const teacherRole = roles.TEACHER;
  const studentRole = roles.STUDENT;
  const departmentAdminRole = roles.DEPARTMENT_ADMINISTRATOR;

  // Super Admin: full access to everything
  for (const menu of [dashboard, userMgmt, usersMenu, rolesMenu, classes, assignments, grades, departments]) {
    if (superAdminRole) {
      await grant(superAdminRole.id, menu.id, fullAccess);
    }
  }

  // Admin: full access except deleting roles
  if (adminRole) {
    await grant(adminRole.id, dashboard.id, fullAccess);
    await grant(adminRole.id, userMgmt.id, fullAccess);
    await grant(adminRole.id, usersMenu.id, fullAccess);
    await grant(adminRole.id, rolesMenu.id, { canView: true, canCreate: true, canUpdate: true, canDelete: false });
    await grant(adminRole.id, departments.id, fullAccess);
  }

  // Teacher: add/edit/delete on classes, assignments, grades (your example: add, edit, delete = true)
  if (teacherRole) {
    await grant(teacherRole.id, dashboard.id, viewOnly);
    await grant(teacherRole.id, classes.id, fullAccess);
    await grant(teacherRole.id, assignments.id, fullAccess);
    await grant(teacherRole.id, grades.id, fullAccess);
  }

  // Student: only add and edit (per your example) on assignments; view-only elsewhere
  if (studentRole) {
    await grant(studentRole.id, dashboard.id, viewOnly);
    await grant(studentRole.id, classes.id, viewOnly);
    await grant(studentRole.id, assignments.id, { canView: true, canCreate: true, canUpdate: true, canDelete: false });
    await grant(studentRole.id, grades.id, viewOnly);
  }

  // Department Administrator: manage departments and view classes/teachers-related data
  if (departmentAdminRole) {
    await grant(departmentAdminRole.id, dashboard.id, viewOnly);
    await grant(departmentAdminRole.id, departments.id, fullAccess);
    await grant(departmentAdminRole.id, classes.id, { canView: true, canCreate: true, canUpdate: true, canDelete: false });
  }

  // -------------------------------------------------------------------------
  // 4. Users, each assigned to specific role(s)
  // -------------------------------------------------------------------------
  const defaultPassword = await hash('Passw0rd!123'); // change / randomize per environment

  const userDefs = [
    { name: 'Root Super Admin', email: 'superadmin@example.com', roleCodes: ['SUPERADMIN'] },
    { name: 'Priya Nair', email: 'admin@example.com', roleCodes: ['ADMIN'] },
    { name: 'Anand Menon', email: 'anand.teacher@example.com', roleCodes: ['TEACHER'] },
    { name: 'Divya Pillai', email: 'divya.student@example.com', roleCodes: ['STUDENT'] },
    { name: 'Rahul Varma', email: 'rahul.deptadmin@example.com', roleCodes: ['DEPARTMENT_ADMINISTRATOR'] },
    // Multi-role example: a teacher who also administers a department
    { name: 'Meera Krishnan', email: 'meera.multi@example.com', roleCodes: ['TEACHER', 'DEPARTMENT_ADMINISTRATOR'] },
  ];

  for (const u of userDefs) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, status: UserStatus.ACTIVE },
      create: {
        name: u.name,
        email: u.email,
        password: defaultPassword,
        status: UserStatus.ACTIVE,
      },
    });

    for (const code of u.roleCodes) {
      const role = roles[code];
      if (!role) continue;

      await prisma.userRole.upsert({
        where: { userId_roleId: { userId: user.id, roleId: role.id } },
        update: {},
        create: { userId: user.id, roleId: role.id },
      });
    }
  }

  console.log('Seed complete: roles, menus, role-menu permissions, and users created.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });