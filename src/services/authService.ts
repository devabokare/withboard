import { User } from '@/types'

export const authService = {
  async getCurrentUser(): Promise<{ user: User }> {
    return {
      user: {
        id: 'guest',
        name: 'Guest User',
        email: 'guest@example.com',
      }
    }
  },

  async logout() {
    // No-op
  },
}

