import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from 'react';

import type { Profile } from '../types';

const API_BASE =
  (import.meta.env.VITE_API_URL as string) ||
  'http://localhost:5000';

interface AuthContextType {
  user: any | null;
  profile: Profile | null;
  session: any | null;
  loading: boolean;

  signUp: (
    email: string,
    password: string,
    fullName: string,
    phone: string,
    address: string
  ) => Promise<{ error: Error | null }>;

  signIn: (
    email: string,
    password: string
  ) => Promise<{
    error: Error | null;
    profile?: Profile | null;
  }>;

  staffSignIn: (
    staffId: string,
    password: string
  ) => Promise<{
    error: Error | null;
    profile?: Profile | null;
  }>;

  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);

/*
 * Safely read JSON responses.
 *
 * If the backend returns HTML instead of JSON, this prevents:
 * "Unexpected token '<', '<!DOCTYPE' ... is not valid JSON"
 */
async function parseResponse(response: Response) {
  const contentType =
    response.headers.get('content-type') || '';

  const text = await response.text();

  if (!text) {
    return {};
  }

  if (contentType.includes('application/json')) {
    try {
      return JSON.parse(text);
    } catch {
      return {
        error: 'Server returned invalid JSON.',
      };
    }
  }

  /*
   * Render/Vercel may return an HTML error page.
   */
  if (
    text.trim().startsWith('<!DOCTYPE') ||
    text.trim().startsWith('<html') ||
    text.trim().startsWith('<')
  ) {
    return {
      error:
        'Server returned an HTML page instead of JSON. Please check the backend API URL and server route.',
      _htmlResponse: true,
      _status: response.status,
    };
  }

  try {
    return JSON.parse(text);
  } catch {
    return {
      error: text || 'Invalid server response.',
    };
  }
}

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] = useState<any | null>(null);
  const [profile, setProfile] =
    useState<Profile | null>(null);
  const [session, setSession] =
    useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  /*
   * Check existing JWT when application starts.
   */
  useEffect(() => {
    const token =
      localStorage.getItem('mern_token');

    if (!token) {
      setLoading(false);
      return;
    }

    fetchProfile(token);
  }, []);

  /*
   * Fetch logged-in user's profile.
   */
  async function fetchProfile(token: string) {
    try {
      setLoading(true);

      const response = await fetch(
        `${API_BASE}/api/profile`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
        }
      );

      const data = await parseResponse(response);

      if (
        !response.ok ||
        data.error
      ) {
        localStorage.removeItem(
          'mern_token'
        );

        setUser(null);
        setProfile(null);
        setSession(null);
        setLoading(false);
        return;
      }

      setProfile(data);

      setUser({
        id: data.id,
        email: data.email,
      });

      setSession({
        access_token: token,
      });

      setLoading(false);
    } catch (error) {
      console.error(
        'Profile fetch failed:',
        error
      );

      localStorage.removeItem(
        'mern_token'
      );

      setUser(null);
      setProfile(null);
      setSession(null);

      setLoading(false);
    }
  }

  /*
   * CITIZEN REGISTRATION
   *
   * Every account created through /register
   * is automatically a citizen.
   */
  async function signUp(
    email: string,
    password: string,
    fullName: string,
    phone: string,
    address: string
  ) {
    try {
      setLoading(true);

      const response = await fetch(
        `${API_BASE}/api/auth/register`,
        {
          method: 'POST',
          headers: {
            'Content-Type':
              'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            email,
            password,
            fullName,
            phone,
            address,
            role: 'citizen',
          }),
        }
      );

      const data = await parseResponse(
        response
      );

      if (
        !response.ok ||
        data.error
      ) {
        setLoading(false);

        return {
          error: new Error(
            data.error ||
              'Unable to create account'
          ),
        };
      }

      /*
       * Store JWT if registration automatically
       * logs the citizen in.
       */
      if (data.token) {
        localStorage.setItem(
          'mern_token',
          data.token
        );

        setProfile(
          data.profile || null
        );

        setUser({
          id: data.profile?.id,
          email:
            data.profile?.email ||
            email,
        });

        setSession({
          access_token: data.token,
        });
      }

      setLoading(false);

      return {
        error: null,
      };
    } catch (error) {
      console.error(
        'Registration failed:',
        error
      );

      setLoading(false);

      return {
        error:
          error instanceof Error
            ? error
            : new Error(
                'Registration failed'
              ),
      };
    }
  }

  /*
   * CITIZEN LOGIN
   *
   * Normal login is ONLY for citizens.
   * Officers and admins must use Staff Login.
   */
  async function signIn(
    email: string,
    password: string
  ) {
    try {
      setLoading(true);

      const response = await fetch(
        `${API_BASE}/api/auth/login`,
        {
          method: 'POST',
          headers: {
            'Content-Type':
              'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            email,
            password,
          }),
        }
      );

      const data = await parseResponse(
        response
      );

      if (
        !response.ok ||
        data.error
      ) {
        setLoading(false);

        return {
          error: new Error(
            data.error ||
              'Invalid email or password'
          ),
        };
      }

      if (
        !data.token ||
        !data.profile
      ) {
        setLoading(false);

        return {
          error: new Error(
            'Invalid response from server'
          ),
        };
      }

      /*
       * Only citizens can use normal login.
       */
      if (
        data.profile.role !==
        'citizen'
      ) {
        setLoading(false);

        return {
          error: new Error(
            'This login is only for citizens. Staff members must use Staff Login.'
          ),
        };
      }

      localStorage.setItem(
        'mern_token',
        data.token
      );

      setProfile(data.profile);

      setUser({
        id: data.profile.id,
        email:
          data.profile.email ||
          email,
      });

      setSession({
        access_token: data.token,
      });

      setLoading(false);

      return {
        error: null,
        profile: data.profile,
      };
    } catch (error) {
      console.error(
        'Citizen login failed:',
        error
      );

      setLoading(false);

      return {
        error:
          error instanceof Error
            ? error
            : new Error(
                'Unable to login'
              ),
      };
    }
  }

  /*
   * STAFF LOGIN
   *
   * Staff Login supports BOTH:
   *
   * officer -> Officer Dashboard
   * admin   -> Admin Dashboard
   */
  async function staffSignIn(
    staffId: string,
    password: string
  ) {
    try {
      setLoading(true);

      /*
       * Remove an old citizen token before
       * attempting staff authentication.
       */
      localStorage.removeItem(
        'mern_token'
      );

      setUser(null);
      setProfile(null);
      setSession(null);

      const response = await fetch(
        `${API_BASE}/api/auth/staff-login`,
        {
          method: 'POST',
          headers: {
            'Content-Type':
              'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            staffId,
            password,
          }),
        }
      );

      const data = await parseResponse(
        response
      );

      if (
        !response.ok ||
        data.error
      ) {
        setLoading(false);

        return {
          error: new Error(
            data.error ||
              'Invalid Staff ID or password'
          ),
        };
      }

      if (
        !data.token ||
        !data.profile
      ) {
        setLoading(false);

        return {
          error: new Error(
            'Invalid response from staff login server'
          ),
        };
      }

      /*
       * Staff login allows ONLY:
       *
       * officer
       * admin
       */
      if (
        data.profile.role !==
          'officer' &&
        data.profile.role !==
          'admin'
      ) {
        setLoading(false);

        return {
          error: new Error(
            'This account is not authorized for Staff Login.'
          ),
        };
      }

      /*
       * Save staff JWT.
       */
      localStorage.setItem(
        'mern_token',
        data.token
      );

      /*
       * Save staff profile.
       */
      setProfile(data.profile);

      setUser({
        id: data.profile.id,
        email:
          data.profile.email ||
          '',
      });

      setSession({
        access_token: data.token,
      });

      setLoading(false);

      return {
        error: null,
        profile: data.profile,
      };
    } catch (error) {
      console.error(
        'Staff login failed:',
        error
      );

      setLoading(false);

      return {
        error:
          error instanceof Error
            ? error
            : new Error(
                'Unable to login. Please check the staff server.'
              ),
      };
    }
  }

  /*
   * LOGOUT
   */
  async function signOut() {
    try {
      localStorage.removeItem(
        'mern_token'
      );

      setUser(null);
      setProfile(null);
      setSession(null);
    } catch (error) {
      console.error(
        'Logout failed:',
        error
      );
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        session,
        loading,
        signUp,
        signIn,
        staffSignIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context =
    useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used within an AuthProvider'
    );
  }

  return context;
}