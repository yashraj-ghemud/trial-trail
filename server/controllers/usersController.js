import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Get all users for admin
export const getAllUsers = async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      where: {
        companyId: req.user.companyId
      },
      include: {
        company: {
          select: {
            name: true,
            currency: true
          }
        },
        manager: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        _count: {
          select: {
            employees: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Remove passwordHash from response
    const usersWithoutPassword = users.map(user => {
      const { passwordHash, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });

    // Calculate stats
    const stats = {
      total: usersWithoutPassword.length,
      admins: usersWithoutPassword.filter(u => u.role === 'ADMIN').length,
      managers: usersWithoutPassword.filter(u => u.role === 'MANAGER').length,
      employees: usersWithoutPassword.filter(u => u.role === 'EMPLOYEE').length,
      active: usersWithoutPassword.filter(u => u.isActive).length,
      inactive: usersWithoutPassword.filter(u => !u.isActive).length
    };

    res.json({
      users: usersWithoutPassword,
      stats
    });

  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch users'
    });
  }
};

// Create new user
export const createUser = async (req, res) => {
  try {
    const { name, email, password, role, managerId } = req.body;

    // Validate required fields
    if (!name || !email || !password || !role) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'Please provide name, email, password, and role'
      });
    }

    // Validate role
    if (!['ADMIN', 'MANAGER', 'EMPLOYEE'].includes(role)) {
      return res.status(400).json({
        error: 'Invalid role',
        message: 'Role must be ADMIN, MANAGER, or EMPLOYEE'
      });
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      return res.status(400).json({
        error: 'User already exists',
        message: 'An account with this email already exists'
      });
    }

    // Validate manager if provided
    if (managerId) {
      const manager = await prisma.user.findFirst({
        where: {
          id: parseInt(managerId),
          companyId: req.user.companyId,
          role: 'MANAGER',
          isActive: true
        }
      });

      if (!manager) {
        return res.status(400).json({
          error: 'Invalid manager',
          message: 'Manager not found or not active'
        });
      }
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create user
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role,
        managerId: managerId ? parseInt(managerId) : null,
        companyId: req.user.companyId
      },
      include: {
        manager: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    // Remove passwordHash from response
    const { passwordHash: _, ...userWithoutPassword } = user;

    // Create notification for new user
    await prisma.notification.create({
      data: {
        userId: user.id,
        title: 'Welcome to Rembish!',
        message: `Your account has been created. You can now log in and start using Rembish.`,
        type: 'SUCCESS'
      }
    });

    // Create notification for admin
    await prisma.notification.create({
      data: {
        userId: req.user.userId,
        title: 'New User Added',
        message: `${name} has been added as a ${role}.`,
        type: 'INFO',
        link: '/admin/users'
      }
    });

    res.status(201).json({
      user: userWithoutPassword,
      message: 'User created successfully'
    });

  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to create user'
    });
  }
};

// Update user role
export const updateUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    // Validate role
    if (!['ADMIN', 'MANAGER', 'EMPLOYEE'].includes(role)) {
      return res.status(400).json({
        error: 'Invalid role',
        message: 'Role must be ADMIN, MANAGER, or EMPLOYEE'
      });
    }

    // Find user
    const user = await prisma.user.findFirst({
      where: {
        id: parseInt(id),
        companyId: req.user.companyId
      }
    });

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        message: 'User not found or access denied'
      });
    }

    // Prevent user from changing their own role if they're the only admin
    if (user.id === req.user.userId && user.role === 'ADMIN') {
      const adminCount = await prisma.user.count({
        where: {
          companyId: req.user.companyId,
          role: 'ADMIN',
          isActive: true
        }
      });

      if (adminCount <= 1 && role !== 'ADMIN') {
        return res.status(400).json({
          error: 'Cannot change role',
          message: 'You cannot change your role as you are the only admin'
        });
      }
    }

    // Update user role
    const updatedUser = await prisma.user.update({
      where: { id: parseInt(id) },
      data: { role },
      include: {
        manager: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    // Remove passwordHash from response
    const { passwordHash: _, ...userWithoutPassword } = updatedUser;

    // Create notification
    await prisma.notification.create({
      data: {
        userId: updatedUser.id,
        title: 'Role Updated',
        message: `Your role has been changed to ${role}.`,
        type: 'INFO'
      }
    });

    res.json({
      user: userWithoutPassword,
      message: 'User role updated successfully'
    });

  } catch (error) {
    console.error('Update user role error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to update user role'
    });
  }
};

