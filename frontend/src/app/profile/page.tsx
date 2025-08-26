'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { apiClient } from '@/lib/api';

export default function ProfilePage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [userProfile, setUserProfile] = useState<any>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
  });
  const [preferences, setPreferences] = useState({
    theme: 'auto',
    fontSize: 'medium',
    lineHeight: '1.6',
  });
  const [stats, setStats] = useState({
    contentRead: 0,
    totalHighlights: 0,
    readingTime: 0,
  });
  const [loading, setLoading] = useState(false);
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    if (status === 'loading') return;
    if (status === 'unauthenticated') {
      router.push('/auth/signin');
      return;
    }
  }, [status, router]);

  useEffect(() => {
    if (!session?.user) return;

    const loadUserData = async () => {
      try {
        // Load user profile with preferences
        const profileResponse = await apiClient.getCurrentUser();
        const profileData = profileResponse;
        setUserProfile(profileData);

        // Set form data from profile
        setFormData({
          username: profileData.username || '',
          email: profileData.email || '',
        });

        // Set preferences from profile
        if (profileData.preferences) {
          setPreferences({
            theme: profileData.preferences.theme || 'auto',
            fontSize: profileData.preferences.fontSize || 'medium',
            lineHeight: profileData.preferences.lineHeight || '1.6',
          });
        }

        // Load user statistics
        const statsResponse = await apiClient.get('/api/users/me/stats');
        const statsData = statsResponse.data;

        setStats({
          contentRead: statsData.overview.contentRead,
          totalHighlights: statsData.overview.highlightsCreated,
          readingTime: Math.floor(statsData.overview.totalReadingTime / 60), // Convert to hours
        });
      } catch (error) {
        console.error('Failed to load user data:', error);
        // Set default values if API fails
        setStats({
          contentRead: 0,
          totalHighlights: 0,
          readingTime: 0,
        });
      } finally {
        setStatsLoading(false);
      }
    };

    loadUserData();
  }, [session]);

  const handleSave = async () => {
    setLoading(true);
    try {
      const updateData = {
        ...formData,
        preferences: preferences,
      };
      const response = await apiClient.updateProfile(updateData);
      setUserProfile(response);
      setIsEditing(false);
    } catch (error) {
      console.error('Failed to update profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      username: userProfile?.username || '',
      email: userProfile?.email || '',
    });
    setIsEditing(false);
  };

  return (
    <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground">Profile Settings</h1>
            <p className="text-muted-foreground mt-2">Manage your account settings and preferences</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <div className="bg-secondary rounded-lg p-6 border border-border">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold text-foreground">Account Information</h2>
                  {!isEditing && (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="text-primary hover:text-primary/80 transition-colors"
                    >
                      Edit
                    </button>
                  )}
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2" htmlFor="usernameInput">
                      Username
                    </label>
                    {isEditing ? (
                      <input
                        id="usernameInput"
                        type="text"
                        value={formData.username}
                        onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                        className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                        placeholder="Enter your username"
                        title="Enter your username"
                      />
                    ) : (
                      <p className="text-foreground">{userProfile?.username}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2" htmlFor="emailInput">
                      Email
                    </label>
                    {isEditing ? (
                      <input
                        id="emailInput"
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                        placeholder="Enter your email address"
                        title="Enter your email address"
                      />
                    ) : (
                      <p className="text-foreground">{userProfile?.email}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Account Type
                    </label>
                    <p className="text-foreground capitalize">{userProfile?.tier}</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Role
                    </label>
                    <p className="text-foreground capitalize">{userProfile?.role}</p>
                  </div>
                </div>

                {isEditing && (
                  <div className="flex gap-3 mt-6">
                    <button
                      onClick={handleSave}
                      disabled={loading}
                      className="bg-primary text-primary-foreground px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
                    >
                      {loading ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button
                      onClick={handleCancel}
                      className="border border-border px-4 py-2 rounded-lg hover:bg-muted transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-secondary rounded-lg p-6 border border-border">
                <h3 className="text-lg font-semibold text-foreground mb-4">Reading Preferences</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-foreground">Theme</span>
                    <span className="text-muted-foreground">Auto</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-foreground">Font Size</span>
                    <span className="text-muted-foreground">Medium</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-foreground">Line Height</span>
                    <span className="text-muted-foreground">1.6</span>
                  </div>
                </div>
              </div>

              <div className="bg-secondary rounded-lg p-6 border border-border">
                <h3 className="text-lg font-semibold text-foreground mb-4">Account Stats</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-foreground">Content Read</span>
                    <span className="text-muted-foreground">
                       {statsLoading ? '...' : stats.contentRead}
                     </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-foreground">Total Highlights</span>
                    <span className="text-muted-foreground">
                       {statsLoading ? '...' : stats.totalHighlights}
                     </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-foreground">Reading Time</span>
                    <span className="text-muted-foreground">
                       {statsLoading ? '...' : `${stats.readingTime}h`}
                     </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
    </div>
  );
}