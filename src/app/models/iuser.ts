export interface RawUser {
  _id?: string;
  id?: string;
  name?: string;
  email?: string;
  role?: string;
  isConfirmed?: boolean;
}

export interface IUser {
  id: string;
  name: string;
  email: string;
  role: string;
  isConfirmed: boolean;
}

export interface AuthSession {
  token: string;
  user: IUser;
}

export interface AuthMessageResponse {
  status?: string;
  message?: string;
  user?: RawUser | null;
}

export function mapUser(raw: RawUser | null | undefined): IUser | null {
  if (!raw) {
    return null;
  }
  const id = raw._id ?? raw.id ?? '';
  const email = (raw.email ?? '').trim().toLowerCase();
  if (!id || !email) {
    return null;
  }
  return {
    id,
    name: (raw.name ?? '').trim() || email.split('@')[0],
    email,
    role: raw.role ?? 'user',
    isConfirmed: raw.isConfirmed !== false,
  };
}