// Assign manager to user
export const assignManager = async (req, res) => {
  try {
    const { id } = req.params;
    const { managerId } = req.body;

    // Find user
    const user = await prisma.user.findFirst({
      where: {
        id: parseInt(id),
        companyId: req.user.companyId
      }
    });

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        message: 'User not found or access denied'
      });
    }

    // Validate manager if provided
    if (managerId) {
      const manager = await prisma.user.findFirst({
        where: {
          id: parseInt(managerId),
          companyId: req.user.companyId,
          role: 'MANAGER',
          isActive: true
        }
      });

      if (!manager) {
        return res.status(400).json({
          error: 'Invalid manager',
          message: 'Manager not found or not active'
        });
      }

      // Prevent circular assignment
      if (parseInt(managerId) === parseInt(id)) {
        return res.status(400).json({
          error: 'Invalid assignment',
          message: 'User cannot be assigned as their own manager'
        });
      }
    }

    // Update user manager
    const updatedUser = await prisma.user.update({
      where: { id: parseInt(id) },
      data: { managerId: managerId ? parseInt(managerId) : null },
      include: {
        manager: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    // Remove passwordHash from response
    const { passwordHash: _, ...userWithoutPassword } = updatedUser;

    // Create notification
    await prisma.notification.create({
      data: {
        userId: updatedUser.id,
        title: 'Manager Updated',
        message: `Your manager has been ${managerId ? 'updated' : 'removed'}.`,
        type: 'INFO'
      }
    });

    res.json({
      user: userWithoutPassword,
      message: 'Manager assigned successfully'
    });

  } catch (error) {
    console.error('Assign manager error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to assign manager'
    });
  }
};

// Toggle user active status
export const toggleUserActive = async (req, res) => {
  try {
    const { id } = req.params;

    // Find user
    const user = await prisma.user.findFirst({
      where: {
        id: parseInt(id),
        companyId: req.user.companyId
      }
    });

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        message: 'User not found or access denied'
      });
    }

    // Prevent user from deactivating themselves if they're the only admin
    if (user.id === req.user.userId && user.role === 'ADMIN' && user.isActive) {
      const adminCount = await prisma.user.count({
        where: {
          companyId: req.user.companyId,
          role: 'ADMIN',
          isActive: true
        }
      });

      if (adminCount <= 1) {
        return res.status(400).json({
          error: 'Cannot deactivate',
          message: 'You cannot deactivate yourself as you are the only admin'
        });
      }
    }

    // Toggle active status
    const updatedUser = await prisma.user.update({
      where: { id: parseInt(id) },
      data: { isActive: !user.isActive },
      include: {
        manager: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    // Remove passwordHash from response
    const { passwordHash: _, ...userWithoutPassword } = updatedUser;

    // Create notification
    await prisma.notification.create({
      data: {
        userId: updatedUser.id,
        title: `Account ${updatedUser.isActive ? 'Activated' : 'Deactivated'}`,
        message: `Your account has been ${updatedUser.isActive ? 'activated' : 'deactivated'}.`,
        type: updatedUser.isActive ? 'SUCCESS' : 'WARNING'
      }
    });

    res.json({
      user: userWithoutPassword,
      message: `User ${updatedUser.isActive ? 'activated' : 'deactivated'} successfully`
    });

  } catch (error) {
    console.error('Toggle user active error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to toggle user status'
    });
  }
};

// Delete user (soft delete - deactivate)
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    // Find user
    const user = await prisma.user.findFirst({
      where: {
        id: parseInt(id),
        companyId: req.user.companyId
      }
    });

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        message: 'User not found or access denied'
      });
    }

    // Prevent user from deleting themselves if they're the only admin
    if (user.id === req.user.userId && user.role === 'ADMIN') {
      const adminCount = await prisma.user.count({
        where: {
          companyId: req.user.companyId,
          role: 'ADMIN',
          isActive: true
        }
      });

      if (adminCount <= 1) {
        return res.status(400).json({
          error: 'Cannot delete',
          message: 'You cannot delete yourself as you are the only admin'
        });
      }
    }

    // Soft delete by setting isActive to false
    const updatedUser = await prisma.user.update({
      where: { id: parseInt(id) },
      data: { isActive: false },
      include: {
        manager: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    // Remove passwordHash from response
    const { passwordHash: _, ...userWithoutPassword } = updatedUser;

    // Create notification
    await prisma.notification.create({
      data: {
        userId: req.user.userId,
        title: 'User Deactivated',
        message: `${user.name} has been deactivated.`,
        type: 'WARNING',
        link: '/admin/users'
      }
    });

    res.json({
      user: userWithoutPassword,
      message: 'User deactivated successfully'
    });

  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to delete user'
    });
  }
};