import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

class AuthService {
  async login(email, password) {
    // Find user by email
    const user = await User.findOne({
      where: { email, active: true }
    });

    if (!user) {
      throw new Error('Invalid credentials');
    }

    // Verify password
    const isValid = await user.verifyPassword(password);
    if (!isValid) {
      throw new Error('Invalid credentials');
    }

    // Update user status to online
    await user.update({ status: 'online' });

    // Generate JWT token
    const token = jwt.sign(
      {
        id: user.id,
        role: user.role,
        email: user.email
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    // Return user without password
    const userData = user.toJSON();

    return {
      user: userData,
      token
    };
  }

  async logout(userId) {
    const user = await User.findByPk(userId);
    if (user) {
      await user.update({ status: 'offline' });
    }
  }

  async me(userId) {
    const user = await User.findByPk(userId, {
      attributes: { exclude: ['password'] }
    });

    if (!user) {
      throw new Error('User not found');
    }

    return user;
  }

  verifyToken(token) {
    try {
      return jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      throw new Error('Invalid token');
    }
  }
}

export default new AuthService();
