export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
}

export interface Board {
  id: string;
  title: string;
  description?: string;
  isPublic: boolean;
  ownerId: string;
  owner: User;
  collaborators: Collaborator[];
  elements: any[]; // Or a more specific type if known
  createdAt: string;
  updatedAt: string;
}

export interface Collaborator {
  userId: string;
  user: User;
  role: 'viewer' | 'editor' | 'admin';
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface TokenResponse {
  user: User;
  tokens: AuthTokens;
}
